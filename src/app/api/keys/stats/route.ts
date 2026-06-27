import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const keyId = searchParams.get("keyId");

    if (!keyId) {
      return NextResponse.json({ error: "Missing key ID parameter" }, { status: 400 });
    }

    const key = await prisma.apiKey.findUnique({
      where: { id: keyId },
    });

    if (!key || key.userId !== user.id) {
      return NextResponse.json({ error: "API Key not found or unauthorized" }, { status: 404 });
    }

    // Load usage logs
    const logs = await prisma.apiUsageLog.findMany({
      where: { apiKeyId: keyId },
      orderBy: { createdAt: "desc" },
    });

    const totalRequests = logs.length;
    const tokensUsed = logs.reduce((sum: number, log: any) => sum + log.tokensUsed, 0);
    const avgResponseTime =
      totalRequests > 0
        ? logs.reduce((sum: number, log: any) => sum + log.responseTime, 0) / totalRequests
        : 0;

    const errors = logs.filter((log: any) => log.status === "ERROR").length;

    // Remaining session time in seconds
    const remainingTime = Math.max(
      0,
      Math.floor((new Date(key.expiresAt).getTime() - Date.now()) / 1000)
    );

    return NextResponse.json({
      success: true,
      stats: {
        apiKeyId: key.id,
        totalRequests,
        tokensUsed,
        averageResponseTimeMs: Math.round(avgResponseTime),
        errors,
        rateLimit: key.rateLimit,
        remainingTimeSeconds: remainingTime,
        expiresAt: key.expiresAt,
        status: key.status,
      },
    });
  } catch (err: any) {
    console.error("Failed to fetch key statistics:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
