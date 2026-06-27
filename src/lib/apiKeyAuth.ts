import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export interface ApiKeyAuthResult {
  apiKeyRecord: any;
  agent: any;
  user: any;
}

export async function validateApiKey(req: NextRequest): Promise<ApiKeyAuthResult | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const rawKey = authHeader.replace("Bearer ", "").trim();
  if (!rawKey) return null;

  // Hash the key using SHA-256
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  try {
    const apiKeyRecord = await prisma.apiKey.findUnique({
      where: { keyHash },
      include: {
        agent: true,
        user: true,
      },
    });

    if (!apiKeyRecord) {
      return null;
    }

    // Check status and expiration time
    const isExpired =
      apiKeyRecord.status === "EXPIRED" ||
      new Date(apiKeyRecord.expiresAt).getTime() <= Date.now();

    if (isExpired) {
      if (apiKeyRecord.status !== "EXPIRED") {
        await prisma.apiKey.update({
          where: { id: apiKeyRecord.id },
          data: { status: "EXPIRED" },
        });
      }
      return null;
    }

    if (apiKeyRecord.status !== "ACTIVE") {
      return null;
    }

    return {
      apiKeyRecord,
      agent: apiKeyRecord.agent,
      user: apiKeyRecord.user,
    };
  } catch (err) {
    console.error("API key validation failed:", err);
    return null;
  }
}
