import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { approveRefundOnChain } from "@/lib/escrow";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || "buyer"; // "buyer" | "creator"

    let refunds: any[];

    if (role === "creator") {
      // Return all refund requests on this creator's agents
      refunds = await prisma.refundRequest.findMany({
        where: {
          order: {
            agent: { ownerId: user.id },
          },
        },
        include: {
          order: {
            include: {
              buyer: { select: { id: true, name: true, avatar: true, walletAddress: true, email: true } },
              agent: { select: { id: true, name: true, category: true, price: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Return buyer's own refund requests
      refunds = await prisma.refundRequest.findMany({
        where: {
          order: { buyerId: user.id },
        },
        include: {
          order: {
            include: {
              agent: { select: { id: true, name: true, category: true, price: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ refunds });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const {
      orderId,
      reason,
      comments,
      evidence,
      screenshots,
      txHash,
      buyerWallet,
      conversationHistory,
    } = body;

    if (!orderId || !reason) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        agent: {
          include: {
            owner: true,
            refundPolicy: true,
          },
        },
        buyer: true,
      },
    });

    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.buyerId !== user.id) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    // Validate wallet address matches the original purchase
    if (buyerWallet && order.buyer.walletAddress && buyerWallet.toLowerCase() !== order.buyer.walletAddress.toLowerCase()) {
      return NextResponse.json({ error: "Refunds can only be sent to the original wallet address used for purchase" }, { status: 400 });
    }

    // Check existing refund
    const existing = await prisma.refundRequest.findUnique({ where: { orderId } });
    if (existing) return NextResponse.json({ error: "Refund request already submitted" }, { status: 400 });

    // Check refund policy — window
    const policy = order.agent.refundPolicy;
    if (policy?.policyType === "NO_REFUNDS") {
      return NextResponse.json({ error: "This agent has a No Refunds policy." }, { status: 400 });
    }

    if (policy) {
      const windowMs = policy.windowMinutes * 60 * 1000;
      const elapsed = Date.now() - order.createdAt.getTime();
      if (elapsed > windowMs) {
        return NextResponse.json({ error: "Refund window has expired." }, { status: 400 });
      }
    }

    // Calculate refund amount
    const refundPct = policy?.refundPercentage ?? 100;
    const refundAmount = (order.price * refundPct) / 100;

    // Fetch conversation history automatically if not provided
    let finalConversationHistory = conversationHistory;
    if (!finalConversationHistory) {
      try {
        const chatSession = await prisma.chatSession.findUnique({
          where: { orderId },
          include: { history: { orderBy: { createdAt: "asc" } } },
        });
        if (chatSession) {
          finalConversationHistory = JSON.stringify(chatSession.history.map((h: any) => ({
            sender: h.sender,
            content: h.content,
            createdAt: h.createdAt
          })));
        }
      } catch (chErr) {
        console.error("Error fetching conversation history snapshot:", chErr);
      }
    }

    // Snapshot current API usage logs via correct ApiKey mapping
    let apiUsageSnapshot: string | null = null;
    try {
      const apiKeys = await prisma.apiKey.findMany({
        where: { agentId: order.agentId, userId: user.id },
      });
      const apiKeyIds = apiKeys.map((k: any) => k.id);
      if (apiKeyIds.length > 0) {
        const apiLogs = await prisma.apiUsageLog.findMany({
          where: { apiKeyId: { in: apiKeyIds } },
          orderBy: { createdAt: "desc" },
          take: 50,
        });
        apiUsageSnapshot = JSON.stringify(apiLogs.map((l: any) => ({
          endpoint: l.endpoint,
          responseTime: l.responseTime,
          tokensUsed: l.tokensUsed,
          status: l.status,
          errorMessage: l.errorMessage,
          createdAt: l.createdAt
        })));
      }
    } catch (apiLogsErr) {
      console.error("Error snapshotting API logs:", apiLogsErr);
    }

    // Determine initial status based on policy type
    const isAutomatic = policy?.policyType === "AUTOMATIC";
    const initialStatus = isAutomatic ? "APPROVED" : "WAITING_CREATOR";

    const refundRequest = await prisma.refundRequest.create({
      data: {
        orderId,
        evidence: evidence || comments || "Refund requested",
        reason,
        comments,
        txHash: txHash || order.escrowTxHash,
        buyerWallet: buyerWallet || order.buyer.walletAddress,
        screenshots: screenshots || [],
        conversationHistory: finalConversationHistory,
        apiUsageSnapshot,
        refundPercentage: refundPct,
        refundAmount,
        status: initialStatus,
        creatorDecision: isAutomatic ? "APPROVED" : null,
        resolvedAt: isAutomatic ? new Date() : null,
      },
    });

    // Update order status
    await prisma.order.update({
      where: { id: orderId },
      data: { status: isAutomatic ? "REFUNDED" : "DISPUTED" },
    });

    // Revoke API key + expire chat session if auto-approved
    if (isAutomatic) {
      const escrowResult = await approveRefundOnChain(
        order.escrowOrderId || ""
      );

      // Update refund request and order with the txHash
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: {
          txHash: escrowResult.txHash || undefined,
        },
      });

      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: "REFUNDED",
          refundTxHash: escrowResult.txHash || undefined,
        },
      });

      // Create a refund transaction record for auditing
      await prisma.transaction.create({
        data: {
          userId: user.id,
          orderId: orderId,
          txHash: escrowResult.txHash || "simulated-refund-" + Date.now(),
          amount: refundAmount,
          type: "REFUND",
          status: "CONFIRMED",
        },
      });

      await prisma.apiKey.updateMany({
        where: { agentId: order.agentId, userId: user.id },
        data: { status: "REVOKED" },
      });
      await prisma.chatSession.updateMany({
        where: { orderId, buyerId: user.id },
        data: { status: "EXPIRED" },
      });
    }

    // Notify creator with structured details
    await prisma.notification.create({
      data: {
        userId: order.agent.ownerId,
        type: "REFUND",
        title: `🔔 New Refund Request`,
        message: `Buyer Name: ${order.buyer.name || "Anonymous"}\nBuyer Wallet Address: ${buyerWallet || order.buyer.walletAddress || "Unknown"}\nAgent Purchased: ${order.agent.name}\nOrder ID: #${orderId.slice(-8).toUpperCase()}\nReason: ${reason}\nRequested Amount: ${refundAmount.toFixed(6)} ETH\nTime Submitted: ${new Date().toLocaleString()}`,
        status: "UNREAD",
      },
    });

    // Notify buyer on submission
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "REFUND",
        title: "✅ Refund Request Submitted",
        message: `Your refund request for agent "${order.agent.name}" (Order #${orderId.slice(-8).toUpperCase()}) was successfully submitted and is under review.`,
        status: "UNREAD",
      },
    });

    // Notify buyer if auto-approved
    if (isAutomatic) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: "REFUND",
          title: "✅ Refund Auto-Approved",
          message: `Your refund of ${refundAmount.toFixed(6)} ETH for "${order.agent.name}" has been automatically approved per this agent's refund policy.`,
          status: "UNREAD",
        },
      });
    }

    return NextResponse.json({ success: true, refundRequest });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
