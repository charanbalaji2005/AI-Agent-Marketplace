import { NextRequest, NextResponse } from "next/server";

// ============================================================
// Token Bucket Rate Limiter (in-memory, per IP)
// Limit: 60 requests / 60 seconds for /api/v1/* routes
// ============================================================
const TOKEN_BUCKET_CAPACITY = 60;
const TOKEN_REFILL_RATE = 1; // tokens per second

interface Bucket {
  tokens: number;
  lastRefill: number; // epoch ms
}

const buckets = new Map<string, Bucket>();

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  let bucket = buckets.get(ip);

  if (!bucket) {
    bucket = { tokens: TOKEN_BUCKET_CAPACITY, lastRefill: now };
    buckets.set(ip, bucket);
  }

  // Refill tokens based on elapsed time
  const elapsed = (now - bucket.lastRefill) / 1000; // seconds
  const tokensToAdd = Math.floor(elapsed * TOKEN_REFILL_RATE);
  if (tokensToAdd > 0) {
    bucket.tokens = Math.min(TOKEN_BUCKET_CAPACITY, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }

  if (bucket.tokens <= 0) {
    return { allowed: false, remaining: 0 };
  }

  bucket.tokens -= 1;
  return { allowed: true, remaining: bucket.tokens };
}

// ============================================================
// XSS Sanitization - strip dangerous HTML characters from body
// ============================================================
function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;")
      .replace(/\//g, "&#x2F;")
      .replace(/`/g, "&#x60;")
      .replace(/=/g, "&#x3D;");
  }
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, sanitizeValue(v)])
    );
  }
  return value;
}

export function sanitizeRequestBody(body: Record<string, unknown>): Record<string, unknown> {
  return sanitizeValue(body) as Record<string, unknown>;
}

// ============================================================
// Middleware Entrypoint
// ============================================================
export function middleware(req: NextRequest) {
  const url = req.nextUrl.pathname;

  // Apply rate limiting only to /api/v1/* routes
  if (url.startsWith("/api/v1/")) {
    const ip = getClientIp(req);
    const { allowed, remaining } = checkRateLimit(ip);

    if (!allowed) {
      return NextResponse.json(
        {
          error: "Too Many Requests",
          message: "You have exceeded the 60 requests/minute limit. Please slow down.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "60",
            "X-RateLimit-Limit": String(TOKEN_BUCKET_CAPACITY),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const response = NextResponse.next();
    response.headers.set("X-RateLimit-Limit", String(TOKEN_BUCKET_CAPACITY));
    response.headers.set("X-RateLimit-Remaining", String(remaining));
    return response;
  }

  // Apply security headers globally
  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
