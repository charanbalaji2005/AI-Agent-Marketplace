"use client";

import Link from "next/link";
import { Star, Zap, CheckCircle, TrendingUp } from "lucide-react";
import type { Agent } from "@/types";
import { CATEGORY_EMOJIS, CATEGORY_LABELS } from "@/types";

interface AgentCardProps {
  agent: Agent;
}

export function AgentCard({ agent }: AgentCardProps) {
  const reputationColor =
    agent.reputationScore >= 80 ? "text-green-600" :
    agent.reputationScore >= 60 ? "text-yellow-600" : "text-gray-500";

  return (
    <Link href={`/agent/${agent.id}`} className="block">
      <div className="agent-card group">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center text-2xl">
              {CATEGORY_EMOJIS[agent.category] || "🤖"}
            </div>
            <div>
              <div className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full inline-block mb-1">
                {CATEGORY_LABELS[agent.category]}
              </div>
              <h3 className="font-bold text-gray-900 group-hover:text-purple-700 transition-colors text-sm leading-tight">
                {agent.name}
              </h3>
            </div>
          </div>
          {agent.reputationScore > 0 && (
            <div className={`flex items-center gap-1 text-xs font-medium ${reputationColor}`}>
              <TrendingUp className="w-3 h-3" />
              {agent.reputationScore.toFixed(0)}
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-gray-500 text-sm leading-relaxed line-clamp-2 mb-4">
          {agent.description}
        </p>

        {/* Tags */}
        {agent.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {agent.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div className="flex items-center gap-3">
            {agent.avgRating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                <span className="text-sm font-medium text-gray-700">
                  {agent.avgRating.toFixed(1)}
                </span>
                <span className="text-xs text-gray-400">({agent.totalOrders})</span>
              </div>
            )}
            {agent.totalOrders > 0 && (
              <div className="flex items-center gap-1 text-xs text-green-600">
                <CheckCircle className="w-3 h-3" />
                {agent.totalOrders} done
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-purple-500" />
            <span className="font-bold text-gray-900 text-sm">{agent.price} ETH</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
