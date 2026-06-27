import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { AgentClientPage } from "@/components/agent/AgentClientPage";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentDetailPage({ params }: PageProps) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      owner: {
        select: { id: true, name: true, walletAddress: true, avatar: true, bio: true },
      },
    },
  });

  if (!agent) {
    notFound();
  }

  const reviews = await prisma.review.findMany({
    where: { agentId: id },
    include: {
      reviewer: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return (
    <AgentClientPage initialAgent={agent as any} initialReviews={reviews as any} id={id} />
  );
}
