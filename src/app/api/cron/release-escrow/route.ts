import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { releasePaymentOnChain } from "@/lib/escrow";

export async function GET(req: NextRequest) {
  try {
    // Basic auth check using secret header if provided, otherwise standard invocation
    const authHeader = req.headers.get("Authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find orders that are eligible for escrow release
    const eligibleOrders = await prisma.order.findMany({
      where: {
        status: { in: ["PROCESSING", "COMPLETED"] },
        releaseTxHash: null,
        refundTxHash: null,
        escrowOrderId: { not: null },
      },
      include: {
        agent: {
          include: {
            refundPolicy: true,
          },
        },
        refundRequest: true,
      },
    });

    const releasedOrders: Array<{ orderId: string; txHash: string | null; simulated: boolean }> = [];

    for (const order of eligibleOrders) {
      // If there is an active refund request that is not rejected/cancelled, skip releasing
      if (
        order.refundRequest &&
        !["REJECTED", "CANCELLED", "EXPIRED"].includes(order.refundRequest.status)
      ) {
        continue;
      }

      // Check if refund window has expired
      const policy = order.agent.refundPolicy;
      const windowMinutes = policy ? policy.windowMinutes : 360; // default 6 hours
      const windowMs = windowMinutes * 60 * 1000;
      const elapsed = Date.now() - new Date(order.createdAt).getTime();

      if (elapsed > windowMs) {
        // Release escrow payment on-chain
        const escrowResult = await releasePaymentOnChain(order.escrowOrderId!);

        // Update order status and releaseTxHash in database
        const releaseTx = escrowResult.txHash || `simulated-release-${order.id}`;
        
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: "COMPLETED",
            releaseTxHash: releaseTx,
            completedAt: new Date(),
          },
        });

        // Record RELEASE transaction in DB
        await prisma.transaction.create({
          data: {
            userId: order.agent.ownerId,
            orderId: order.id,
            txHash: releaseTx,
            amount: order.price,
            type: "RELEASE",
            status: "CONFIRMED",
          },
        });

        // Notify creator
        await prisma.notification.create({
          data: {
            userId: order.agent.ownerId,
            type: "ESCROW",
            title: "💰 Escrow Released / Payment Completed",
            message: `Payment of ${order.price} ETH for order #${order.id.slice(-8).toUpperCase()} on agent "${order.agent.name}" has been released to your payout wallet as the refund window expired.`,
            status: "UNREAD",
          },
        });

        // Notify buyer
        await prisma.notification.create({
          data: {
            userId: order.buyerId,
            type: "ESCROW",
            title: "💰 Escrow Released to Creator",
            message: `The escrow payment of ${order.price} ETH for agent "${order.agent.name}" has been released to the creator.`,
            status: "UNREAD",
          },
        });

        releasedOrders.push({
          orderId: order.id,
          txHash: escrowResult.txHash,
          simulated: escrowResult.simulated,
        });
      }
    }

    return NextResponse.json({ success: true, releasedCount: releasedOrders.length, details: releasedOrders });
  } catch (err: any) {
    console.error("Cron release escrow failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
