import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    if (user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const refunds = await prisma.refundRequest.findMany({
      where: status && status !== "ALL" ? { status } : undefined,
      include: {
        order: {
          include: {
            buyer: { select: { id: true, name: true, avatar: true, walletAddress: true, email: true } },
            agent: {
              include: {
                owner: { select: { id: true, name: true, walletAddress: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ refunds });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
