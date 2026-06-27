import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const agentId = searchParams.get("agentId");

    const reviews = await prisma.review.findMany({
      where: { ...(agentId && { agentId }) },
      include: {
        reviewer: { select: { id: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({ reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { orderId, rating, comment } = body;

    if (!orderId || !rating) {
      return NextResponse.json({ error: "orderId and rating are required" }, { status: 400 });
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
    }

    // Verify order belongs to this buyer and is completed
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { agent: true },
    });

    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.buyerId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (order.status !== "COMPLETED") return NextResponse.json({ error: "Order not completed" }, { status: 400 });

    // Check for existing review
    const existing = await prisma.review.findUnique({ where: { orderId } });
    if (existing) return NextResponse.json({ error: "Already reviewed" }, { status: 409 });

    const review = await prisma.review.create({
      data: {
        orderId,
        agentId: order.agentId,
        reviewerId: user.id,
        rating,
        comment: comment || null,
      },
    });

    // Recalculate agent average rating
    const allReviews = await prisma.review.findMany({
      where: { agentId: order.agentId },
      select: { rating: true },
    });
    const avgRating = allReviews.reduce((s: number, r: any) => s + r.rating, 0) / allReviews.length;

    await prisma.agent.update({
      where: { id: order.agentId },
      data: {
        avgRating,
        reputationScore: Math.min(100, avgRating * 20),
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
