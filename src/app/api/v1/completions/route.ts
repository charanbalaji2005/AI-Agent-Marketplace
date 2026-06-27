import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateApiKey } from "@/lib/apiKeyAuth";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "dummy-key-for-build",
});

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";

  // Validate API key
  const auth = await validateApiKey(req);
  if (!auth) {
    return NextResponse.json({ error: "Session Expired or Unauthorized API Key" }, { status: 401 });
  }

  const { apiKeyRecord, agent } = auth;

  try {
    const body = await req.json();
    const { prompt } = body;

    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: "Prompt content required" }, { status: 400 });
    }

    const systemPrompt = `You are ${agent.name}, a specialized AI assistant.
Personality: ${agent.personality || "Professional expert"}
Tone: ${agent.tone || "professional"}
Instructions: ${agent.prompt}

Always provide clear, thorough, and formatted markdown responses.`;

    const groqMessages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ];

    // Trigger completion
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: groqMessages as any,
      temperature: agent.temperature || 0.7,
      max_tokens: agent.maxTokens || 1000,
    });

    const responseContent = completion.choices[0]?.message?.content || "";
    const tokensUsed = completion.usage?.total_tokens || 0;
    const responseTime = Date.now() - startTime;

    // Log the API usage in the database
    await prisma.apiUsageLog.create({
      data: {
        apiKeyId: apiKeyRecord.id,
        endpoint: "POST /api/v1/completions",
        responseTime,
        tokensUsed,
        status: "SUCCESS",
        clientIp,
      },
    });

    // Update API key metadata
    await prisma.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: {
        usageCount: { increment: 1 },
        lastUsed: new Date(),
      },
    });

    return NextResponse.json({
      text: responseContent,
      tokensUsed,
      responseTime,
      model: completion.model,
    });
  } catch (err: any) {
    console.error("API Completion execution failed:", err);
    const responseTime = Date.now() - startTime;

    // Log the error usage
    await prisma.apiUsageLog.create({
      data: {
        apiKeyId: apiKeyRecord.id,
        endpoint: "POST /api/v1/completions",
        responseTime,
        tokensUsed: 0,
        status: "ERROR",
        errorMessage: err.message,
        clientIp,
      },
    });

    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
