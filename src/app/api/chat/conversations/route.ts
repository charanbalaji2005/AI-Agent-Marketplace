import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const { agentId } = body;

    if (!agentId) {
      return NextResponse.json({ error: "agentId is required" }, { status: 400 });
    }

    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    const creatorId = agent.ownerId;
    const userId = user.id;

    if (creatorId === userId) {
      return NextResponse.json({ error: "Cannot start a chat with yourself" }, { status: 400 });
    }

    // Find or create conversation
    let conversation = await prisma.conversation.findUnique({
      where: {
        userId_creatorId_agentId: {
          userId,
          creatorId,
          agentId
        }
      },
      include: {
        agent: true,
        creator: {
          select: { id: true, name: true, avatar: true, walletAddress: true }
        },
        user: {
          select: { id: true, name: true, avatar: true, walletAddress: true }
        }
      }
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          userId,
          creatorId,
          agentId,
        },
        include: {
          agent: true,
          creator: {
            select: { id: true, name: true, avatar: true, walletAddress: true }
          },
          user: {
            select: { id: true, name: true, avatar: true, walletAddress: true }
          }
        }
      });
    }

    return NextResponse.json({ conversation });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { userId: user.id },
          { creatorId: user.id }
        ]
      },
      include: {
        agent: true,
        creator: {
          select: { id: true, name: true, avatar: true, walletAddress: true }
        },
        user: {
          select: { id: true, name: true, avatar: true, walletAddress: true }
        }
      },
      orderBy: {
        updatedAt: "desc"
      }
    });

    return NextResponse.json({ conversations });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
