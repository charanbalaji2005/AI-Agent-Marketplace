"use client";

import { useState, useEffect, use } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, Plus, Sparkles, X, AlertCircle, CheckCircle,
  ArrowLeft, Trash2, ShieldAlert, Settings, Save, Globe
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import Loading from "@/app/loading";
import type { AgentCategory } from "@/types";
import { CATEGORY_LABELS } from "@/types";

const CATEGORIES: AgentCategory[] = [
  "CODING", "RESEARCH", "MARKETING", "DESIGN",
  "BUSINESS", "STARTUP_VALIDATION", "LEGAL", "WRITING", "DATA_ANALYSIS"
];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AgentSettingsPage({ params }: PageProps) {
  const { id } = use(params);
  const { authenticated, login, getAccessToken, user } = usePrivy();
  const router = useRouter();

  const [loadingAgent, setLoadingAgent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [tagInput, setTagInput] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    longDescription: "",
    category: "CODING" as AgentCategory,
    prompt: "",
    price: 0.001,
    tags: [] as string[],
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
    ownerId: "",
  });

  useEffect(() => {
    if (authenticated) {
      fetchAgentDetails();
    } else {
      setLoadingAgent(false);
    }
  }, [authenticated, id]);

  const fetchAgentDetails = async () => {
    try {
      const res = await fetch(`/api/agents/${id}`);
      if (!res.ok) {
        throw new Error("Failed to load agent");
      }
      const data = await res.json();
      if (data.agent) {
        setForm({
          name: data.agent.name || "",
          description: data.agent.description || "",
          longDescription: data.agent.longDescription || "",
          category: (data.agent.category as AgentCategory) || "CODING",
          prompt: data.agent.prompt || "",
          price: data.agent.price || 0.001,
          tags: data.agent.tags || [],
          status: data.agent.status || "ACTIVE",
          ownerId: data.agent.ownerId || "",
        });
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch agent details");
    } finally {
      setLoadingAgent(false);
    }
  };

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

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError("Agent name is required"); return; }
    if (!form.description.trim()) { setError("Description is required"); return; }
    if (!form.prompt.trim()) { setError("System prompt is required"); return; }
    if (form.price <= 0) { setError("Price must be greater than 0"); return; }

    setSubmitting(true);
    setError("");

    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/agents/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update agent");
      }

      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to update agent");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirm("Are you sure you want to deactivate this agent? It will be hidden from the active marketplace.")) return;
    setDeactivating(true);
    setError("");

    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/agents/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to deactivate agent");
      }

      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to deactivate agent");
    } finally {
      setDeactivating(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Connect your wallet to manage agent settings</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loadingAgent) {
    return <Loading />;
  }

  // Enforce ownership
  const isOwner = user?.id && form.ownerId && user.id === form.ownerId;
  if (!isOwner && form.ownerId !== "") {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 max-w-md mx-auto px-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-2 animate-bounce" />
          <h2 className="text-2xl font-black text-gray-900">Access Denied</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            You do not own this agent. Only the verified creator of this agent can view or modify its parameters.
          </p>
          <button onClick={() => router.push("/dashboard")} className="btn-primary py-2.5 px-6 font-bold flex items-center gap-1.5 mt-2">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Agent Updated!</h2>
            <p className="text-gray-500">Redirecting to your dashboard...</p>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />

      <div className="max-w-2xl mx-auto px-6 pt-24 pb-16">
        {/* Navigation header */}
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => router.push("/dashboard")} className="text-sm font-bold text-gray-500 hover:text-purple-600 flex items-center gap-1 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <span className="text-[10px] font-black text-purple-650 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
            Agent Configurator
          </span>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-black text-gray-900 mb-2 flex items-center gap-2">
            <Settings className="w-7 h-7 text-purple-600 animate-spin-slow" />
            Agent Settings
          </h1>
          <p className="text-gray-500 text-sm">Configure descriptions, pricing parameters, prompts, and active marketplace status.</p>
        </div>

        <div className="space-y-6">
          {/* Error Alert */}
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-700 flex items-start gap-2 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Basic info */}
          <div className="glass-card rounded-3xl p-6 space-y-5 border border-white shadow-sm">
            <h2 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Basic Information</h2>

            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Agent Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Price (ETH) *</label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.price}
                  onChange={(e) => update("price", e.target.value)}
                  className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
                />
              </div>
            </div>
          </div>

          {/* System Prompt & Bio */}
          <div className="glass-card rounded-3xl p-6 space-y-5 border border-white shadow-sm">
            <h2 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>System & Instructions</span>
              <span className="text-[9px] font-bold text-gray-400">LLM Prompt Engine</span>
            </h2>

            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">System Prompt / Instructions *</label>
              <textarea
                rows={5}
                value={form.prompt}
                onChange={(e) => update("prompt", e.target.value)}
                placeholder="Define the behavior, identity, constraints, and instructions of the AI agent..."
                className="input-field w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none bg-white font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Short Description (Marketplace Listing) *</label>
                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={generating}
                  className="text-[10px] font-bold text-purple-650 hover:text-purple-800 flex items-center gap-0.5 disabled:opacity-50"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3" /> Auto-Generate via Groq
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Brief summary of what this agent does (displayed in cards)..."
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Long Description (Detailed Overview)</label>
              <textarea
                rows={4}
                value={form.longDescription}
                onChange={(e) => update("longDescription", e.target.value)}
                placeholder="Provide a detailed overview of capabilities, use cases, inputs, and outputs (Markdown supported)..."
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none bg-white"
              />
            </div>
          </div>

          {/* Tags & Status */}
          <div className="glass-card rounded-3xl p-6 space-y-5 border border-white shadow-sm">
            <h2 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Metadata & Visibility</h2>

            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Tags (Max 8)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  placeholder="e.g. translation, data-scraping"
                  className="input-field flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="p-2.5 px-4 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-bold rounded-xl transition-colors"
                >
                  Add
                </button>
              </div>

              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {form.tags.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-xl border border-purple-100">
                      {t}
                      <button type="button" onClick={() => removeTag(t)} className="hover:text-purple-900">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Marketplace Status</label>
              <select
                value={form.status}
                onChange={(e) => update("status", e.target.value)}
                className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm bg-white"
              >
                <option value="ACTIVE">Active (Visible in Marketplace)</option>
                <option value="INACTIVE">Inactive (Hidden from Marketplace)</option>
              </select>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary flex-1 py-3 px-6 text-sm font-bold flex items-center justify-center gap-1.5 shadow-md shadow-purple-100"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={deactivating}
              className="bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-2xl py-3 px-6 text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {deactivating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Deactivate Agent
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
