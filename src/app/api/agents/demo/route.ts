import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "dummy-key-for-build",
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId, message, history } = body;

    if (!agentId || !message) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    // Fetch the agent's system prompt and configuration
    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!agent || agent.status !== "ACTIVE") {
      return NextResponse.json({ error: "Agent not found or unavailable" }, { status: 404 });
    }

    const conversationHistory = Array.isArray(history) ? history : [];
    
    const systemPrompt = `You are ${agent.name}, a specialized AI assistant.
Personality: ${agent.personality || "Professional expert"}
Tone: ${agent.tone || "professional"}
Instructions: ${agent.prompt}

Always provide clear, thorough, and formatted responses. Mention that this is a profile trial demo.`;

    const groqMessages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.map((m: any) => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content,
      })),
      { role: "user", content: message },
    ];

    // Trigger completion
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: groqMessages as any,
      temperature: agent.temperature || 0.7,
      max_tokens: 300, // limit demo completion size
    });

    const responseContent = completion.choices[0]?.message?.content || "";

    return NextResponse.json({
      success: true,
      response: responseContent,
    });
  } catch (err: any) {
    console.error("Demo chat failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
