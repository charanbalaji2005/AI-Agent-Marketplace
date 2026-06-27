import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    // Verify authorized wallet
    const adminWallet = process.env.ADMIN_WALLET_ADDRESS || "0xEdCC8975e1176126e3af1441C69a539589E6055A";
    if (!user.walletAddress || user.walletAddress.toLowerCase() !== adminWallet.toLowerCase()) {
      return NextResponse.json({ error: "Access Denied: Unauthorized admin wallet address" }, { status: 403 });
    }

    // Fetch dashboard stats
    const totalUsers = await prisma.user.count();
    const totalCreators = await prisma.user.count({ where: { role: "CREATOR" } });
    const totalAgents = await prisma.agent.count();
    const totalOrders = await prisma.order.count();
    const totalEscrowAmount = await prisma.order.aggregate({
      where: { status: { in: ["PENDING", "PROCESSING", "DISPUTED"] } },
      _sum: { price: true },
    });

    // Fetch lists
    const usersList = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const agentsList = await prisma.agent.findMany({
      include: {
        owner: { select: { name: true, walletAddress: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const ordersList = await prisma.order.findMany({
      include: {
        buyer: { select: { name: true, walletAddress: true } },
        agent: { select: { name: true, ownerId: true } },
        chatSession: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const refundRequests = await prisma.refundRequest.findMany({
      include: {
        order: {
          include: {
            buyer: { select: { name: true, walletAddress: true } },
            agent: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const auditLogs = await prisma.adminAudit.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      stats: {
        totalUsers,
        totalCreators,
        totalAgents,
        totalOrders,
        escrowBalance: totalEscrowAmount._sum.price || 0,
      },
      users: usersList,
      agents: agentsList,
      orders: ordersList,
      refundRequests,
      auditLogs,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
