"use client";

import { useState, useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, BarChart2, Star, Plus, Settings, ArrowLeft,
  DollarSign, ShieldAlert, Sparkles, Loader2, Award, Zap,
  CheckCircle, ArrowUpRight, MessageSquare, AlertTriangle, Eye,
  RefreshCw, XCircle, Info, Wallet, Shield
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { getSafeWalletBalance } from "@/lib/contracts";
import Loading from "@/app/loading";

export default function CreatorDashboardPage() {
  const { authenticated, login, getAccessToken, user } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [refundRequests, setRefundRequests] = useState<any[]>([]);
  const [balance, setBalance] = useState<string | null>(null);

  // Refund action modal state
  const [refundModal, setRefundModal] = useState<{ id: string; action: string } | null>(null);
  const [refundNote, setRefundNote] = useState("");
  const [refundActing, setRefundActing] = useState(false);

  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
  const walletAddress = user?.wallet?.address || activeWallet?.address;

  useEffect(() => {
    if (authenticated) {
      fetchCreatorData();
    } else {
      setLoading(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated && walletAddress) {
      const fetchBalance = async () => {
        const bal = await getSafeWalletBalance(walletAddress);
        setBalance(bal);
      };
      fetchBalance();
      const interval = setInterval(fetchBalance, 15000);
      return () => clearInterval(interval);
    }
  }, [authenticated, walletAddress]);

  const fetchCreatorData = async () => {
    try {
      setLoading(true);
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [agentsRes, ordersRes, refundsRes] = await Promise.all([
        fetch("/api/agents?mine=true", { headers }),
        fetch("/api/orders?role=seller&limit=50", { headers }),
        fetch("/api/refunds?role=creator", { headers }),
      ]);

      const agentsData = await agentsRes.json();
      const ordersData = await ordersRes.json();
      const refundsData = await refundsRes.json();

      setAgents(agentsData.agents || []);
      setOrders(ordersData.orders || []);
      setRefundRequests(refundsData.refunds || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefundAction = async () => {
    if (!refundModal) return;
    setRefundActing(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/refunds/${refundModal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: refundModal.action, note: refundNote }),
      });
      if (res.ok) {
        setRefundModal(null);
        setRefundNote("");
        fetchCreatorData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRefundActing(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Sign in to access your creator dashboard</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  // Calculate creator stats
  const totalRevenue = orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((sum, o) => sum + o.price, 0);

  const escrowBalance = orders
    .filter((o) => o.status === "PENDING" || o.status === "PROCESSING")
    .reduce((sum, o) => sum + o.price, 0);

  const totalSalesCount = orders.filter((o) => o.status === "COMPLETED").length;
  const ratingSum = agents.reduce((sum, a) => sum + a.avgRating, 0);
  const avgRating = agents.length > 0 ? ratingSum / agents.length : 0;

  // Active disputes on creator's agents
  const disputes = orders.filter((o) => o.status === "DISPUTED" && o.refundRequest);

  // Top performing agents
  const topAgents = [...agents]
    .sort((a, b) => b.totalOrders - a.totalOrders)
    .slice(0, 4);

  // Custom Chart Data: Sales per category
  const salesByCategory = agents.reduce((acc: any, agent: any) => {
    const cat = agent.category;
    acc[cat] = (acc[cat] || 0) + agent.totalOrders;
    return acc;
  }, {});

  const categories = Object.keys(salesByCategory);
  const maxCategorySales = Math.max(...Object.values(salesByCategory) as number[], 1);

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 mb-1">Creator Dashboard</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 font-medium">
              <span>Verified AI Publisher Portal</span>
              <span className="text-gray-300">|</span>
              <span className="text-gray-400 font-mono">Payout: {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "No Wallet"}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="text-xs font-black text-purple-650 bg-purple-50 border border-purple-100 hover:bg-purple-100 py-3 px-5 rounded-2xl transition-all shadow-sm">
              Switch to User Dashboard
            </Link>
            <Link href="/create-agent" className="btn-primary py-3 px-5 rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-150">
              <Plus className="w-4 h-4" /> Create AI Agent
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {[
            { label: "Total Revenue", value: `${totalRevenue.toFixed(4)} ETH`, desc: "Cleared payouts", icon: Award, color: "text-purple-600 bg-purple-100" },
            { label: "Escrow Balance", value: `${escrowBalance.toFixed(4)} ETH`, desc: "Pending locked funds", icon: Zap, color: "text-green-600 bg-green-100" },
            { label: "Published Agents", value: agents.length, desc: "Active listings", icon: BarChart2, color: "text-blue-600 bg-blue-100" },
            { label: "Average Rating", value: avgRating > 0 ? `${avgRating.toFixed(1)} / 5.0` : "No ratings", desc: "Across reviews", icon: Star, color: "text-yellow-600 bg-yellow-100" },
          ].map((stat) => (
            <div key={stat.label} className="glass-card rounded-3xl p-5 border border-white bg-white shadow-sm">
              <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-gray-900">{stat.value}</div>
              <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">{stat.label}</div>
              <p className="text-[9px] text-gray-400 mt-0.5 font-semibold">{stat.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Column: Listings & Performance */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Sales Analytics Chart */}
            <div className="glass-card rounded-3xl p-6 bg-white border border-white shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-gray-900 text-sm">Sales Analytics</h3>
                  <p className="text-[10px] text-gray-400">Total session checkouts grouped by agent category.</p>
                </div>
                <TrendingUp className="w-5 h-5 text-purple-650" />
              </div>

              {categories.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  No sales data recorded yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {categories.map((cat) => {
                    const sales = salesByCategory[cat];
                    const percentage = (sales / maxCategorySales) * 100;
                    return (
                      <div key={cat} className="space-y-1 text-xs">
                        <div className="flex justify-between font-bold text-gray-700 text-[10px] uppercase">
                          <span>{cat.replace("_", " ")}</span>
                          <span>{sales} Sales</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="bg-gradient-to-r from-purple-500 to-indigo-600 h-full rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Published Agents Table */}
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="font-black text-gray-900 text-sm">Published Agents</h3>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Manage details and pricing for your active agent listings.</p>
              </div>

              {agents.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  You haven't published any agents yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Agent Name</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4">Session Price</th>
                        <th className="px-6 py-4">Total Sales</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {agents.map((a) => (
                        <tr key={a.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900">{a.name}</td>
                          <td className="px-6 py-4 text-[10px] uppercase font-black text-purple-650">{a.category}</td>
                          <td className="px-6 py-4 font-bold text-gray-700">{a.price.toFixed(4)} ETH</td>
                          <td className="px-6 py-4 font-black">{a.totalOrders}</td>
                          <td className="px-6 py-4 text-right">
                            <Link href={`/agent/${a.id}/settings`} className="p-2 border border-gray-200 hover:bg-gray-50 rounded-xl font-bold text-[10px] inline-flex items-center gap-1.5 transition-colors">
                              <Settings className="w-3.5 h-3.5 text-gray-500" /> Configure
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

        </div>

          {/* Right Column: Disputes & Feedbacks */}
          <div className="space-y-8">
            
            {/* Refund Requests Management */}
            <div className="glass-card rounded-3xl p-6 bg-white border border-white shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-gray-900 text-sm">Refund Requests</h3>
                  <p className="text-[9px] text-gray-400 font-semibold mt-0.5">Review and action buyer refund requests</p>
                </div>
                <div className="flex items-center gap-2">
                  {refundRequests.filter((r) => r.status === "WAITING_CREATOR").length > 0 && (
                    <span className="text-[9px] font-black uppercase text-red-500 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full animate-pulse">
                      {refundRequests.filter((r) => r.status === "WAITING_CREATOR").length} Pending
                    </span>
                  )}
                  <button onClick={fetchCreatorData} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-400">
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {refundRequests.length === 0 ? (
                <div className="py-6 text-center text-gray-400 text-xs font-semibold">
                  <Shield className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                  No refund requests on your agents.
                </div>
              ) : (
                <div className="space-y-3">
                  {refundRequests.slice(0, 5).map((r) => (
                    <div key={r.id} className={`p-4 rounded-2xl border space-y-2.5 ${
                      r.status === "WAITING_CREATOR" ? "bg-red-50/60 border-red-100" :
                      r.status === "APPROVED" ? "bg-green-50/40 border-green-100" :
                      r.status === "REJECTED" ? "bg-gray-50 border-gray-100" :
                      "bg-amber-50/40 border-amber-100"
                    }`}>
                      {/* Buyer + Agent */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {r.order?.buyer?.avatar ? (
                              <img src={r.order.buyer.avatar} className="w-5 h-5 rounded-full" alt="" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-[9px] font-black text-purple-700">
                                {(r.order?.buyer?.name || "A")[0]}
                              </div>
                            )}
                            <span className="text-[10px] font-black text-gray-900">{r.order?.buyer?.name || "Anonymous"}</span>
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Wallet className="w-2.5 h-2.5 text-gray-400" />
                            <span className="text-[9px] font-mono text-gray-400">
                              {r.buyerWallet ? `${r.buyerWallet.slice(0, 8)}...${r.buyerWallet.slice(-4)}` : "Unknown"}
                            </span>
                          </div>
                        </div>
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${
                          r.status === "WAITING_CREATOR" ? "text-red-700 bg-red-100" :
                          r.status === "APPROVED" ? "text-green-700 bg-green-100" :
                          r.status === "REJECTED" ? "text-gray-600 bg-gray-100" :
                          "text-amber-700 bg-amber-100"
                        }`}>{r.status.replace("_", " ")}</span>
                      </div>

                      {/* Agent + Amount */}
                      <div className="flex items-center justify-between text-[9px] text-gray-500">
                        <span className="font-bold text-gray-700">{r.order?.agent?.name}</span>
                        <span className="font-black text-purple-700">{r.refundAmount?.toFixed(4) || "—"} ETH</span>
                      </div>

                      {/* Reason */}
                      <p className="text-[9px] text-gray-500 leading-relaxed">
                        <span className="font-black text-gray-700">Reason: </span>
                        {r.reason.replace("_", " ")}
                        {r.comments && ` — ${r.comments.slice(0, 80)}${r.comments.length > 80 ? "..." : ""}`}
                      </p>

                      {/* Action Buttons — only show if pending */}
                      {r.status === "WAITING_CREATOR" && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            onClick={() => { setRefundModal({ id: r.id, action: "APPROVE" }); setRefundNote(""); }}
                            className="flex-1 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-[9px] font-black flex items-center justify-center gap-1 transition-colors"
                          >
                            <CheckCircle className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => { setRefundModal({ id: r.id, action: "REJECT" }); setRefundNote(""); }}
                            className="flex-1 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[9px] font-black flex items-center justify-center gap-1 transition-colors"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                          <button
                            onClick={() => { setRefundModal({ id: r.id, action: "REQUEST_INFO" }); setRefundNote(""); }}
                            className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[9px] font-black flex items-center justify-center gap-1 transition-colors"
                          >
                            <Info className="w-3 h-3" /> Ask Info
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ratings & Reviews Feed */}
            <div className="glass-card rounded-3xl p-6 bg-white border border-white shadow-sm">
              <h3 className="font-black text-gray-900 text-sm mb-4">Customer Feedbacks</h3>
              
              {orders.filter((o) => o.review).length === 0 ? (
                <div className="py-6 text-center text-gray-400 text-xs">
                  No reviews submitted yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders
                    .filter((o) => o.review)
                    .map((o) => (
                      <div key={o.id} className="space-y-2 border-b border-gray-50 pb-3 last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-900 truncate max-w-[120px]">{o.buyer.name || "Anonymous"}</span>
                          <div className="flex items-center gap-0.5 text-yellow-500">
                            {Array.from({ length: o.review.rating }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="text-[10px] text-gray-500 leading-relaxed">"{o.review.comment}"</p>
                        <div className="text-[9px] font-black uppercase text-purple-650">{o.agent.name}</div>
                      </div>
                    ))}
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Refund Action Confirmation Modal */}
        <AnimatePresence>
          {refundModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={(e) => e.target === e.currentTarget && setRefundModal(null)}
            >
              <motion.div
                initial={{ scale: 0.95, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 10 }}
                className="bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 max-w-sm w-full space-y-4"
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 ${
                  refundModal.action === "APPROVE" ? "bg-green-100" :
                  refundModal.action === "REJECT" ? "bg-red-100" : "bg-amber-100"
                }`}>
                  {refundModal.action === "APPROVE" ? <CheckCircle className="w-6 h-6 text-green-600" /> :
                   refundModal.action === "REJECT" ? <XCircle className="w-6 h-6 text-red-600" /> :
                   <Info className="w-6 h-6 text-amber-600" />}
                </div>

                <h3 className="text-sm font-black text-gray-900">
                  {refundModal.action === "APPROVE" ? "Confirm Refund Approval" :
                   refundModal.action === "REJECT" ? "Confirm Refund Rejection" :
                   "Request More Information"}
                </h3>

                <p className="text-[10px] text-gray-500 leading-relaxed">
                  {refundModal.action === "APPROVE"
                    ? "The refund will be processed and funds released to the buyer's wallet. The API key will be revoked and chat session closed."
                    : refundModal.action === "REJECT"
                    ? "The buyer will be notified with your rejection reason. Provide a clear explanation."
                    : "The buyer will receive your message and can provide additional information."}
                </p>

                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
                    {refundModal.action === "APPROVE" ? "Optional Note" :
                     refundModal.action === "REJECT" ? "Rejection Reason *" :
                     "Your Message *"}
                  </label>
                  <textarea
                    rows={3}
                    value={refundNote}
                    onChange={(e) => setRefundNote(e.target.value)}
                    placeholder={refundModal.action === "APPROVE" ? "Thank you for your feedback..." :
                                 refundModal.action === "REJECT" ? "Please provide a reason for rejection..." :
                                 "What additional information do you need?"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setRefundModal(null)}
                    className="flex-1 py-2.5 border border-gray-200 rounded-xl text-xs font-bold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRefundAction}
                    disabled={refundActing || (refundModal.action !== "APPROVE" && !refundNote.trim())}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors ${
                      refundModal.action === "APPROVE" ? "bg-green-600 hover:bg-green-700" :
                      refundModal.action === "REJECT" ? "bg-red-600 hover:bg-red-700" :
                      "bg-amber-500 hover:bg-amber-600"
                    }`}
                  >
                    {refundActing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    Confirm
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
