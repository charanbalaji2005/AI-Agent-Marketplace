"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ShieldX, ShieldAlert, Zap, Clock, Percent } from "lucide-react";

interface RefundPolicy {
  policyType: string;
  windowMinutes: number;
  refundPercentage: number;
  conditions?: string | null;
  refundMessage?: string | null;
}

interface RefundPolicyBadgeProps {
  agentId: string;
  className?: string;
}

const POLICY_META: Record<string, { label: string; icon: any; style: string; short: string }> = {
  REFUND_ALLOWED: {
    label: "Refunds Allowed",
    short: "Refundable",
    icon: ShieldCheck,
    style: "text-green-700 bg-green-50 border-green-200",
  },
  APPROVAL_REQUIRED: {
    label: "Approval Required",
    short: "Creator Approval",
    icon: ShieldAlert,
    style: "text-amber-700 bg-amber-50 border-amber-200",
  },
  AUTOMATIC: {
    label: "Auto Refund",
    short: "Auto Refund",
    icon: Zap,
    style: "text-blue-700 bg-blue-50 border-blue-200",
  },
  NO_REFUNDS: {
    label: "No Refunds",
    short: "No Refunds",
    icon: ShieldX,
    style: "text-red-700 bg-red-50 border-red-200",
  },
};

function formatWindow(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${minutes / 60}h`;
  return `${minutes / 1440}d`;
}

export function RefundPolicyBadge({ agentId, className = "" }: RefundPolicyBadgeProps) {
  const [policy, setPolicy] = useState<RefundPolicy | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/agents/${agentId}/refund-policy`)
      .then((r) => r.json())
      .then((d) => setPolicy(d.refundPolicy))
      .catch(() => {});
  }, [agentId]);

  if (!policy) return null;

  const meta = POLICY_META[policy.policyType] || POLICY_META["APPROVAL_REQUIRED"];
  const Icon = meta.icon;
  const noRefunds = policy.policyType === "NO_REFUNDS";

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10px] font-black transition-all hover:opacity-80 ${meta.style}`}
      >
        <Icon className="w-3.5 h-3.5" />
        {meta.short}
        {!noRefunds && (
          <>
            <span className="opacity-50">·</span>
            <Clock className="w-3 h-3 opacity-70" />
            {formatWindow(policy.windowMinutes)}
            <span className="opacity-50">·</span>
            <Percent className="w-3 h-3 opacity-70" />
            {policy.refundPercentage}%
          </>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-20 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${meta.style}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black text-gray-900">{meta.label}</p>
              {!noRefunds && (
                <p className="text-[9px] text-gray-500 font-semibold">
                  {policy.refundPercentage}% refund within {formatWindow(policy.windowMinutes)}
                </p>
              )}
            </div>
          </div>

          {policy.refundMessage && (
            <p className="text-[10px] text-gray-600 leading-relaxed bg-gray-50 rounded-xl p-2.5 border border-gray-100">
              {policy.refundMessage}
            </p>
          )}

          {policy.conditions && (
            <div className="text-[9px] text-gray-500">
              <span className="font-bold text-gray-700">Conditions: </span>
              {policy.conditions}
            </div>
          )}

          <div className={`text-[9px] font-bold p-2 rounded-lg ${meta.style}`}>
            {noRefunds
              ? "All sales are final. No refunds are available for this agent."
              : policy.policyType === "AUTOMATIC"
              ? "Refund requests within the window are automatically approved."
              : "The creator will review your refund request before a decision is made."}
          </div>
        </div>
      )}
    </div>
  );
}
