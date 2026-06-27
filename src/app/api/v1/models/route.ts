import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/apiKeyAuth";

export async function GET(req: NextRequest) {
  // Validate API key
  const auth = await validateApiKey(req);
  if (!auth) {
    return NextResponse.json({ error: "Session Expired or Unauthorized API Key" }, { status: 401 });
  }

  const { agent } = auth;

  try {
    return NextResponse.json({
      model: {
        id: agent.id,
        name: agent.name,
        category: agent.category,
        description: agent.description,
        tags: agent.tags,
        maxTokens: agent.maxTokens,
        temperature: agent.temperature,
        tone: agent.tone,
        personality: agent.personality,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
