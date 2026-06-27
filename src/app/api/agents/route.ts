import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createAiNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const sort = searchParams.get("sort") || "rating";
    const maxPrice = searchParams.get("maxPrice");
    const mine = searchParams.get("mine") === "true";
    const limit = parseInt(searchParams.get("limit") || "50");

    let userId: string | undefined;
    if (mine) {
      const user = await requireAuth(req);
      userId = user.id;
    }

    const where: any = {
      status: "ACTIVE",
      ...(category && { category: category as any }),
      ...(maxPrice && { price: { lte: parseFloat(maxPrice) } }),
      ...(userId && { ownerId: userId }),
    };

    const orderBy: any =
      sort === "rating" ? { avgRating: "desc" } :
      sort === "orders" ? { totalOrders: "desc" } :
      sort === "price_low" ? { price: "asc" } :
      sort === "price_high" ? { price: "desc" } :
      { createdAt: "desc" };

    const agents = await prisma.agent.findMany({
      where,
      orderBy,
      take: limit,
      include: {
        owner: {
          select: { id: true, name: true, walletAddress: true, avatar: true },
        },
        _count: { select: { reviews: true } },
      },
    });

    return NextResponse.json({ agents });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();

    const {
      name, description, longDescription, category, prompt, price, tags,
      walletAddress, network, token, personality, tone, temperature, maxTokens,
      sessionDuration, refundPolicy
    } = body;

    if (!name || !description || !category || !prompt || !price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const agent = await prisma.agent.create({
      data: {
        ownerId: user.id,
        name,
        description,
        longDescription: longDescription || null,
        category,
        prompt,
        price: parseFloat(price),
        tags: tags || [],
        status: "ACTIVE",
        walletAddress: walletAddress || null,
        network: network || "Base",
        token: token || "ETH",
        personality: personality || null,
        tone: tone || "professional",
        temperature: temperature !== undefined ? parseFloat(temperature) : 0.7,
        maxTokens: maxTokens !== undefined ? parseInt(maxTokens) : 1000,
      },
    });

    // Create default agent pricing record
    await prisma.agentPricing.create({
      data: {
        agentId: agent.id,
        price: parseFloat(price),
        currency: token || "ETH",
        sessionDuration: sessionDuration || 6,
        refundPolicy: refundPolicy?.refundMessage || "Escrow refunds are eligible for 6 hours after purchase.",
      },
    });

    // Create RefundPolicy record
    if (refundPolicy) {
      await prisma.refundPolicy.create({
        data: {
          agentId: agent.id,
          policyType: refundPolicy.policyType || "APPROVAL_REQUIRED",
          windowMinutes: refundPolicy.windowMinutes || 360,
          refundPercentage: refundPolicy.refundPercentage || 100,
          maxRequests: refundPolicy.maxRequests || 1,
          conditions: refundPolicy.conditions || null,
          refundMessage: refundPolicy.refundMessage || null,
        },
      });
    } else {
      // Default policy
      await prisma.refundPolicy.create({
        data: { agentId: agent.id },
      });
    }

    // Update user role to CREATOR if needed
    if (user.role === "BUYER") {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: "CREATOR" },
      });
    }

    // Trigger AI notification
    try {
      await createAiNotification({
        userId: user.id,
        eventType: "NEW_AGENT",
        context: {
          agentName: agent.name,
          category: agent.category,
          description: agent.description,
        },
      });
    } catch (nErr) {
      console.error("Non-blocking notification error:", nErr);
    }

    return NextResponse.json({ agent }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
