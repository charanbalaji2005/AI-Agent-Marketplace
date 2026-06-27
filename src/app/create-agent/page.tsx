"use client";

import { useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, Plus, Sparkles, X, AlertCircle, CheckCircle,
  ArrowRight, ArrowLeft, Wallet, Info, Cpu, Coins, ShieldAlert, Store
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import type { AgentCategory } from "@/types";
import { CATEGORY_LABELS } from "@/types";
import { RefundPolicyConfigurator, type RefundPolicyConfig } from "@/components/agent/RefundPolicyConfigurator";

const CATEGORIES: AgentCategory[] = [
  "CODING", "RESEARCH", "MARKETING", "DESIGN",
  "BUSINESS", "STARTUP_VALIDATION", "LEGAL", "WRITING", "DATA_ANALYSIS"
];

const STEPS = [
  { id: 1, label: "Basic Info", icon: Info },
  { id: 2, label: "AI Config", icon: Cpu },
  { id: 3, label: "Pricing", icon: Coins },
  { id: 4, label: "Payout", icon: Wallet },
  { id: 5, label: "Preview", icon: Store },
  { id: 6, label: "Publish", icon: CheckCircle },
];

export default function CreateAgentPage() {
  const { authenticated, login, getAccessToken } = usePrivy();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    description: "",
    longDescription: "",
    category: "CODING" as AgentCategory,
    tags: [] as string[],
    prompt: "",
    personality: "",
    tone: "professional",
    temperature: 0.7,
    maxTokens: 1000,
    price: 0.001,
    token: "ETH",
    sessionDuration: 6,
    walletAddress: "",
    network: "Base",
  });

  const [refundPolicy, setRefundPolicy] = useState<RefundPolicyConfig>({
    policyType: "APPROVAL_REQUIRED",
    windowMinutes: 360,
    refundPercentage: 100,
    maxRequests: 1,
    conditions: "",
    refundMessage: "Refunds are available within 6 hours of purchase if you are unsatisfied with the agent.",
  });

  const [tagInput, setTagInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Connect your wallet to create an agent</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  const update = (field: string, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag) && form.tags.length < 8) {
      update("tags", [...form.tags, tag]);
      setTagInput("");
    }
  };

  const removeTag = (t: string) => update("tags", form.tags.filter((tag) => tag !== t));

  const validateStep = () => {
    setError("");
    if (step === 1) {
      if (!form.name.trim()) return "Agent name is required";
      if (!form.description.trim()) return "Short description is required";
    }
    if (step === 2) {
      if (!form.prompt.trim()) return "System prompt instructions are required";
      if (form.maxTokens <= 0) return "Max tokens must be greater than 0";
    }
    if (step === 3) {
      if (form.price <= 0) return "Price must be greater than 0";
      if (form.sessionDuration <= 0) return "Session duration must be greater than 0";
    }
    if (step === 4) {
      if (!form.walletAddress.trim()) return "Payout wallet address is required";
      
      // Validate address format based on network
      if (form.network === "Solana") {
        const solanaRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
        if (!solanaRegex.test(form.walletAddress.trim())) {
          return "Invalid Solana wallet address. Must be a valid Base58 public key.";
        }
      } else {
        // EVM: Base, Ethereum, Polygon
        const evmRegex = /^0x[a-fA-F0-9]{40}$/;
        if (!evmRegex.test(form.walletAddress.trim())) {
          return `Invalid EVM address for ${form.network}. Must start with 0x and contain 40 hexadecimal characters.`;
        }
      }
    }
    return "";
  };

  const handleNext = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setStep((prev) => Math.min(prev + 1, 6));
  };

  const handlePrev = () => {
    setError("");
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const generateDescription = async () => {
    if (!form.name || !form.prompt) {
      setError("Please enter agent name and system prompt first.");
      return;
    }
    setGenerating(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/ai/generate-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          prompt: form.prompt,
        }),
      });
      const data = await res.json();
      if (data.description) {
        update("description", data.description);
      }
    } catch (err) {
      setError("Failed to generate description");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    setSubmitting(true);
    setError("");

    try {
      const token = await getAccessToken();
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, refundPolicy }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create agent");
      }

      setSuccess(true);
      setTimeout(() => router.push("/creator"), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to create agent");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />
      
      <div className="max-w-2xl mx-auto px-6 pt-24 pb-16">
        
        {/* Step Indicator Header */}
        <div className="flex items-center justify-between mb-8 overflow-x-auto pb-2 gap-4">
          {STEPS.map((s) => (
            <div key={s.id} className="flex items-center gap-2 flex-shrink-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all border ${
                step === s.id
                  ? "bg-purple-650 text-white border-purple-650 shadow-md shadow-purple-100"
                  : step > s.id
                  ? "bg-purple-50 text-purple-700 border-purple-200"
                  : "bg-white text-gray-400 border-gray-200"
              }`}>
                <s.icon className="w-4 h-4" />
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                step === s.id ? "text-gray-900" : "text-gray-400"
              }`}>{s.label}</span>
            </div>
          ))}
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-black text-gray-900 mb-1">Create AI Agent</h1>
          <p className="text-gray-500 text-xs leading-relaxed">
            Follow the wizard steps to list your AI Agent. List pricing, system prompts, and custom payout settings.
          </p>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-700 flex items-start gap-2 text-xs font-semibold mb-6">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <div className="glass-card rounded-3xl p-6 border border-white bg-white shadow-sm mb-6">
          <AnimatePresence mode="wait">
            
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <motion.div key="step-1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Step 1: Basic Details</h3>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Agent Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="e.g., Startup Validator Pro"
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => update("category", e.target.value)}
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Short Description *</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    placeholder="Brief marketplace summary card text..."
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Detailed Long Description</label>
                  <textarea
                    rows={4}
                    value={form.longDescription}
                    onChange={(e) => update("longDescription", e.target.value)}
                    placeholder="Provide full description of features and usage specifications..."
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Tags (Max 8)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                      placeholder="e.g. trading, content-writing"
                      className="input-field flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    />
                    <button type="button" onClick={addTag} className="p-2.5 px-4 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-bold rounded-xl transition-colors">
                      Add
                    </button>
                  </div>
                  {form.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {form.tags.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-xl border border-purple-100">
                          {t}
                          <button type="button" onClick={() => removeTag(t)} className="hover:text-purple-900">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Step 2: AI Config */}
            {step === 2 && (
              <motion.div key="step-2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Step 2: AI System Configurations</h3>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">System Instructions / Prompts *</label>
                    <button type="button" onClick={generateDescription} disabled={generating} className="text-[10px] font-bold text-purple-650 hover:text-purple-800 flex items-center gap-0.5 disabled:opacity-50">
                      {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} Autocomplete Description
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={form.prompt}
                    onChange={(e) => update("prompt", e.target.value)}
                    placeholder="Provide system prompts outlining agent behavior constraints..."
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Personality Trait Summary</label>
                  <input
                    type="text"
                    value={form.personality}
                    onChange={(e) => update("personality", e.target.value)}
                    placeholder="e.g. Sarcastic tech advisor, formal business consultant..."
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Model Temperature ({form.temperature})</label>
                    <input
                      type="range"
                      min="0.1"
                      max="1.5"
                      step="0.1"
                      value={form.temperature}
                      onChange={(e) => update("temperature", parseFloat(e.target.value))}
                      className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-650 mt-3"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Max Token Output Limit</label>
                    <input
                      type="number"
                      value={form.maxTokens}
                      onChange={(e) => update("maxTokens", parseInt(e.target.value))}
                      className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Pricing + Refund Policy */}
            {step === 3 && (
              <motion.div key="step-3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Step 3: Pricing &amp; Refund Policy</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Session Price *</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={form.price}
                      onChange={(e) => update("price", parseFloat(e.target.value))}
                      className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Session Duration (Hours) *</label>
                    <input
                      type="number"
                      value={form.sessionDuration}
                      onChange={(e) => update("sessionDuration", parseInt(e.target.value))}
                      className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    />
                  </div>
                </div>

                {/* Full Refund Policy Configurator */}
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-purple-600" />
                    Refund Policy Configuration
                  </h4>
                  <RefundPolicyConfigurator value={refundPolicy} onChange={setRefundPolicy} />
                </div>
              </motion.div>
            )}

            {/* Step 4: Wallet */}
            {step === 4 && (
              <motion.div key="step-4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Step 4: Payout Target Wallet</h3>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Blockchain Payout Network</label>
                  <select
                    value={form.network}
                    onChange={(e) => update("network", e.target.value)}
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  >
                    <option value="Base">Base L2</option>
                    <option value="Ethereum">Ethereum Mainnet</option>
                    <option value="Polygon">Polygon Matic PoS</option>
                    <option value="Solana">Solana Network</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Preferred Payment Token</label>
                  <select
                    value={form.token}
                    onChange={(e) => update("token", e.target.value)}
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                  >
                    <option value="ETH">ETH (Native)</option>
                    <option value="USDC">USDC (Stablecoin)</option>
                    <option value="USDT">USDT (Tether)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Payout Wallet Address *</label>
                  <input
                    type="text"
                    value={form.walletAddress}
                    onChange={(e) => update("walletAddress", e.target.value)}
                    placeholder="Enter public key address where payout is released..."
                    className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono"
                  />
                  <div className="flex items-center gap-1.5 text-[9px] text-gray-450 mt-2 font-semibold">
                    <Info className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                    <span>For EVM chains (Base/Eth/Poly), use 0x... address. For Solana, use base58 address.</span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 5: Live Marketplace Card Preview */}
            {step === 5 && (
              <motion.div key="step-5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Step 5: Card Listing Preview</h3>
                <div className="flex justify-center py-4">
                  <div className="glass-card rounded-3xl p-5 border border-gray-200 bg-white shadow-sm w-full max-w-sm flex flex-col justify-between h-[190px]">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[9px] font-black uppercase text-purple-650 bg-purple-50 px-2 py-0.5 rounded-full">
                          {form.category}
                        </span>
                        <span className="text-[10px] font-bold text-green-600 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                          {form.sessionDuration}h Session
                        </span>
                      </div>
                      <h3 className="font-black text-gray-900 text-base mb-1 truncate">{form.name || "Untitled Agent"}</h3>
                      <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{form.description || "No description provided."}</p>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <span className="text-xs font-bold text-purple-600">{form.price.toFixed(4)} {form.token}</span>
                      <span className="btn-primary py-1.5 px-4 text-[10px] font-bold opacity-80 cursor-not-allowed">
                        Buy Session
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 6: Publish Confirmation */}
            {step === 6 && (
              <motion.div key="step-6" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4 text-center py-6">
                <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3 text-left">Step 6: Publish</h3>
                
                {success ? (
                  <div className="space-y-3">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-2 animate-bounce" />
                    <h2 className="text-2xl font-black text-gray-950">AI Agent Published!</h2>
                    <p className="text-xs text-gray-400">Your agent is active in the marketplace. Redirecting to creator dashboard...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Sparkles className="w-16 h-16 text-purple-600 mx-auto animate-pulse" />
                    <h2 className="text-xl font-black text-gray-950">Ready to Launch!</h2>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                      Publishing will list your agent in the marketplace. Payouts from buyers will automatically route to your configured payout wallet address.
                    </p>
                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={submitting}
                      className="btn-primary py-3 px-8 text-xs font-bold flex items-center justify-center gap-1.5 mx-auto shadow-md shadow-purple-100"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Publish Agent
                    </button>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Wizard Controls */}
        {!success && (
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrev}
              disabled={step === 1}
              className={`p-2.5 px-5 border border-gray-200 bg-white hover:bg-gray-50 rounded-2xl text-xs font-bold flex items-center gap-1 transition-colors ${
                step === 1 ? "opacity-30 cursor-not-allowed" : ""
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            
            {step < 6 && (
              <button
                onClick={handleNext}
                className="btn-primary py-2.5 px-6 rounded-2xl text-xs font-bold flex items-center gap-1 shadow-md shadow-purple-100"
              >
                Next Step <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
