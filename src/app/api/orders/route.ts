import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { executeAgent } from "@/lib/groq";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const role = searchParams.get("role") || "buyer";

    const where: any =
      role === "seller"
        ? { agent: { ownerId: user.id } }
        : { buyerId: user.id };

    const orders = await prisma.order.findMany({
      where,
      include: {
        agent: {
          select: { id: true, name: true, category: true, imageUrl: true, price: true },
        },
        buyer: {
          select: { id: true, name: true, walletAddress: true },
        },
        review: true,
        chatSession: true,
        refundRequest: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ orders });
  } catch (err: any) {
    if (err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { agentId, taskDescription, txHash, escrowOrderId, price } = body;

    if (!agentId || !taskDescription || !txHash) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    // Create the order in PENDING status initially
    const order = await prisma.order.create({
      data: {
        buyerId: user.id,
        agentId,
        status: "PROCESSING",
        taskDescription,
        price: price || agent.price,
        escrowTxHash: txHash,
        escrowOrderId: escrowOrderId?.toString(),
      },
    });

    // Create the 6-hour chat session
    const startTime = new Date();
    const expiryTime = new Date(startTime.getTime() + 6 * 60 * 60 * 1000); // 6 hours from now
    
    const chatSession = await prisma.chatSession.create({
      data: {
        orderId: order.id,
        buyerId: user.id,
        agentId,
        startTime,
        expiryTime,
        status: "ACTIVE",
      },
    });

    // Seed the first user message in ChatHistory
    await prisma.chatHistory.create({
      data: {
        sessionId: chatSession.id,
        sender: "USER",
        content: taskDescription,
      },
    });

    // Record payment transaction
    await prisma.transaction.create({
      data: {
        userId: user.id,
        orderId: order.id,
        txHash,
        amount: price || agent.price,
        type: "PAYMENT",
        status: "CONFIRMED",
      },
    });

    // Execute AI agent response asynchronously
    executeAgentTask(order.id, chatSession.id, agent, taskDescription);

    return NextResponse.json({ order, chatSession }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function executeAgentTask(orderId: string, sessionId: string, agent: any, taskDescription: string) {
  try {
    const result = await executeAgent({
      agentName: agent.name,
      agentCategory: agent.category,
      systemPrompt: agent.prompt,
      userTask: taskDescription,
      maxTokens: 2048,
    });

    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "COMPLETED",
        result: result.output,
        completedAt: new Date(),
      },
    });

    // Append AI agent initial output message in ChatHistory
    await prisma.chatHistory.create({
      data: {
        sessionId,
        sender: "AGENT",
        content: result.output,
      },
    });

    // Update agent stats
    await prisma.agent.update({
      where: { id: agent.id },
      data: {
        totalOrders: { increment: 1 },
        successRate: 98,
      },
    });
  } catch (err) {
    console.error("Agent execution failed:", err);
    await prisma.order.update({
      where: { id: orderId },
      data: { status: "DISPUTED" },
    });
  }
}
