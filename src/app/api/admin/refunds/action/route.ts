import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    // Verify authorized wallet
    const adminWallet = process.env.ADMIN_WALLET_ADDRESS || "0xEdCC8975e1176126e3af1441C69a539589E6055A";
    if (!user.walletAddress || user.walletAddress.toLowerCase() !== adminWallet.toLowerCase()) {
      return NextResponse.json({ error: "Access Denied" }, { status: 403 });
    }

    const body = await req.json();
    const { refundRequestId, action, txHash } = body;

    if (!refundRequestId || !action) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    const refundRequest = await prisma.refundRequest.findUnique({
      where: { id: refundRequestId },
      include: { order: true },
    });

    if (!refundRequest) {
      return NextResponse.json({ error: "Refund request not found" }, { status: 404 });
    }

    const order = refundRequest.order;

    if (action === "APPROVE") {
      // Update refund request and order status
      await prisma.refundRequest.update({
        where: { id: refundRequestId },
        data: { status: "APPROVED", txHash },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { status: "REFUNDED", refundTxHash: txHash },
      });

      // Record refund transaction
      await prisma.transaction.create({
        data: {
          userId: order.buyerId,
          orderId: order.id,
          txHash: txHash || `local-refund-${order.id}`,
          amount: order.price,
          type: "REFUND",
          status: "CONFIRMED",
        },
      });

      // Notify Buyer
      await prisma.notification.create({
        data: {
          userId: order.buyerId,
          type: "REFUND",
          title: "Refund Approved",
          message: `Your refund request for order ${order.id} has been approved. Funds have been sent to your wallet.`,
        },
      });

      // Log admin audit action
      await prisma.adminAudit.create({
        data: {
          adminWallet: user.walletAddress,
          action: "APPROVE_REFUND",
          target: order.id,
          details: `Approved refund request ${refundRequestId} for ${order.price} ETH. Tx: ${txHash || "N/A"}.`,
        },
      });

    } else if (action === "REJECT") {
      // Reject refund, returning order to processing / complete state for payout releases
      await prisma.refundRequest.update({
        where: { id: refundRequestId },
        data: { status: "REJECTED" },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { status: "COMPLETED" },
      });

      // Notify Buyer
      await prisma.notification.create({
        data: {
          userId: order.buyerId,
          type: "REFUND",
          title: "Refund Request Rejected",
          message: `Your dispute for order ${order.id} has been reviewed and rejected by the admin.`,
        },
      });

      // Log admin audit action
      await prisma.adminAudit.create({
        data: {
          adminWallet: user.walletAddress,
          action: "REJECT_REFUND",
          target: order.id,
          details: `Rejected refund request ${refundRequestId} for order ${order.id}.`,
        },
      });

    } else {
      return NextResponse.json({ error: "Invalid action type" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
