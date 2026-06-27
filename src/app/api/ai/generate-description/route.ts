import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { generateAgentDescription } from "@/lib/groq";

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const { name, category, prompt } = body;

    if (!name || !prompt) {
      return NextResponse.json({ error: "name and prompt required" }, { status: 400 });
    }

    const description = await generateAgentDescription(name, category, prompt);
    return NextResponse.json({ description });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
