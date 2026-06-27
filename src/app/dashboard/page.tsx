"use client";

import { useState, useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, FileText, History, DollarSign, Wallet, ShieldAlert,
  CheckCircle, ArrowRight, Loader2, RefreshCw, X, Receipt,
  Download, AlertTriangle, MessageSquare, Plus, ExternalLink
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { CountdownTimer } from "@/components/shared/CountdownTimer";
import { getSafeWalletBalance } from "@/lib/contracts";
import Loading from "@/app/loading";

type TabId = "sessions" | "billing" | "refunds";

export default function UserDashboardPage() {
  const { authenticated, login, getAccessToken, user } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabId>("sessions");
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<string | null>(null);

  // Modal States
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [refundOrder, setRefundOrder] = useState<any | null>(null);
  const [refundForm, setRefundForm] = useState({ reason: "POOR_RESPONSE", evidence: "" });
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundError, setRefundError] = useState("");
  const [refundSuccess, setRefundSuccess] = useState(false);

  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
  const walletAddress = user?.wallet?.address || activeWallet?.address;

  useEffect(() => {
    if (authenticated) {
      fetchDashboardData();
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

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch buyer orders (with agent, session details)
      const res = await fetch("/api/orders?role=buyer&limit=50", { headers });
      if (!res.ok) throw new Error("Failed to load dashboard data");
      
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefundSubmit = async () => {
    if (!refundForm.evidence.trim()) {
      setRefundError("Please provide explanation/evidence for your refund request.");
      return;
    }

    setRefundSubmitting(true);
    setRefundError("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/refunds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: refundOrder.id,
          reason: refundForm.reason,
          evidence: refundForm.evidence,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit refund request");
      }

      setRefundSuccess(true);
      setTimeout(() => {
        setRefundSuccess(false);
        setRefundOrder(null);
        setRefundForm({ reason: "POOR_RESPONSE", evidence: "" });
        fetchDashboardData();
      }, 2000);
    } catch (err: any) {
      setRefundError(err.message || "Failed to submit request");
    } finally {
      setRefundSubmitting(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Sign in to access your dashboard</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  // Filter orders by active vs expired sessions
  const activeSessions = orders.filter(
    (o) =>
      o.chatSession &&
      o.chatSession.status === "ACTIVE" &&
      new Date(o.chatSession.expiryTime).getTime() > Date.now()
  );

  const expiredSessions = orders.filter(
    (o) =>
      o.chatSession &&
      (o.chatSession.status === "EXPIRED" ||
        new Date(o.chatSession.expiryTime).getTime() <= Date.now())
  );

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 mb-1">User Dashboard</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 font-medium">
              <span>{user?.email?.address || user?.google?.name || "Your AgentBazaar Overview"}</span>
              {walletAddress ? (
                <>
                  <span className="text-gray-300">|</span>
                  <span className="font-semibold text-purple-650 flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${balance ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
                    Sepolia Balance: <span className="font-extrabold">{balance ? `${balance} ETH` : "Loading..."}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-400 font-bold">No wallet connected</span>
                </>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={fetchDashboardData} className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors shadow-sm">
              <RefreshCw className="w-4 h-4 text-gray-600" />
            </button>
            <Link href="/creator" className="text-xs font-black text-purple-650 bg-purple-50 border border-purple-100 hover:bg-purple-100 py-3 px-5 rounded-2xl transition-all shadow-sm">
              Switch to Creator Dashboard
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 mb-8 gap-6 text-sm font-semibold">
          {[
            { id: "sessions", label: "My Chat Sessions", icon: MessageSquare },
            { id: "billing", label: "Billing & Invoices", icon: Receipt },
            { id: "refunds", label: "Refund Disputes", icon: AlertTriangle },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabId)}
              className={`flex items-center gap-2 pb-4 transition-all border-b-2 -mb-[2px] ${
                activeTab === tab.id
                  ? "border-purple-650 text-purple-650"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="space-y-6">
          
          {/* Tab 1: Chat Sessions */}
          {activeTab === "sessions" && (
            <div className="space-y-10">
              
              {/* Active Sessions Grid */}
              <div>
                <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  Active Chat Sessions ({activeSessions.length})
                </h2>
                
                {activeSessions.length === 0 ? (
                  <div className="glass-card rounded-3xl p-12 text-center border border-gray-200 bg-white">
                    <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="font-bold text-gray-950 mb-1">No Active Chat Sessions</h3>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto mb-4">
                      Purchase a chat session with an AI Agent from the marketplace to start a private 6-hour dialogue.
                    </p>
                    <Link href="/marketplace" className="btn-primary inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold shadow-md shadow-purple-100">
                      Explore Marketplace <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activeSessions.map((o) => (
                      <motion.div key={o.id} className="glass-card rounded-3xl p-5 border border-white bg-white shadow-sm flex flex-col justify-between h-[190px]">
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-[9px] font-black uppercase text-purple-650 bg-purple-50 px-2 py-0.5 rounded-full">
                              {o.agent.category}
                            </span>
                            <CountdownTimer expiryTime={o.chatSession.expiryTime} onExpire={fetchDashboardData} />
                          </div>
                          
                          <h3 className="font-black text-gray-900 text-base mb-1 truncate">{o.agent.name}</h3>
                          <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{o.taskDescription}</p>
                        </div>

                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                          <span className="text-xs font-bold text-purple-600">{o.price.toFixed(4)} ETH</span>
                          <Link href={`/chat/${o.id}`} className="btn-primary py-1.5 px-4 text-xs font-bold flex items-center gap-1">
                            Chat Now <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Expired Sessions */}
              {expiredSessions.length > 0 && (
                <div>
                  <h2 className="text-sm font-black text-gray-400 uppercase tracking-wider mb-4">
                    Expired Sessions ({expiredSessions.length})
                  </h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 opacity-70">
                    {expiredSessions.map((o) => (
                      <div key={o.id} className="glass-card bg-gray-50 rounded-3xl p-5 border border-gray-200 flex flex-col justify-between h-[190px]">
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-[9px] font-black uppercase text-gray-400 bg-gray-200/50 px-2 py-0.5 rounded-full">
                              {o.agent.category}
                            </span>
                            <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">Expired</span>
                          </div>
                          
                          <h3 className="font-bold text-gray-700 text-base mb-1 truncate">{o.agent.name}</h3>
                          <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{o.taskDescription}</p>
                        </div>

                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                          <Link href={`/chat/${o.id}`} className="text-xs font-bold text-gray-500 hover:text-purple-600 underline">
                            View Logs (Read-only)
                          </Link>
                          <Link href={`/agent/${o.agentId}`} className="p-2 px-4 border border-purple-200 bg-white hover:bg-purple-50 text-purple-700 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors">
                            Purchase Again
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Billing & Invoices */}
          {activeTab === "billing" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-gray-900 text-sm">Billing Statement</h3>
                  <p className="text-[10px] text-gray-400">View and print standard platform invoices for audit records.</p>
                </div>
              </div>
              
              {orders.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <Receipt className="w-12 h-12 text-gray-200 mx-auto mb-2" />
                  <p className="text-xs">No transaction records found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Transaction Date</th>
                        <th className="px-6 py-4">Session Agent</th>
                        <th className="px-6 py-4">Price Paid</th>
                        <th className="px-6 py-4">Tx Hash</th>
                        <th className="px-6 py-4 text-right">Invoices</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4">{new Date(o.createdAt).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-gray-900 font-bold">{o.agent.name}</td>
                          <td className="px-6 py-4 font-bold text-purple-650">{o.price.toFixed(4)} ETH</td>
                          <td className="px-6 py-4 font-mono text-gray-400 text-[10px]">
                            {o.escrowTxHash ? (
                              <a href={`https://sepolia.etherscan.io/tx/${o.escrowTxHash}`} target="_blank" className="hover:underline flex items-center gap-0.5">
                                {o.escrowTxHash.slice(0, 10)}... <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            ) : "Local Testnet"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => setSelectedInvoice(o)}
                              className="text-xs font-bold text-purple-650 hover:text-purple-800 underline flex items-center gap-1 ml-auto"
                            >
                              <FileText className="w-3.5 h-3.5" /> View Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Refund Disputes */}
          {activeTab === "refunds" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="font-black text-gray-900 text-sm">Dispute & Refund Center</h3>
                <p className="text-[10px] text-gray-400">Submit requests for broken agents, poor execution outputs, or descriptions mismatch.</p>
              </div>

              {orders.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <AlertTriangle className="w-12 h-12 text-gray-200 mx-auto mb-2" />
                  <p className="text-xs">No active purchases available for disputes</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Purchase ID</th>
                        <th className="px-6 py-4">Agent Name</th>
                        <th className="px-6 py-4">Escrow Status</th>
                        <th className="px-6 py-4">Refund Status</th>
                        <th className="px-6 py-4 text-right">Dispute Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-[10px] text-gray-400">{o.id}</td>
                          <td className="px-6 py-4 text-gray-900 font-bold">{o.agent.name}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              o.status === "COMPLETED" ? "bg-green-50 text-green-700 border border-green-100" :
                              o.status === "DISPUTED" ? "bg-yellow-50 text-yellow-700 border border-yellow-100" :
                              o.status === "REFUNDED" ? "bg-blue-50 text-blue-700 border border-blue-100" :
                              "bg-gray-50 text-gray-500 border border-gray-100"
                            }`}>
                              {o.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold text-gray-500">
                            {o.refundRequest ? (
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                o.refundRequest.status === "APPROVED" ? "bg-green-50 text-green-700 border border-green-100" :
                                o.refundRequest.status === "REJECTED" ? "bg-red-50 text-red-700 border border-red-100" :
                                "bg-yellow-50 text-yellow-700 border border-yellow-100 animate-pulse"
                              }`}>
                                {o.refundRequest.status}
                              </span>
                            ) : "Not Requested"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {o.refundRequest ? (
                              <span className="text-[10px] text-gray-400 font-bold">Dispute Filed</span>
                            ) : o.status === "REFUNDED" ? (
                              <span className="text-[10px] text-green-600 font-bold">Refund Released</span>
                            ) : (
                              <button
                                onClick={() => setRefundOrder(o)}
                                className="p-2 py-1 bg-red-50 border border-red-100 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors ml-auto"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" /> File Dispute
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Invoice Modal Overlay */}
      <AnimatePresence>
        {selectedInvoice && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 border border-gray-100 relative">
              <button onClick={() => setSelectedInvoice(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-150 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>

              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                <Receipt className="w-6 h-6 text-purple-600" />
                <div>
                  <h3 className="font-black text-gray-900 text-base">Receipt Invoice</h3>
                  <p className="text-[9px] text-gray-400">Receipt generated by AgentBazaar</p>
                </div>
              </div>

              {/* Invoice Layout */}
              <div id="invoice-receipt" className="space-y-4 text-xs font-semibold text-gray-600">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Order ID:</span>
                  <span className="font-mono text-gray-900">{selectedInvoice.id}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Agent Name:</span>
                  <span className="text-gray-900">{selectedInvoice.agent.name}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Category:</span>
                  <span className="text-gray-900">{selectedInvoice.agent.category}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Created Date:</span>
                  <span className="text-gray-900">{new Date(selectedInvoice.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Payment Tx Hash:</span>
                  <span className="font-mono text-gray-900 text-[10px]">
                    {selectedInvoice.escrowTxHash ? selectedInvoice.escrowTxHash.slice(0, 18) + "..." : "Local Testnet"}
                  </span>
                </div>
                
                <div className="p-4 bg-purple-50/50 rounded-2xl flex items-center justify-between border border-purple-100 mt-2">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-purple-650" />
                    <span className="text-purple-950 font-black">Total Paid:</span>
                  </div>
                  <span className="text-purple-650 font-black text-base">{selectedInvoice.price.toFixed(4)} ETH</span>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button onClick={() => window.print()} className="flex-1 btn-primary py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-100">
                  <Download className="w-3.5 h-3.5" /> Print / Save PDF
                </button>
                <button onClick={() => setSelectedInvoice(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors font-bold text-xs">
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Refund Request Modal Overlay */}
      <AnimatePresence>
        {refundOrder && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 border border-gray-100 relative">
              <button onClick={() => setRefundOrder(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-150 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>

              <div className="flex items-center gap-3 mb-5 pb-3 border-b border-gray-100">
                <AlertTriangle className="w-5.5 h-5.5 text-red-500" />
                <div>
                  <h3 className="font-black text-gray-900 text-base">File Dispute Refund</h3>
                  <p className="text-[9px] text-gray-400">Raise dispute for Agent: "{refundOrder.agent.name}"</p>
                </div>
              </div>

              {refundSuccess ? (
                <div className="text-center py-6">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2 animate-bounce" />
                  <h4 className="font-black text-gray-900 text-sm">Dispute Request Logged!</h4>
                  <p className="text-[10px] text-gray-400">Admin notification dispatched. Review updates shortly...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {refundError && (
                    <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-100 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                      <span>{refundError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Reason for Refund *</label>
                    <select
                      value={refundForm.reason}
                      onChange={(e) => setRefundForm((p) => ({ ...p, reason: e.target.value }))}
                      className="input-field w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-semibold text-gray-700"
                    >
                      <option value="POOR_RESPONSE">Poor response / quality</option>
                      <option value="INCORRECT_ANSWER">Incorrect answer</option>
                      <option value="BROKEN_AGENT">Broken agent / execution crash</option>
                      <option value="SCAM">Scam / fake agent</option>
                      <option value="MISMATCH">Doesn't match description</option>
                      <option value="OTHER">Other reason</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">Explain Evidence *</label>
                    <textarea
                      rows={4}
                      value={refundForm.evidence}
                      onChange={(e) => setRefundForm((p) => ({ ...p, evidence: e.target.value }))}
                      placeholder="Detail why you are requesting a refund. The platform administrator will examine this evidence alongside your session chat history log."
                      className="input-field w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-medium text-gray-700 resize-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={handleRefundSubmit}
                      disabled={refundSubmitting}
                      className="flex-1 btn-primary py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-100 bg-red-650 hover:bg-red-700 border-none"
                    >
                      {refundSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      File Dispute
                    </button>
                    <button
                      onClick={() => setRefundOrder(null)}
                      disabled={refundSubmitting}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors font-bold text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
