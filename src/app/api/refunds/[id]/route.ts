import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { approveRefundOnChain } from "@/lib/escrow";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const refund = await prisma.refundRequest.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            buyer: { select: { id: true, name: true, avatar: true, walletAddress: true, email: true } },
            agent: {
              include: {
                owner: { select: { id: true, name: true, avatar: true, walletAddress: true } },
                refundPolicy: true,
              },
            },
          },
        },
      },
    });

    if (!refund) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Only buyer or creator can view
    const isOwner = refund.order.buyerId === user.id;
    const isCreator = refund.order.agent.ownerId === user.id;
    if (!isOwner && !isCreator) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({
      refund,
      currentUser: {
        id: user.id,
        role: user.role,
        walletAddress: user.walletAddress
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const { action, note } = body;
    // action: "APPROVE" | "REJECT" | "REQUEST_INFO" | "ADMIN_OVERRIDE_APPROVE" | "ADMIN_OVERRIDE_REJECT"

    const refund = await prisma.refundRequest.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            buyer: true,
            agent: { include: { owner: true } },
          },
        },
      },
    });

    if (!refund) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isCreator = refund.order.agent.ownerId === user.id;
    const adminWallet = process.env.ADMIN_WALLET_ADDRESS || "0xEdCC8975e1176126e3af1441C69a539589E6055A";
    const isAdmin = user.role === "ADMIN" || (user.walletAddress && user.walletAddress.toLowerCase() === adminWallet.toLowerCase());
    const isBuyer = refund.order.buyerId === user.id;

    if (action === "BUYER_REPLY") {
      if (!isBuyer) {
        return NextResponse.json({ error: "Only the buyer can reply to this request" }, { status: 403 });
      }
    } else {
      if (!isCreator && !isAdmin) {
        return NextResponse.json({ error: "Only the creator or admin can act on refund requests" }, { status: 403 });
      }
    }

    if (action === "APPROVE" || action === "ADMIN_OVERRIDE_APPROVE") {
      if (refund.status === "APPROVED" || refund.order.status === "REFUNDED") {
        return NextResponse.json({ error: "Refund has already been approved and processed" }, { status: 400 });
      }

      // Try on-chain refund
      const escrowResult = await approveRefundOnChain(
        refund.order.escrowOrderId || ""
      );

      // Update refund request
      const updated = await prisma.refundRequest.update({
        where: { id },
        data: {
          status: "APPROVED",
          creatorDecision: isAdmin ? refund.creatorDecision : "APPROVED",
          creatorNote: isAdmin ? refund.creatorNote : note,
          adminDecision: isAdmin ? "APPROVED" : undefined,
          adminNote: isAdmin ? note : undefined,
          resolvedAt: new Date(),
          txHash: escrowResult.txHash || refund.txHash,
        },
      });

      // Update order to REFUNDED
      await prisma.order.update({
        where: { id: refund.orderId },
        data: { status: "REFUNDED", refundTxHash: escrowResult.txHash || undefined },
      });

      // Create a refund transaction record for auditing
      await prisma.transaction.create({
        data: {
          userId: refund.order.buyerId,
          orderId: refund.orderId,
          txHash: escrowResult.txHash || "simulated-refund-" + Date.now(),
          amount: refund.refundAmount || 0,
          type: "REFUND",
          status: "CONFIRMED",
        },
      });

      // Revoke API key
      await prisma.apiKey.updateMany({
        where: { agentId: refund.order.agentId, userId: refund.order.buyerId },
        data: { status: "REVOKED" },
      });

      // Expire chat session
      await prisma.chatSession.updateMany({
        where: { orderId: refund.orderId, buyerId: refund.order.buyerId },
        data: { status: "EXPIRED" },
      });

      // Notify buyer
      await prisma.notification.create({
        data: {
          userId: refund.order.buyerId,
          type: "REFUND",
          title: "✅ Refund Approved",
          message: `Your refund of ${refund.refundAmount?.toFixed(6) || "N/A"} ETH for "${refund.order.agent.name}" has been approved${escrowResult.simulated ? "" : ` and processed on-chain (${escrowResult.txHash?.slice(0, 10)}...)`}.`,
          status: "UNREAD",
        },
      });

      // Notify creator confirmation
      await prisma.notification.create({
        data: {
          userId: refund.order.agent.ownerId,
          type: "REFUND",
          title: "✅ Refund Completed",
          message: `You approved a refund of ${refund.refundAmount?.toFixed(6) || "N/A"} ETH for order #${refund.orderId.slice(-8).toUpperCase()} on "${refund.order.agent.name}".`,
          status: "UNREAD",
        },
      });

      // Audit log
      await prisma.adminAudit.create({
        data: {
          adminWallet: user.walletAddress || user.id,
          action: "REFUND_APPROVED",
          target: refund.id,
          details: JSON.stringify({ escrowResult, note, actorId: user.id }),
        },
      });

      return NextResponse.json({ success: true, refund: updated });

    } else if (action === "REJECT" || action === "ADMIN_OVERRIDE_REJECT") {
      if (!note?.trim()) {
        return NextResponse.json({ error: "Rejection reason is required" }, { status: 400 });
      }

      const updated = await prisma.refundRequest.update({
        where: { id },
        data: {
          status: "REJECTED",
          creatorDecision: isAdmin ? refund.creatorDecision : "REJECTED",
          creatorNote: isAdmin ? refund.creatorNote : note,
          adminDecision: isAdmin ? "REJECTED" : undefined,
          adminNote: isAdmin ? note : undefined,
          resolvedAt: new Date(),
        },
      });

      // Restore order to COMPLETED if it was DISPUTED
      await prisma.order.update({
        where: { id: refund.orderId },
        data: { status: "COMPLETED" },
      });

      // Notify buyer of rejection
      await prisma.notification.create({
        data: {
          userId: refund.order.buyerId,
          type: "REFUND",
          title: "❌ Refund Rejected",
          message: `Your refund request for "${refund.order.agent.name}" was rejected. Reason: ${note}`,
          status: "UNREAD",
        },
      });

      // Audit log
      await prisma.adminAudit.create({
        data: {
          adminWallet: user.walletAddress || user.id,
          action: "REFUND_REJECTED",
          target: refund.id,
          details: JSON.stringify({ note, actorId: user.id }),
        },
      });

      return NextResponse.json({ success: true, refund: updated });

    } else if (action === "REQUEST_INFO") {
      const updated = await prisma.refundRequest.update({
        where: { id },
        data: {
          status: "WAITING_BUYER",
          creatorDecision: "INFO_REQUESTED",
          creatorNote: note,
        },
      });

      // Notify buyer
      await prisma.notification.create({
        data: {
          userId: refund.order.buyerId,
          type: "REFUND",
          title: "💬 More Information Requested",
          message: `The creator of "${refund.order.agent.name}" has requested more information about your refund. Message: ${note}`,
          status: "UNREAD",
        },
      });

      return NextResponse.json({ success: true, refund: updated });

    } else if (action === "BUYER_REPLY") {
      if (!note?.trim()) {
        return NextResponse.json({ error: "Reply message is required" }, { status: 400 });
      }

      const updatedComments = refund.comments
        ? `${refund.comments}\n\n[Buyer Reply ${new Date().toLocaleString()}]: ${note}`
        : `[Buyer Reply ${new Date().toLocaleString()}]: ${note}`;

      const updated = await prisma.refundRequest.update({
        where: { id },
        data: {
          status: "WAITING_CREATOR",
          comments: updatedComments,
        },
      });

      // Notify creator
      await prisma.notification.create({
        data: {
          userId: refund.order.agent.ownerId,
          type: "REFUND",
          title: `🔔 Buyer Replied — ${refund.order.agent.name}`,
          message: `Buyer ${refund.order.buyer.name || "Anonymous"} has replied to your information request for order #${refund.orderId.slice(-8).toUpperCase()}.\n\nReply: ${note}`,
          status: "UNREAD",
        },
      });

      return NextResponse.json({ success: true, refund: updated });

    } else if (action === "FREEZE") {
      if (!isAdmin) {
        return NextResponse.json({ error: "Only administrators can freeze escrow" }, { status: 403 });
      }

      const updated = await prisma.refundRequest.update({
        where: { id },
        data: {
          status: "ESCALATED",
          adminDecision: "FREEZE",
          adminNote: note || "Escrow frozen by Administrator",
        },
      });

      await prisma.order.update({
        where: { id: refund.orderId },
        data: { status: "DISPUTED" },
      });

      // Notify both buyer and creator
      await Promise.all([
        prisma.notification.create({
          data: {
            userId: refund.order.buyerId,
            type: "REFUND",
            title: "⚠️ Escrow Frozen / Dispute Escalated",
            message: `The escrow for order #${refund.orderId.slice(-8).toUpperCase()} has been frozen by a platform administrator. Details: ${note || "No details provided"}`,
            status: "UNREAD",
          }
        }),
        prisma.notification.create({
          data: {
            userId: refund.order.agent.ownerId,
            type: "REFUND",
            title: "⚠️ Escrow Frozen / Dispute Escalated",
            message: `The escrow for order #${refund.orderId.slice(-8).toUpperCase()} has been frozen by a platform administrator. Details: ${note || "No details provided"}`,
            status: "UNREAD",
          }
        })
      ]);

      // Immutable admin audit log
      await prisma.adminAudit.create({
        data: {
          adminWallet: user.walletAddress || user.id,
          action: "FREEZE_ESCROW",
          target: refund.id,
          details: `Escrow frozen by Admin for refund request ${refund.id}. Note: ${note || "None"}`,
        },
      });

      return NextResponse.json({ success: true, refund: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
