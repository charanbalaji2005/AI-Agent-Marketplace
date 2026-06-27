import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        agent: {
          include: {
            owner: { select: { id: true, name: true, walletAddress: true } },
            refundPolicy: true,
          },
        },
        buyer: { select: { id: true, name: true, walletAddress: true } },
        review: {
          include: { reviewer: { select: { id: true, name: true } } },
        },
        transactions: true,
        refundRequest: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Only buyer or agent owner can view
    if (order.buyerId !== user.id && order.agent.ownerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ order });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const { action, txHash } = body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { agent: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (action === "release") {
      // Only buyer can release payment
      if (order.buyerId !== user.id) {
        return NextResponse.json({ error: "Only buyer can release payment" }, { status: 403 });
      }

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: "COMPLETED",
          releaseTxHash: txHash,
          completedAt: new Date(),
        },
      });

      // Record release transaction
      if (txHash) {
        await prisma.transaction.create({
          data: {
            userId: user.id,
            orderId: order.id,
            txHash,
            amount: order.price,
            type: "RELEASE",
            status: "CONFIRMED",
          },
        });
      }

      // Update agent stats
      await prisma.agent.update({
        where: { id: order.agentId },
        data: { totalOrders: { increment: 1 } },
      });

      return NextResponse.json({ order: updated });
    }

    if (action === "refund") {
      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: "REFUNDED",
          refundTxHash: txHash,
        },
      });
      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
