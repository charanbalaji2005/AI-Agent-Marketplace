import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateApiKey } from "@/lib/apiKeyAuth";

export async function GET(req: NextRequest) {
  // Validate API key
  const auth = await validateApiKey(req);
  if (!auth) {
    return NextResponse.json({ error: "Session Expired or Unauthorized API Key" }, { status: 401 });
  }

  const { apiKeyRecord } = auth;

  try {
    // Fetch usage logs for this API key
    const logs = await prisma.apiUsageLog.findMany({
      where: { apiKeyId: apiKeyRecord.id },
      orderBy: { createdAt: "desc" },
    });

    const totalRequests = logs.length;
    const tokensUsed = logs.reduce((sum: number, log: any) => sum + log.tokensUsed, 0);
    const avgResponseTime =
      totalRequests > 0
        ? logs.reduce((sum: number, log: any) => sum + log.responseTime, 0) / totalRequests
        : 0;

    const errors = logs.filter((log: any) => log.status === "ERROR").length;

    // Calculate remaining session time in seconds
    const remainingTime = Math.max(
      0,
      Math.floor((new Date(apiKeyRecord.expiresAt).getTime() - Date.now()) / 1000)
    );

    return NextResponse.json({
      apiKeyId: apiKeyRecord.id,
      totalRequests,
      tokensUsed,
      averageResponseTimeMs: Math.round(avgResponseTime),
      errors,
      rateLimit: apiKeyRecord.rateLimit,
      remainingTimeSeconds: remainingTime,
      expiresAt: apiKeyRecord.expiresAt,
      status: apiKeyRecord.status,
    });
  } catch (err: any) {
    console.error("Failed to compile usage report:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
