import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "dummy-key-for-build",
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    // Find chat session by order ID or session ID
    const chatSession = await prisma.chatSession.findFirst({
      where: {
        OR: [{ id }, { orderId: id }],
      },
      include: {
        order: {
          include: {
            agent: true,
          },
        },
      },
    });

    if (!chatSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Verify participant (must be buyer or creator/admin)
    if (chatSession.buyerId !== user.id && chatSession.order.agent.ownerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch conversation messages
    const history = await prisma.chatHistory.findMany({
      where: { sessionId: chatSession.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ chatSession, history });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const { message } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Message content required" }, { status: 400 });
    }

    const chatSession = await prisma.chatSession.findFirst({
      where: {
        OR: [{ id }, { orderId: id }],
      },
      include: {
        order: {
          include: {
            agent: true,
          },
        },
      },
    });

    if (!chatSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Lock backend API request if session timer has expired
    const isExpired =
      chatSession.status === "EXPIRED" ||
      new Date(chatSession.expiryTime).getTime() <= Date.now();

    if (isExpired) {
      if (chatSession.status !== "EXPIRED") {
        await prisma.chatSession.update({
          where: { id: chatSession.id },
          data: { status: "EXPIRED" },
        });
      }
      return NextResponse.json({ error: "Session Expired. Please purchase again to continue." }, { status: 403 });
    }

    // Verify client is the buyer
    if (chatSession.buyerId !== user.id) {
      return NextResponse.json({ error: "Unauthorized session participant" }, { status: 403 });
    }

    // Save user prompt message to database
    const userMsg = await prisma.chatHistory.create({
      data: {
        sessionId: chatSession.id,
        sender: "USER",
        content: message,
      },
    });

    // Fetch conversation thread history to build context memory
    const history = await prisma.chatHistory.findMany({
      where: { sessionId: chatSession.id },
      orderBy: { createdAt: "asc" },
    });

    const agent = chatSession.order.agent;

    // Compile messages for Groq completion
    const systemPrompt = `You are ${agent.name}, a specialized AI assistant.
Personality: ${agent.personality || "Professional expert"}
Tone: ${agent.tone || "professional"}
Instructions: ${agent.prompt}

Always provide clear, thorough, and formatted markdown responses.`;

    const groqMessages: any[] = [
      { role: "system", content: systemPrompt },
      ...history.map((msg: any) => ({
        role: msg.sender === "USER" ? "user" : "assistant",
        content: msg.content,
      })),
    ];

    // Trigger completion
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: groqMessages,
      temperature: agent.temperature || 0.7,
      max_tokens: agent.maxTokens || 1000,
    });

    const responseContent = completion.choices[0]?.message?.content || "No response received from agent.";

    // Save agent response to database
    const agentMsg = await prisma.chatHistory.create({
      data: {
        sessionId: chatSession.id,
        sender: "AGENT",
        content: responseContent,
      },
    });

    return NextResponse.json({
      success: true,
      userMessage: userMsg,
      agentMessage: agentMsg,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
