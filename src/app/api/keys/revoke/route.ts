import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { keyId } = body;

    if (!keyId) {
      return NextResponse.json({ error: "Missing key ID" }, { status: 400 });
    }

    const key = await prisma.apiKey.findUnique({
      where: { id: keyId },
    });

    if (!key || key.userId !== user.id) {
      return NextResponse.json({ error: "API Key not found or unauthorized" }, { status: 404 });
    }

    // Revoke key
    const updated = await prisma.apiKey.update({
      where: { id: keyId },
      data: { status: "REVOKED" },
    });

    // Write audit log
    await prisma.adminAudit.create({
      data: {
        adminWallet: user.walletAddress || "Developer",
        action: "REVOKE_API_KEY",
        target: keyId,
        details: `Revoked API Key for Agent ${key.agentId}.`,
      },
    });

    return NextResponse.json({ success: true, key: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
