import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { orderId, agentId } = body;

    if (!orderId || !agentId) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    // Verify order ownership
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { chatSession: true },
    });

    if (!order || order.buyerId !== user.id) {
      return NextResponse.json({ error: "Order not found or unauthorized" }, { status: 404 });
    }

    if (order.agentId !== agentId) {
      return NextResponse.json({ error: "Agent ID mismatch" }, { status: 400 });
    }

    if (!order.chatSession) {
      return NextResponse.json({ error: "No active session found for this purchase" }, { status: 400 });
    }

    // Generate secure API Key
    const rawKey = `ab_live_${crypto.randomBytes(24).toString("hex")}`;
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    // Check if an API key already exists for this session
    const existing = await prisma.apiKey.findUnique({
      where: { keyHash },
    });

    if (existing) {
      return NextResponse.json({ error: "Key conflict, please try again" }, { status: 500 });
    }

    // Create the ApiKey in the database
    const apiKey = await prisma.apiKey.create({
      data: {
        userId: user.id,
        agentId,
        keyHash,
        status: "ACTIVE",
        expiresAt: order.chatSession.expiryTime,
        rateLimit: 60, // default 60 requests per minute
      },
    });

    // Log admin audit / security log
    await prisma.adminAudit.create({
      data: {
        adminWallet: user.walletAddress || "Developer",
        action: "GENERATE_API_KEY",
        target: apiKey.id,
        details: `Generated API key for Agent ${agentId} (Expires: ${order.chatSession.expiryTime.toISOString()}).`,
      },
    });

    return NextResponse.json({
      success: true,
      apiKey: rawKey,
      expiresAt: apiKey.expiresAt,
    }, { status: 201 });
  } catch (err: any) {
    console.error("API Key generation failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
