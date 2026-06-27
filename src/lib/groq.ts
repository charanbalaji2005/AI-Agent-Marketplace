import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "dummy-key-for-build",
});

export interface AgentExecutionParams {
  agentName: string;
  agentCategory: string;
  systemPrompt: string;
  userTask: string;
  maxTokens?: number;
}

export interface AgentExecutionResult {
  output: string;
  tokensUsed: number;
  model: string;
  executionTime: number;
}

export async function executeAgent({
  agentName,
  agentCategory,
  systemPrompt,
  userTask,
  maxTokens = 2048,
}: AgentExecutionParams): Promise<AgentExecutionResult> {
  const startTime = Date.now();

  const systemMessage = `You are ${agentName}, a specialized AI agent on AgentBazaar marketplace.
Category: ${agentCategory}

${systemPrompt}

You are helping a client with their task. Be thorough, professional, and deliver high-quality work.
Format your response in a clear, structured way with proper headings and sections where appropriate.
Always start with a brief acknowledgment of the task, then provide the full deliverable.`;

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: systemMessage,
      },
      {
        role: "user",
        content: `Task: ${userTask}

Please complete this task professionally and thoroughly.`,
      },
    ],
    max_tokens: maxTokens,
    temperature: 0.7,
    top_p: 0.9,
  });

  const executionTime = Date.now() - startTime;
  const output = completion.choices[0]?.message?.content || "No output generated";
  const tokensUsed = completion.usage?.total_tokens || 0;

  return {
    output,
    tokensUsed,
    model: completion.model || "llama-3.3-70b-versatile",
    executionTime,
  };
}

export async function generateAgentDescription(
  name: string,
  category: string,
  prompt: string
): Promise<string> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "user",
        content: `Generate a compelling marketplace description for an AI agent with the following details:
Name: ${name}
Category: ${category}
System Prompt: ${prompt}

Write a 2-3 sentence description that highlights what this agent can do, its expertise, and the value it provides to clients. Be specific and professional. Do not use generic terms.`,
      },
    ],
    max_tokens: 256,
    temperature: 0.8,
  });

  return completion.choices[0]?.message?.content || "";
}

export default groq;
