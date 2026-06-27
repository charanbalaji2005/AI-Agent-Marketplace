import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { executeAgent } from "@/lib/groq";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { agent: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.buyerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Execute the agent
    const result = await executeAgent({
      agentName: order.agent.name,
      agentCategory: order.agent.category,
      systemPrompt: order.agent.prompt,
      userTask: order.taskDescription,
      maxTokens: 2048,
    });

    // Update order with result
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "COMPLETED",
        result: result.output,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      order: updated,
      result: result.output,
      meta: {
        model: result.model,
        tokensUsed: result.tokensUsed,
        executionTime: result.executionTime,
      },
    });
  } catch (err: any) {
    console.error("AI execute error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
