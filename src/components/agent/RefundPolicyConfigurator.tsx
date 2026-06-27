"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, ShieldX, ShieldAlert, Zap, Clock, Percent,
  ChevronDown, Info, CheckCircle
} from "lucide-react";

export interface RefundPolicyConfig {
  policyType: "REFUND_ALLOWED" | "NO_REFUNDS" | "APPROVAL_REQUIRED" | "AUTOMATIC";
  windowMinutes: number;
  refundPercentage: number;
  maxRequests: number;
  conditions: string;
  refundMessage: string;
}

interface RefundPolicyConfiguratorProps {
  value: RefundPolicyConfig;
  onChange: (config: RefundPolicyConfig) => void;
}

const POLICY_OPTIONS = [
  {
    type: "APPROVAL_REQUIRED" as const,
    label: "Approval Required",
    desc: "You manually review each refund request before approving or rejecting.",
    icon: ShieldAlert,
    color: "text-amber-600 bg-amber-50 border-amber-200",
    recommended: true,
  },
  {
    type: "REFUND_ALLOWED" as const,
    label: "Refunds Allowed",
    desc: "Buyers can request refunds. You review each case and decide.",
    icon: ShieldCheck,
    color: "text-green-600 bg-green-50 border-green-200",
    recommended: false,
  },
  {
    type: "AUTOMATIC" as const,
    label: "Automatic Refund",
    desc: "All refund requests within the window are automatically approved.",
    icon: Zap,
    color: "text-blue-600 bg-blue-50 border-blue-200",
    recommended: false,
  },
  {
    type: "NO_REFUNDS" as const,
    label: "No Refunds",
    desc: "No refunds are offered. Buyers are informed before purchase.",
    icon: ShieldX,
    color: "text-red-600 bg-red-50 border-red-200",
    recommended: false,
  },
];

const WINDOW_OPTIONS = [
  { label: "30 Minutes", value: 30 },
  { label: "1 Hour", value: 60 },
  { label: "6 Hours", value: 360 },
  { label: "24 Hours", value: 1440 },
  { label: "Custom", value: -1 },
];

const PERCENTAGE_OPTIONS = [
  { label: "100% Full Refund", value: 100 },
  { label: "75% Partial", value: 75 },
  { label: "50% Half", value: 50 },
  { label: "Custom %", value: -1 },
];

export function RefundPolicyConfigurator({ value, onChange }: RefundPolicyConfiguratorProps) {
  const [customWindow, setCustomWindow] = useState(false);
  const [customPercent, setCustomPercent] = useState(false);

  const update = (field: keyof RefundPolicyConfig, val: any) => {
    onChange({ ...value, [field]: val });
  };

  const noRefunds = value.policyType === "NO_REFUNDS";

  return (
    <div className="space-y-5">
      {/* Policy Type Selector */}
      <div>
        <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">
          Refund Policy Type *
        </label>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {POLICY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = value.policyType === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => update("policyType", opt.type)}
                className={`relative p-3.5 rounded-2xl border text-left transition-all ${
                  selected
                    ? `${opt.color} ring-2 ring-offset-1 ring-current shadow-sm`
                    : "bg-white border-gray-200 hover:border-gray-300 text-gray-600"
                }`}
              >
                {opt.recommended && (
                  <span className="absolute top-2 right-2 text-[8px] font-black text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded-full border border-purple-100">
                    Recommended
                  </span>
                )}
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs font-black">{opt.label}</span>
                  {selected && <CheckCircle className="w-3.5 h-3.5 ml-auto" />}
                </div>
                <p className="text-[10px] leading-relaxed opacity-70 font-medium">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conditionally hide below fields if No Refunds */}
      <AnimatePresence>
        {!noRefunds && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 overflow-hidden"
          >
            {/* Refund Window */}
            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">
                <Clock className="w-3 h-3 inline mr-1" />
                Refund Window
              </label>
              <div className="flex flex-wrap gap-2">
                {WINDOW_OPTIONS.map((opt) => {
                  const isCustom = opt.value === -1;
                  const selected = isCustom ? customWindow : (!customWindow && value.windowMinutes === opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (isCustom) {
                          setCustomWindow(true);
                        } else {
                          setCustomWindow(false);
                          update("windowMinutes", opt.value);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black border transition-all ${
                        selected
                          ? "bg-purple-600 text-white border-purple-600"
                          : "bg-white text-gray-600 border-gray-200 hover:border-purple-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {customWindow && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="number"
                    min={1}
                    value={value.windowMinutes}
                    onChange={(e) => update("windowMinutes", parseInt(e.target.value) || 60)}
                    className="input-field w-28 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <span className="text-xs text-gray-500 font-semibold">minutes</span>
                  <span className="text-[10px] text-gray-400">
                    ({(value.windowMinutes / 60).toFixed(1)} hours)
                  </span>
                </div>
              )}
            </div>

            {/* Refund Percentage */}
            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">
                <Percent className="w-3 h-3 inline mr-1" />
                Refund Amount
              </label>
              <div className="flex flex-wrap gap-2">
                {PERCENTAGE_OPTIONS.map((opt) => {
                  const isCustom = opt.value === -1;
                  const selected = isCustom ? customPercent : (!customPercent && value.refundPercentage === opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (isCustom) {
                          setCustomPercent(true);
                        } else {
                          setCustomPercent(false);
                          update("refundPercentage", opt.value);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black border transition-all ${
                        selected
                          ? "bg-purple-600 text-white border-purple-600"
                          : "bg-white text-gray-600 border-gray-200 hover:border-purple-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {customPercent && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={value.refundPercentage}
                    onChange={(e) => update("refundPercentage", Math.min(100, parseInt(e.target.value) || 100))}
                    className="input-field w-24 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <span className="text-xs text-gray-500 font-semibold">%</span>
                </div>
              )}
            </div>

            {/* Max Requests */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                  Max Refund Requests Per Order
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={value.maxRequests}
                  onChange={(e) => update("maxRequests", parseInt(e.target.value) || 1)}
                  className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                />
              </div>
            </div>

            {/* Conditions */}
            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                Refund Conditions (Optional)
              </label>
              <textarea
                rows={2}
                value={value.conditions}
                onChange={(e) => update("conditions", e.target.value)}
                placeholder="e.g. Refunds only if the agent fails to respond..."
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white resize-none"
              />
            </div>

            {/* Refund Message for Buyers */}
            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                Message Shown to Buyers
              </label>
              <textarea
                rows={2}
                value={value.refundMessage}
                onChange={(e) => update("refundMessage", e.target.value)}
                placeholder="e.g. Refunds are available within 6 hours of purchase for quality issues."
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white resize-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Banner */}
      <div className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-start gap-2 ${
        noRefunds
          ? "bg-red-50 border-red-100 text-red-700"
          : value.policyType === "AUTOMATIC"
          ? "bg-blue-50 border-blue-100 text-blue-700"
          : "bg-purple-50 border-purple-100 text-purple-700"
      }`}>
        <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span>
          {noRefunds
            ? "Buyers will be clearly informed that no refunds are available before purchase."
            : `Buyers can request a ${value.refundPercentage}% refund within ${value.windowMinutes >= 60 ? `${value.windowMinutes / 60}h` : `${value.windowMinutes}m`}${value.policyType === "AUTOMATIC" ? " — requests are auto-approved" : " — you review each request"}.`
          }
        </span>
      </div>
    </div>
  );
}
