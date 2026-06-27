"use client";

import { useState, useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Key, Play, Copy, RefreshCw, Trash2, Calendar, Layout, Code,
  Terminal, Activity, ArrowRight, ShieldAlert, Sparkles, Check,
  ExternalLink, ChevronRight, Settings, Info, InfoIcon, Clock
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import Loading from "@/app/loading";

interface Agent {
  id: string;
  name: string;
  category: string;
  imageUrl?: string;
}

interface Order {
  id: string;
  agentId: string;
  price: number;
  agent: Agent;
  createdAt: string;
}

interface ApiKey {
  id: string;
  userId: string;
  agentId: string;
  status: string;
  createdAt: string;
  expiresAt: string;
  lastUsed?: string;
  usageCount: number;
  rateLimit: number;
  agent: Agent;
}

interface UsageStats {
  apiKeyId: string;
  totalRequests: number;
  tokensUsed: number;
  averageResponseTimeMs: number;
  errors: number;
  rateLimit: number;
  remainingTimeSeconds: number;
  expiresAt: string;
  status: string;
}

export default function PlaygroundPage() {
  const { authenticated, login, getAccessToken } = usePrivy();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeKey, setActiveKey] = useState<ApiKey | null>(null);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);

  // Key operations states
  const [newKeyGenerated, setNewKeyGenerated] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Sandbox Tester states
  const [sandboxMessage, setSandboxMessage] = useState("");
  const [sandboxHistory, setSandboxHistory] = useState<Array<{ role: string; content: string }>>([]);
  const [sandboxResponse, setSandboxResponse] = useState("");
  const [sandboxTokens, setSandboxTokens] = useState<number | null>(null);
  const [sandboxLatency, setSandboxLatency] = useState<number | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);

  // Widget Embed Settings states
  const [embedTheme, setEmbedTheme] = useState("light");
  const [embedColor, setEmbedColor] = useState("#7C3AED");
  const [embedWelcome, setEmbedWelcome] = useState("Hello! How can I help you today?");
  const [embedQuestions, setEmbedQuestions] = useState("Tell me about your capabilities\nHow can you help me?");
  const [embedPosition, setEmbedPosition] = useState("right");
  const [embedSize, setEmbedSize] = useState("medium");
  const [embedRadius, setEmbedRadius] = useState("12");

  // Tab State: "dashboard" | "sandbox" | "embed"
  const [activeTab, setActiveTab] = useState<"dashboard" | "sandbox" | "embed">("dashboard");

  useEffect(() => {
    if (authenticated) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [authenticated]);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();

      // Load keys
      const keysRes = await fetch("/api/keys", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const keysData = await keysRes.json();
      setApiKeys(keysData.keys || []);

      // Load user purchased orders
      const ordersRes = await fetch("/api/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ordersData = await ordersRes.json();
      
      // Filter unique agent purchases
      const activePurchases = (ordersData.orders || []).filter(
        (o: any) => o.status === "COMPLETED"
      );
      setOrders(activePurchases);

      if (activePurchases.length > 0) {
        setSelectedOrder(activePurchases[0]);
        findAndLoadKey(activePurchases[0].agentId, keysData.keys || []);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load keys or purchases");
    } finally {
      setLoading(false);
    }
  };

  const findAndLoadKey = async (agentId: string, keysList: ApiKey[]) => {
    const key = keysList.find((k) => k.agentId === agentId && k.status === "ACTIVE");
    if (key) {
      setActiveKey(key);
      await fetchUsageStats(key.id);
    } else {
      setActiveKey(null);
      setUsageStats(null);
      setNewKeyGenerated(null);
    }
  };

  const handleOrderChange = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      setSelectedOrder(order);
      findAndLoadKey(order.agentId, apiKeys);
      setSandboxHistory([]);
      setSandboxResponse("");
      setSandboxTokens(null);
      setSandboxLatency(null);
    }
  };

  const fetchUsageStats = async (keyId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/v1/usage", {
        headers: {
          Authorization: `Bearer dummy`, // Middleware validates key, but for our backend proxy dashboard we'll query it
          "x-api-key-id": keyId, // Custom header for playground bypass
        },
      });
      // Note: Because our normal Bearer expects the raw key which we don't have, 
      // let's define a safe playground proxy bypass endpoint `/api/keys/stats?keyId=xxx` to query stats safely!
      const statsRes = await fetch(`/api/keys/stats?keyId=${keyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const stats = await statsRes.json();
      if (stats.success) {
        setUsageStats(stats.stats);
      }
    } catch (err) {
      console.error("Failed to load playground stats", err);
    }
  };

  const handleGenerateKey = async () => {
    if (!selectedOrder) return;
    setGenerating(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/keys/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          agentId: selectedOrder.agentId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate key");

      setNewKeyGenerated(data.apiKey);
      
      // Reload keys
      const reloadRes = await fetch("/api/keys", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const reloadData = await reloadRes.json();
      setApiKeys(reloadData.keys || []);
      findAndLoadKey(selectedOrder.agentId, reloadData.keys || []);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to generate key");
    } finally {
      setGenerating(false);
    }
  };

  const handleRevokeKey = async () => {
    if (!activeKey) return;
    if (!confirm("Are you sure you want to revoke this API key? External connections using this key will fail immediately.")) return;
    setRevoking(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/keys/revoke", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ keyId: activeKey.id }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to revoke key");
      }

      // Reload
      const reloadRes = await fetch("/api/keys", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const reloadData = await reloadRes.json();
      setApiKeys(reloadData.keys || []);
      findAndLoadKey(selectedOrder!.agentId, reloadData.keys || []);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to revoke key");
    } finally {
      setRevoking(false);
    }
  };

  const handleRegenerateKey = async () => {
    if (!activeKey) return;
    if (!confirm("Regenerating will permanently deactivate the current key. Continue?")) return;
    setRegenerating(true);
    setErrorMsg("");
    setNewKeyGenerated(null);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/keys/regenerate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ keyId: activeKey.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to regenerate key");

      setNewKeyGenerated(data.apiKey);

      // Reload
      const reloadRes = await fetch("/api/keys", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const reloadData = await reloadRes.json();
      setApiKeys(reloadData.keys || []);
      findAndLoadKey(selectedOrder!.agentId, reloadData.keys || []);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to regenerate key");
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  // Sandbox completion submit handler
  const handleSandboxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxMessage.trim() || sendingRequest || !newKeyGenerated && !activeKey) return;

    const keyToUse = newKeyGenerated || "";
    if (!keyToUse) {
      setErrorMsg("Please generate and copy a key, or regenerate to get a raw string to test in the playground.");
      return;
    }

    setSendingRequest(true);
    setErrorMsg("");

    const userMessage = { role: "user", content: sandboxMessage };
    setSandboxHistory((prev) => [...prev, userMessage]);
    setSandboxMessage("");

    try {
      const res = await fetch("/api/v1/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${keyToUse}`,
        },
        body: JSON.stringify({
          message: userMessage.content,
          history: sandboxHistory,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "API returned an error");

      setSandboxResponse(data.response);
      setSandboxTokens(data.tokensUsed);
      setSandboxLatency(data.responseTime);
      setSandboxHistory((prev) => [...prev, { role: "assistant", content: data.response }]);

      if (activeKey) {
        fetchUsageStats(activeKey.id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "API sandbox query failed");
    } finally {
      setSendingRequest(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[80vh] gap-4">
          <ShieldAlert className="w-16 h-16 text-purple-650 animate-bounce" />
          <h2 className="text-xl font-bold text-gray-800">Developer API Playground</h2>
          <p className="text-sm text-gray-500 max-w-sm text-center">
            Connect your wallet to generate secure developer tokens, test REST endpoints, and customize chat widgets.
          </p>
          <button onClick={login} className="btn-primary px-8 py-3">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loading) return <Loading />;

  // Widget customizer strings
  const embedCodeScript = `<script src="${window.location.origin}/embed.js"></script>\n<div\n  data-agent="${selectedOrder?.agentId || "agent_id"}"\n  data-api-key="${newKeyGenerated || "YOUR_API_KEY"}"\n  data-theme="${embedTheme}"\n  data-color="${embedColor}"\n  data-welcome="${embedWelcome}"\n  data-questions="${embedQuestions.split("\n").join(",")}"\n  data-position="${embedPosition}"\n  data-size="${embedSize}"\n  data-radius="${embedRadius}">\n</div>`;

  const embedCodeIframe = `<iframe\n  src="${window.location.origin}/embed/${selectedOrder?.agentId || "agent_id"}?apiKey=${newKeyGenerated || "YOUR_API_KEY"}&theme=${embedTheme}&color=${encodeURIComponent(embedColor)}&welcome=${encodeURIComponent(embedWelcome)}&position=${embedPosition}&size=${embedSize}&radius=${embedRadius}"\n  width="100%"\n  height="600px"\n  style="border:none; border-radius:${embedRadius}px;">\n</iframe>`;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Key className="w-6 h-6 text-purple-650" /> Developer Playground
            </h1>
            <p className="text-xs text-gray-400 font-medium">
              Integrate purchased AI Agents into websites, servers, and automated pipelines.
            </p>
          </div>

          {orders.length > 0 && (
            <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-gray-150 shadow-sm">
              <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider pl-2">
                Active Purchase
              </span>
              <select
                value={selectedOrder?.id}
                onChange={(e) => handleOrderChange(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-700 focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.agent.name} (Hired {new Date(o.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center max-w-xl mx-auto space-y-4">
            <ShieldAlert className="w-16 h-16 text-yellow-500 mx-auto" />
            <h3 className="text-lg font-black text-gray-800">No Active Hires</h3>
            <p className="text-xs text-gray-400 leading-relaxed font-semibold">
              To test API endpoints and configure embeddable widgets, you must purchase a chat session for any AI Agent on the marketplace first.
            </p>
            <button onClick={() => router.push("/marketplace")} className="btn-primary font-bold text-xs py-2.5 px-6 inline-flex items-center gap-1.5">
              Browse Marketplace <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar navigation */}
            <div className="lg:col-span-1 space-y-2">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${
                  activeTab === "dashboard"
                    ? "bg-white border-purple-200 text-purple-700 shadow-sm"
                    : "bg-transparent border-transparent text-gray-500 hover:bg-gray-100"
                }`}
              >
                <Activity className="w-4 h-4" /> API Credentials & Usage
              </button>
              <button
                onClick={() => setActiveTab("sandbox")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${
                  activeTab === "sandbox"
                    ? "bg-white border-purple-200 text-purple-700 shadow-sm"
                    : "bg-transparent border-transparent text-gray-500 hover:bg-gray-100"
                }`}
              >
                <Terminal className="w-4 h-4" /> Sandbox API Console
              </button>
              <button
                onClick={() => setActiveTab("embed")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${
                  activeTab === "embed"
                    ? "bg-white border-purple-200 text-purple-700 shadow-sm"
                    : "bg-transparent border-transparent text-gray-500 hover:bg-gray-100"
                }`}
              >
                <Code className="w-4 h-4" /> Chat Widget Embed
              </button>

              {/* Status display */}
              {activeKey && usageStats && (
                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-2.5">
                  <div className="flex items-center justify-between text-[9px] font-black uppercase text-purple-400">
                    <span>Session Status</span>
                    <span className="text-green-600 font-bold bg-green-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                      ● Active
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-500 block">Remaining Time</span>
                    <span className="font-mono text-xs font-black text-gray-900">
                      {Math.floor(usageStats.remainingTimeSeconds / 3600)}h{" "}
                      {Math.floor((usageStats.remainingTimeSeconds % 3600) / 60)}m left
                    </span>
                  </div>
                  <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-650 rounded-full"
                      style={{ width: `${(usageStats.remainingTimeSeconds / 21600) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Main Section */}
            <div className="lg:col-span-3">
              {errorMsg && (
                <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-2xl flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <AnimatePresence mode="wait">
                {activeTab === "dashboard" && (
                  <motion.div
                    key="dashboard"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    {/* Keys Manager */}
                    <div className="glass-card rounded-3xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-black text-gray-950">API Authentication</h2>
                        {activeKey && (
                          <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Key ID: {activeKey.id.slice(0, 8)}...
                          </span>
                        )}
                      </div>

                      {!activeKey ? (
                        <div className="text-center py-6 space-y-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                          <Key className="w-10 h-10 text-gray-300 mx-auto" />
                          <div className="space-y-1">
                            <h4 className="text-xs font-bold text-gray-800">No API Key Generated</h4>
                            <p className="text-[10px] text-gray-400 max-w-sm mx-auto">
                              Unlock API integrations for **{selectedOrder?.agent.name}** by generating an active developer credentials token.
                            </p>
                          </div>
                          <button
                            onClick={handleGenerateKey}
                            disabled={generating}
                            className="btn-primary font-bold text-xs py-2 px-6 flex items-center gap-1.5 mx-auto"
                          >
                            {generating ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            Generate API Key
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {newKeyGenerated ? (
                            <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-3">
                              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-purple-700">
                                <Sparkles className="w-4 h-4" /> Copy API Token
                              </div>
                              <p className="text-[9px] text-gray-500 font-semibold leading-normal">
                                Ensure you copy the key below now. For security purposes, it will not be displayed again once you navigate away.
                              </p>

                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={newKeyGenerated}
                                  readOnly
                                  className="flex-1 bg-white border border-purple-200 rounded-xl px-3 py-2 font-mono text-[10px] text-gray-700 select-all"
                                />
                                <button
                                  onClick={() => handleCopy(newKeyGenerated)}
                                  className="px-4 py-2 bg-purple-650 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                                >
                                  {copyFeedback ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  {copyFeedback ? "Copied" : "Copy Token"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 bg-gray-50 border border-gray-150 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="text-[10px] font-bold text-gray-500">Active API Token</div>
                                <div className="font-mono text-xs text-gray-400">
                                  ab_live_••••••••••••••••••••••••••••
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={handleRegenerateKey}
                                  disabled={regenerating}
                                  className="px-3.5 py-2 border border-gray-200 hover:bg-gray-100 text-xs font-bold text-gray-600 rounded-xl flex items-center gap-1.5"
                                >
                                  <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? "animate-spin" : ""}`} />
                                  Regenerate
                                </button>
                                <button
                                  onClick={handleRevokeKey}
                                  disabled={revoking}
                                  className="px-3.5 py-2 border border-red-100 text-red-600 hover:bg-red-50 text-xs font-bold rounded-xl flex items-center gap-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Revoke Key
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Stats Metrics Cards */}
                          {usageStats && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                              <div className="p-4 bg-white border border-gray-150 rounded-2xl shadow-sm text-center">
                                <span className="text-[9px] font-bold text-gray-450 uppercase block mb-1">
                                  Total Calls
                                </span>
                                <span className="text-xl font-black text-gray-900">
                                  {usageStats.totalRequests}
                                </span>
                              </div>
                              <div className="p-4 bg-white border border-gray-150 rounded-2xl shadow-sm text-center">
                                <span className="text-[9px] font-bold text-gray-450 uppercase block mb-1">
                                  Tokens Consumed
                                </span>
                                <span className="text-xl font-black text-gray-900">
                                  {usageStats.tokensUsed}
                                </span>
                              </div>
                              <div className="p-4 bg-white border border-gray-150 rounded-2xl shadow-sm text-center">
                                <span className="text-[9px] font-bold text-gray-450 uppercase block mb-1">
                                  Avg Latency
                                </span>
                                <span className="text-xl font-black text-gray-900">
                                  {usageStats.averageResponseTimeMs}ms
                                </span>
                              </div>
                              <div className="p-4 bg-white border border-gray-150 rounded-2xl shadow-sm text-center">
                                <span className="text-[9px] font-bold text-gray-450 uppercase block mb-1">
                                  Request Errors
                                </span>
                                <span className="text-xl font-black text-red-600">
                                  {usageStats.errors}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* API Quickstart Docs */}
                    <div className="glass-card rounded-3xl p-6 space-y-4 text-left">
                      <h2 className="text-sm font-black text-gray-950">Integration Quickstart</h2>
                      <div className="space-y-3 font-semibold text-xs text-gray-600">
                        <p>Authenticate your HTTP client requests by adding the Bearer token authorization header:</p>
                        <pre className="bg-gray-900 text-purple-300 font-mono text-[10px] p-4 rounded-xl overflow-x-auto select-all leading-relaxed border border-gray-800">
{`# Base API Endpoint URL
POST ${window.location.origin}/api/v1/chat

# Headers:
Authorization: Bearer ${newKeyGenerated || "YOUR_API_KEY"}
Content-Type: application/json

# JSON Body Payload:
{
  "message": "Write a marketing email for a tech launch.",
  "history": []
}`}
                        </pre>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "sandbox" && (
                  <motion.div
                    key="sandbox"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="grid lg:grid-cols-3 gap-6"
                  >
                    {/* Console Thread View */}
                    <div className="lg:col-span-2 glass-card rounded-3xl p-6 flex flex-col min-h-[450px] relative">
                      <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                        <h3 className="text-xs font-black text-gray-950 uppercase tracking-wide flex items-center gap-1.5">
                          <Terminal className="w-4 h-4 text-purple-650" /> Interactive Execution Console
                        </h3>
                        <button
                          onClick={() => setSandboxHistory([])}
                          className="text-[9px] text-gray-400 hover:text-purple-600 font-bold"
                        >
                          Clear History
                        </button>
                      </div>

                      {/* Conversation History Stream */}
                      <div className="flex-1 overflow-y-auto space-y-3 max-h-[300px] mb-4 pr-1">
                        {sandboxHistory.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center text-gray-300 py-20">
                            <Terminal className="w-10 h-10 mb-2" />
                            <span className="text-[10px] font-bold">API query sandbox is empty.</span>
                          </div>
                        ) : (
                          sandboxHistory.map((msg, i) => (
                            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                              <div className={`max-w-[85%] px-3 py-2 rounded-xl text-[10px] leading-relaxed shadow-sm ${
                                msg.role === "user"
                                  ? "bg-purple-600 text-white rounded-tr-none"
                                  : "bg-gray-100 text-gray-800 rounded-tl-none font-semibold"
                              }`}>
                                {msg.content}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Request Form */}
                      <form onSubmit={handleSandboxSubmit} className="flex gap-2">
                        <input
                          type="text"
                          value={sandboxMessage}
                          onChange={(e) => setSandboxMessage(e.target.value)}
                          placeholder="Type playground prompt message..."
                          disabled={sendingRequest || (!newKeyGenerated && !activeKey)}
                          className="flex-1 bg-white border border-gray-150 rounded-2xl px-4 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={sendingRequest || (!newKeyGenerated && !activeKey) || !sandboxMessage.trim()}
                          className="btn-primary rounded-2xl px-5 font-bold flex items-center justify-center"
                        >
                          {sendingRequest ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                        </button>
                      </form>
                    </div>

                    {/* Metadata Specs panel */}
                    <div className="lg:col-span-1 glass-card rounded-3xl p-6 space-y-4 text-left">
                      <h3 className="text-xs font-black text-gray-950 uppercase tracking-wide">
                        Request Metadata
                      </h3>

                      <div className="space-y-4">
                        <div className="p-3 bg-gray-50 border border-gray-150 rounded-2xl space-y-1">
                          <span className="text-[8px] font-bold text-gray-400 block uppercase">
                            HTTP Status
                          </span>
                          <span className={`font-mono text-xs font-bold ${sandboxResponse ? "text-green-600" : "text-gray-400"}`}>
                            {sandboxResponse ? "200 OK" : "Waiting for trigger..."}
                          </span>
                        </div>

                        <div className="p-3 bg-gray-50 border border-gray-150 rounded-2xl space-y-1">
                          <span className="text-[8px] font-bold text-gray-400 block uppercase">
                            Execution Latency
                          </span>
                          <span className="font-mono text-xs font-black text-gray-950">
                            {sandboxLatency !== null ? `${sandboxLatency}ms` : "—"}
                          </span>
                        </div>

                        <div className="p-3 bg-gray-50 border border-gray-150 rounded-2xl space-y-1">
                          <span className="text-[8px] font-bold text-gray-400 block uppercase">
                            Total Tokens Billed
                          </span>
                          <span className="font-mono text-xs font-black text-gray-950">
                            {sandboxTokens !== null ? sandboxTokens : "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "embed" && (
                  <motion.div
                    key="embed"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="grid lg:grid-cols-3 gap-6"
                  >
                    {/* Widget Styles Panel */}
                    <div className="lg:col-span-1 glass-card rounded-3xl p-6 space-y-4 text-left">
                      <h3 className="text-xs font-black text-gray-950 uppercase tracking-wide flex items-center gap-1.5">
                        <Settings className="w-4 h-4 text-purple-650" /> Widget Customizer
                      </h3>

                      <div className="space-y-3.5 text-[10px] font-bold text-gray-600">
                        {/* Theme */}
                        <div className="space-y-1">
                          <label className="block text-gray-500">Theme Interface</label>
                          <select
                            value={embedTheme}
                            onChange={(e) => setEmbedTheme(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none"
                          >
                            <option value="light">Light Theme</option>
                            <option value="dark">Dark Theme</option>
                            <option value="glass">Glassmorphic Blur</option>
                          </select>
                        </div>

                        {/* Colors */}
                        <div className="space-y-1">
                          <label className="block text-gray-500">Primary Brand Color</label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={embedColor}
                              onChange={(e) => setEmbedColor(e.target.value)}
                              className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer overflow-hidden p-0"
                            />
                            <input
                              type="text"
                              value={embedColor}
                              onChange={(e) => setEmbedColor(e.target.value)}
                              className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 text-xs font-mono"
                            />
                          </div>
                        </div>

                        {/* Welcome Text */}
                        <div className="space-y-1">
                          <label className="block text-gray-500">Welcome Message</label>
                          <input
                            type="text"
                            value={embedWelcome}
                            onChange={(e) => setEmbedWelcome(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none font-medium"
                          />
                        </div>

                        {/* Quick Start Questions */}
                        <div className="space-y-1">
                          <label className="block text-gray-500">Suggested Questions (One per line)</label>
                          <textarea
                            value={embedQuestions}
                            onChange={(e) => setEmbedQuestions(e.target.value)}
                            rows={3}
                            className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 focus:outline-none font-medium resize-none"
                          />
                        </div>

                        {/* Layout parameters */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="block text-gray-500">Position</label>
                            <select
                              value={embedPosition}
                              onChange={(e) => setEmbedPosition(e.target.value)}
                              className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 focus:outline-none"
                            >
                              <option value="right">Right Side</option>
                              <option value="left">Left Side</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-gray-500">Widget Size</label>
                            <select
                              value={embedSize}
                              onChange={(e) => setEmbedSize(e.target.value)}
                              className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1.5 focus:outline-none"
                            >
                              <option value="medium">Medium</option>
                              <option value="small">Small</option>
                              <option value="large">Large</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Widget Embed Code Generators */}
                    <div className="lg:col-span-2 glass-card rounded-3xl p-6 space-y-6 text-left">
                      <div className="space-y-2">
                        <h3 className="text-xs font-black text-gray-950 uppercase tracking-wide">
                          Embed HTML Snippet
                        </h3>
                        <p className="text-[10px] text-gray-400 font-semibold leading-normal">
                          Copy and paste this JS tag wrapper right before the closing `&lt;/body&gt;` tag of your site:
                        </p>
                        <div className="relative">
                          <pre className="bg-gray-900 text-purple-300 font-mono text-[9px] p-4 rounded-xl overflow-x-auto leading-relaxed border border-gray-800 select-all max-h-[150px]">
                            {embedCodeScript}
                          </pre>
                          <button
                            onClick={() => handleCopy(embedCodeScript)}
                            className="absolute top-2 right-2 p-1.5 bg-gray-800 text-white rounded-lg hover:bg-gray-700 text-[10px] font-bold"
                          >
                            Copy
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xs font-black text-gray-950 uppercase tracking-wide">
                          Iframe Integration Code
                        </h3>
                        <p className="text-[10px] text-gray-400 font-semibold leading-normal">
                          For isolated page embeds inside grids, list widgets, or custom dashboard sections:
                        </p>
                        <div className="relative">
                          <pre className="bg-gray-900 text-purple-300 font-mono text-[9px] p-4 rounded-xl overflow-x-auto leading-relaxed border border-gray-800 select-all max-h-[150px]">
                            {embedCodeIframe}
                          </pre>
                          <button
                            onClick={() => handleCopy(embedCodeIframe)}
                            className="absolute top-2 right-2 p-1.5 bg-gray-800 text-white rounded-lg hover:bg-gray-700 text-[10px] font-bold"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
