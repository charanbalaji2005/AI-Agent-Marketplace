import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const agent = await prisma.agent.findUnique({
      where: { id },
      include: { refundPolicy: true },
    });

    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    return NextResponse.json({
      refundPolicy: agent.refundPolicy || {
        policyType: "APPROVAL_REQUIRED",
        windowMinutes: 360,
        refundPercentage: 100,
        maxRequests: 1,
        conditions: null,
        refundMessage: null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
