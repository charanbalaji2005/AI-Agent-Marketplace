import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { keyId } = body;

    if (!keyId) {
      return NextResponse.json({ error: "Missing key ID" }, { status: 400 });
    }

    const oldKey = await prisma.apiKey.findUnique({
      where: { id: keyId },
    });

    if (!oldKey || oldKey.userId !== user.id) {
      return NextResponse.json({ error: "API Key not found or unauthorized" }, { status: 404 });
    }

    // Revoke old key
    await prisma.apiKey.update({
      where: { id: keyId },
      data: { status: "REVOKED" },
    });

    // Generate new key
    const rawKey = `ab_live_${crypto.randomBytes(24).toString("hex")}`;
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    const newKey = await prisma.apiKey.create({
      data: {
        userId: user.id,
        agentId: oldKey.agentId,
        keyHash,
        status: "ACTIVE",
        expiresAt: oldKey.expiresAt,
        rateLimit: oldKey.rateLimit,
      },
    });

    // Write audit log
    await prisma.adminAudit.create({
      data: {
        adminWallet: user.walletAddress || "Developer",
        action: "REGENERATE_API_KEY",
        target: newKey.id,
        details: `Regenerated API Key for Agent ${oldKey.agentId} (Revoked old key ${keyId}).`,
      },
    });

    return NextResponse.json({
      success: true,
      apiKey: rawKey,
      expiresAt: newKey.expiresAt,
      keyId: newKey.id,
    });
  } catch (err: any) {
    console.error("API Key regeneration failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
