import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPrivyToken, getOrCreateUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const claims = await verifyPrivyToken(req);
    if (!claims) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { email, name, walletAddress } = body;

    const user = await getOrCreateUser(claims.userId, {
      email,
      name,
      walletAddress,
    });

    return NextResponse.json({ user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const claims = await verifyPrivyToken(req);
    if (!claims) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { privyId: claims.userId },
      include: {
        agents: {
          where: { status: "ACTIVE" },
          select: { id: true, name: true, category: true, price: true, avgRating: true, totalOrders: true, description: true },
        },
        _count: {
          select: { buyerOrders: true, agents: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Calculate total sales and revenue
    const completedOrders = await prisma.order.findMany({
      where: {
        agent: { ownerId: user.id },
        status: "COMPLETED",
      },
      select: { price: true },
    });

    const totalSalesAmount = completedOrders.reduce((sum: number, o: any) => sum + o.price, 0);
    const revenueAmount = totalSalesAmount * 0.95; // 5% platform commission

    // Calculate tasks completed
    const tasksCompleted = user.agents.reduce((sum: number, a: any) => sum + a.totalOrders, 0);

    // Calculate reviews count
    const reviewsCount = await prisma.review.count({
      where: { agent: { ownerId: user.id } },
    });

    // Fetch the list of reviews
    const reviewsList = await prisma.review.findMany({
      where: { agent: { ownerId: user.id } },
      include: {
        reviewer: { select: { name: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    // Fetch user purchased orders details (to show Purchased Agents list)
    const purchasedOrders = await prisma.order.findMany({
      where: {
        buyerId: user.id,
        status: "COMPLETED",
      },
      include: {
        agent: {
          select: { id: true, name: true, category: true, imageUrl: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      user,
      stats: {
        agentsPublished: user._count.agents,
        agentsPurchased: user._count.buyerOrders,
        totalSales: totalSalesAmount,
        revenue: revenueAmount,
        tasksCompleted,
        reviewsCount,
      },
      reviewsList,
      purchasedAgents: purchasedOrders.map((o: any) => o.agent),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const claims = await verifyPrivyToken(req);
    if (!claims) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, bio, avatar, walletAddress } = body;

    const user = await prisma.user.update({
      where: { privyId: claims.userId },
      data: {
        ...(name && { name }),
        ...(bio !== undefined && { bio }),
        ...(avatar && { avatar }),
        ...(walletAddress && { walletAddress }),
      },
    });

    return NextResponse.json({ user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
