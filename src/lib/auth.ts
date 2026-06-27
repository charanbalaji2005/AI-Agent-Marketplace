import { PrivyClient } from "@privy-io/server-auth";
import { prisma } from "./prisma";
import { NextRequest } from "next/server";

const privyClient = new PrivyClient(
  process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
  process.env.PRIVY_APP_SECRET!
);

export async function verifyPrivyToken(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.replace("Bearer ", "");

  try {
    const verifiedClaims = await privyClient.verifyAuthToken(token);
    return verifiedClaims;
  } catch {
    return null;
  }
}

export async function getOrCreateUser(privyId: string, userData: {
  email?: string;
  name?: string;
  walletAddress?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { privyId },
  });

  if (existing) {
    // If existing user has no avatar, assign a random one
    if (!existing.avatar) {
      const randomAvatarIndex = Math.floor(Math.random() * 4) + 1;
      const avatar = `/avatars/avatar_${randomAvatarIndex}.png`;
      return prisma.user.update({
        where: { privyId },
        data: {
          avatar,
          ...(userData.walletAddress && !existing.walletAddress && { walletAddress: userData.walletAddress }),
        },
      });
    }
    // Update wallet if provided
    if (userData.walletAddress && !existing.walletAddress) {
      return prisma.user.update({
        where: { privyId },
        data: { walletAddress: userData.walletAddress },
      });
    }
    return existing;
  }

  // Generate random avatar
  const randomAvatarIndex = Math.floor(Math.random() * 4) + 1;
  const avatar = `/avatars/avatar_${randomAvatarIndex}.png`;

  return prisma.user.create({
    data: {
      privyId,
      email: userData.email,
      name: userData.name || "Anonymous",
      walletAddress: userData.walletAddress,
      avatar,
      role: "BUYER",
    },
  });
}

export async function requireAuth(req: NextRequest) {
  const claims = await verifyPrivyToken(req);
  if (!claims) {
    throw new Error("Unauthorized");
  }

  const user = await prisma.user.findUnique({
    where: { privyId: claims.userId },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}
