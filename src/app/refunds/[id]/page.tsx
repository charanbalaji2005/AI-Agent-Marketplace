"use client";

import { useEffect, useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle,
  Loader2, Send, ExternalLink, Info, Wallet, FileText, Image as ImageIcon,
  MessageSquare, Activity, ShieldAlert, User, ChevronDown, ChevronUp
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";

const REASONS = [
  { value: "POOR_RESPONSE", label: "Poor Quality Response" },
  { value: "INCORRECT_ANSWER", label: "Incorrect / Misleading Answer" },
  { value: "BROKEN_AGENT", label: "Agent Not Functioning" },
  { value: "SCAM", label: "Suspected Scam / Fraud" },
  { value: "MISMATCH", label: "Description Mismatch" },
  { value: "OTHER", label: "Other Reason" },
];

const STATUS_STEPS = [
  { key: "WAITING_CREATOR", label: "Submitted", icon: Send },
  { key: "APPROVED",        label: "Reviewed",  icon: ShieldAlert },
  { key: "COMPLETED",       label: "Resolved",  icon: CheckCircle },
];

export default function RefundDetailPage() {
  const { id } = useParams();
  const refundId = id as string;
  const { authenticated, login, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();
  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];

  const [refund, setRefund] = useState<any>(null);
  const [order, setOrder] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // Collapse previews
  const [showChatPreview, setShowChatPreview] = useState(false);
  const [showApiPreview, setShowApiPreview] = useState(false);

  // Modal triggers
  const [confirmModal, setConfirmModal] = useState<{ action: string; title: string; desc: string } | null>(null);
  const [actionNote, setActionNote] = useState("");

  // Buyer reply text
  const [buyerReplyText, setBuyerReplyText] = useState("");

  // New Request Form state
  const [form, setForm] = useState({
    reason: "POOR_RESPONSE",
    comments: "",
    screenshots: "",
  });

  const isNew = refundId === "new";

  useEffect(() => {
    if (authenticated) {
      if (isNew) {
        const queryParams = new URLSearchParams(window.location.search);
        const orderId = queryParams.get("orderId");
        if (orderId) {
          fetchOrderDetails(orderId);
        } else {
          setError("No order ID provided for refund request.");
          setLoading(false);
        }
      } else {
        fetchRefundDetails();
      }
    } else {
      setLoading(false);
    }
  }, [authenticated, refundId]);

  const fetchOrderDetails = async (orderId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setOrder(data.order);
      } else {
        setError(data.error || "Failed to load order details");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch order details");
    } finally {
      setLoading(false);
    }
  };

  const fetchRefundDetails = async () => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/refunds/${refundId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setRefund(data.refund);
        setOrder(data.refund?.order);
        setCurrentUser(data.currentUser);
      } else {
        setError(data.error || "Failed to load refund details");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch refund details");
    } finally {
      setLoading(false);
    }
  };

  // Submit new refund request
  const submitRefundRequest = async () => {
    if (!order?.id) return;
    setSubmitting(true);
    setError("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          orderId: order.id,
          reason: form.reason,
          comments: form.comments,
          evidence: form.comments || form.reason,
          screenshots: form.screenshots ? form.screenshots.split(",").map((s) => s.trim()) : [],
          buyerWallet: activeWallet?.address || order.buyer?.walletAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit refund request");
      setSuccess(true);
      setRefund(data.refundRequest);
      setTimeout(() => {
        router.push("/refunds");
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Action on refund request (Approve, Reject, Request Info, Freeze, Admin override)
  const executeRefundAction = async () => {
    if (!confirmModal || !refund?.id) return;
    setSubmitting(true);
    setError("");
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/refunds/${refund.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: confirmModal.action,
          note: actionNote || buyerReplyText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action execution failed");
      
      setConfirmModal(null);
      setActionNote("");
      setBuyerReplyText("");
      setRefund(data.refund);
      await fetchRefundDetails();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Shield className="w-12 h-12 text-gray-300" />
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
      </div>
    );
  }

  // Parse histories
  const chatHistory = refund?.conversationHistory
    ? JSON.parse(refund.conversationHistory)
    : order?.chatSession?.history || [];

  const apiLogs = refund?.apiUsageSnapshot
    ? JSON.parse(refund.apiUsageSnapshot)
    : [];

  // Determine user relationship
  const isBuyer = order?.buyerId === currentUser?.id || (currentUser?.id && order?.buyerId === currentUser?.id);
  const isCreator = order?.agent?.ownerId === currentUser?.id;
  const adminWalletAddress = process.env.NEXT_PUBLIC_ADMIN_WALLET || "0xEdCC8975e1176126e3af1441C69a539589E6055A";
  const isAdmin = currentUser?.role === "ADMIN" || currentUser?.walletAddress?.toLowerCase() === adminWalletAddress.toLowerCase();

  // Window Remaining Calculation
  let windowRemainingStr = "Expired";
  if (order) {
    const policy = order.agent?.refundPolicy;
    if (policy && policy.policyType !== "NO_REFUNDS") {
      const windowMs = policy.windowMinutes * 60 * 1000;
      const expiresAt = new Date(order.createdAt).getTime() + windowMs;
      const remainingMs = expiresAt - Date.now();
      if (remainingMs > 0) {
        const hours = Math.floor(remainingMs / (3600 * 1000));
        const mins = Math.floor((remainingMs % (3600 * 1000)) / (60 * 1000));
        windowRemainingStr = `${hours > 0 ? `${hours}h ` : ""}${mins}m remaining`;
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-16 space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/refunds" className="p-2.5 rounded-xl hover:bg-gray-100 text-gray-500 bg-white border border-gray-150 shadow-sm transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-gray-900">
              {isNew ? "Submit Refund Request" : "Refund Request Details"}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5 font-semibold">
              {isNew ? "Submit a dispute request for your agent order escrow." : `Dispute ID: #${refund?.id?.slice(-8).toUpperCase()}`}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-150 rounded-2xl text-red-700 text-xs font-semibold flex items-center gap-2">
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          
          {/* Main Info Columns */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Refund detail metadata / forms */}
            <div className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 space-y-5">
              
              {/* If submitting new request */}
              {isNew && !success && (
                <div className="space-y-4">
                  <h3 className="font-black text-sm text-gray-900 border-b border-gray-100 pb-3">Submit Dispute Case</h3>
                  
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                      Refund Reason *
                    </label>
                    <select
                      value={form.reason}
                      onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    >
                      {REASONS.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                      Comments / Evidence Explanation *
                    </label>
                    <textarea
                      rows={4}
                      value={form.comments}
                      onChange={(e) => setForm((p) => ({ ...p, comments: e.target.value }))}
                      placeholder="Explain in details what went wrong with the agent output..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                      Screenshot URLs (Optional, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.screenshots}
                      onChange={(e) => setForm((p) => ({ ...p, screenshots: e.target.value }))}
                      placeholder="https://imgur.com/screenshot1.png, https://..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
                    />
                  </div>

                  {/* Previews of what is being automatically snapshotted */}
                  <div className="border-t border-gray-100 pt-4 space-y-3">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Data to be Automatically Snapshotted</h4>
                    
                    {/* Collapsible Chat */}
                    <div className="border border-gray-200 rounded-2xl overflow-hidden bg-gray-50/50">
                      <button
                        type="button"
                        onClick={() => setShowChatPreview(!showChatPreview)}
                        className="w-full flex items-center justify-between p-3 font-bold text-xs text-gray-700 bg-gray-100/50 hover:bg-gray-100 transition-colors"
                      >
                        <span>Conversation Logs ({chatHistory.length} messages)</span>
                        {showChatPreview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <AnimatePresence>
                        {showChatPreview && (
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: "auto" }}
                            exit={{ height: 0 }}
                            className="overflow-hidden border-t border-gray-150"
                          >
                            <div className="p-4 space-y-3 max-h-60 overflow-y-auto">
                              {chatHistory.length === 0 ? (
                                <p className="text-[10px] text-gray-450 italic">No chat messages found.</p>
                              ) : (
                                chatHistory.map((msg: any, i: number) => (
                                  <div key={i} className={`flex flex-col ${msg.sender === "USER" ? "items-end" : "items-start"}`}>
                                    <span className="text-[8px] text-gray-400 font-bold uppercase">{msg.sender}</span>
                                    <p className="p-2 px-3 rounded-2xl text-[11px] max-w-[85%] bg-white border border-gray-150 text-gray-700 whitespace-pre-wrap leading-relaxed font-semibold">
                                      {msg.content}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <button
                    onClick={submitRefundRequest}
                    disabled={submitting || !form.comments.trim()}
                    className="w-full btn-primary py-3.5 flex items-center justify-center gap-1.5 font-bold text-sm disabled:opacity-50 shadow-md shadow-purple-100"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Submit Refund Dispute Case
                  </button>
                </div>
              )}

              {/* If request submitted successfully */}
              {success && (
                <div className="text-center py-8 space-y-3">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto animate-bounce" />
                  <h3 className="text-lg font-black text-gray-900">Dispute Filed Successfully!</h3>
                  <p className="text-xs text-gray-400">
                    The refund request has been logged. The creator of the agent has been notified and will review your submission.
                  </p>
                  <div className="text-[10px] text-gray-400 italic">Redirecting to Dashboard...</div>
                </div>
              )}

              {/* Detail view of existing dispute request */}
              {refund && (
                <div className="space-y-6">
                  {/* Buyer Profile display */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    {order?.buyer?.avatar ? (
                      <img src={order.buyer.avatar} className="w-10 h-10 rounded-full object-cover border border-purple-200" alt="" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-purple-650" />
                      </div>
                    )}
                    <div>
                      <p className="text-[9px] font-black text-purple-650 uppercase tracking-wider">Buyer Account</p>
                      <h4 className="text-sm font-black text-gray-900">{order?.buyer?.name || "Anonymous Buyer"}</h4>
                      <p className="text-[10px] text-gray-400 font-semibold">{order?.buyer?.email || "No email available"}</p>
                    </div>
                  </div>

                  {/* Comments, Reason, Screenshots */}
                  <div>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider block mb-1">Reason for Refund</span>
                    <p className="text-sm font-black text-gray-900">{REASONS.find(r => r.value === refund.reason)?.label || refund.reason}</p>
                  </div>

                  <div>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider block mb-1">Evidence Comments</span>
                    <p className="text-xs text-gray-700 bg-gray-50 border border-gray-100 rounded-xl p-3 leading-relaxed whitespace-pre-wrap">{refund.comments || refund.evidence}</p>
                  </div>

                  {refund.screenshots?.length > 0 && (
                    <div>
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider block mb-2">Screenshots Provided</span>
                      <div className="flex flex-wrap gap-2.5">
                        {refund.screenshots.map((url: string, i: number) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-[10px] font-bold text-gray-600 transition-colors"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> Screenshot {i + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Collapsible Chat Logs snapshot */}
                  <div className="border border-gray-200 rounded-2xl overflow-hidden bg-gray-50/50">
                    <button
                      type="button"
                      onClick={() => setShowChatPreview(!showChatPreview)}
                      className="w-full flex items-center justify-between p-3.5 font-bold text-xs text-gray-700 bg-gray-100/50 hover:bg-gray-100 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-purple-650" />
                        Conversation History Log
                      </span>
                      {showChatPreview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <AnimatePresence>
                      {showChatPreview && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: "auto" }}
                          exit={{ height: 0 }}
                          className="overflow-hidden border-t border-gray-150"
                        >
                          <div className="p-4 space-y-3.5 max-h-80 overflow-y-auto bg-white">
                            {chatHistory.length === 0 ? (
                              <p className="text-[10px] text-gray-450 italic">No conversation log snapshotted.</p>
                            ) : (
                              chatHistory.map((msg: any, i: number) => (
                                <div key={i} className={`flex flex-col ${msg.sender === "USER" || msg.sender === "user" ? "items-end" : "items-start"}`}>
                                  <span className="text-[8px] text-gray-400 font-bold uppercase mb-0.5">{msg.sender}</span>
                                  <p className={`p-2.5 px-3.5 rounded-2xl text-[11px] max-w-[85%] leading-relaxed font-semibold border ${
                                    msg.sender === "USER" || msg.sender === "user"
                                      ? "bg-purple-600 text-white border-purple-600 rounded-tr-none"
                                      : "bg-gray-100 text-gray-800 border-gray-150 rounded-tl-none"
                                  }`}>
                                    {msg.content}
                                  </p>
                                </div>
                              ))
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Collapsible API Usage logs snapshot */}
                  <div className="border border-gray-200 rounded-2xl overflow-hidden bg-gray-50/50">
                    <button
                      type="button"
                      onClick={() => setShowApiPreview(!showApiPreview)}
                      className="w-full flex items-center justify-between p-3.5 font-bold text-xs text-gray-700 bg-gray-100/50 hover:bg-gray-100 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-purple-650" />
                        API Usage History Snapshot ({apiLogs.length} calls)
                      </span>
                      {showApiPreview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <AnimatePresence>
                      {showApiPreview && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: "auto" }}
                          exit={{ height: 0 }}
                          className="overflow-hidden border-t border-gray-150"
                        >
                          <div className="p-4 max-h-80 overflow-y-auto bg-white">
                            {apiLogs.length === 0 ? (
                              <p className="text-[10px] text-gray-450 italic">No API usage recorded in this session snapshot.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-[10px]">
                                  <thead>
                                    <tr className="text-gray-400 border-b border-gray-150 font-black uppercase pb-2">
                                      <th className="pb-2">Endpoint</th>
                                      <th className="pb-2">Response Time</th>
                                      <th className="pb-2">Status</th>
                                      <th className="pb-2">Time</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100 font-semibold text-gray-600">
                                    {apiLogs.map((log: any, idx: number) => (
                                      <tr key={idx} className="hover:bg-gray-50">
                                        <td className="py-2.5 font-mono truncate max-w-[150px]">{log.endpoint}</td>
                                        <td className="py-2.5">{log.responseTime}ms</td>
                                        <td className="py-2.5">
                                          <span className={`px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase ${
                                            log.status === "SUCCESS" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                                          }`}>{log.status}</span>
                                        </td>
                                        <td className="py-2.5 text-gray-400">{new Date(log.createdAt).toLocaleTimeString()}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Actions based on Roles */}

                  {/* Creator Actions */}
                  {isCreator && refund.status === "WAITING_CREATOR" && (
                    <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-3">
                      <h4 className="text-xs font-black text-purple-900 uppercase">Creator Decision Workflow</h4>
                      <p className="text-[10px] text-gray-500">Review the dispute evidence, API logs, and chat records before taking actions.</p>
                      
                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          onClick={() => setConfirmModal({
                            action: "APPROVE",
                            title: "Approve Buyer Refund",
                            desc: "Are you sure you want to approve this refund? The escrow payment will be returned to the buyer, and their API keys/chat sessions will remain closed/revoked. This action is irreversible."
                          })}
                          className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 shadow-sm transition-colors"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve Refund
                        </button>
                        <button
                          onClick={() => setConfirmModal({
                            action: "REJECT",
                            title: "Reject Buyer Refund",
                            desc: "Reject this refund request. You MUST provide a clear reason for the rejection, which will be visible to the buyer and admin."
                          })}
                          className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 shadow-sm transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject Refund
                        </button>
                        <button
                          onClick={() => setConfirmModal({
                            action: "REQUEST_INFO",
                            title: "Request More Information",
                            desc: "Ask the buyer to clarify details or provide more evidence. The request status will become 'Info Requested' until they reply."
                          })}
                          className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 shadow-sm transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" /> Request Info
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Buyer Reply Area (if WAITING_BUYER) */}
                  {isBuyer && refund.status === "WAITING_BUYER" && (
                    <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-3">
                      <h4 className="text-xs font-black text-blue-900 uppercase">Information Requested by Creator</h4>
                      <p className="text-[10px] text-gray-500">The creator has requested additional details: <span className="font-bold italic">"{refund.creatorNote}"</span></p>
                      
                      <textarea
                        rows={3}
                        value={buyerReplyText}
                        onChange={(e) => setBuyerReplyText(e.target.value)}
                        placeholder="Provide details or explain further here..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                      />

                      <button
                        onClick={() => setConfirmModal({
                          action: "BUYER_REPLY",
                          title: "Submit Response",
                          desc: "Confirm to send this response back to the creator. The request status will return to pending review."
                        })}
                        disabled={!buyerReplyText.trim()}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" /> Submit Response
                      </button>
                    </div>
                  )}

                  {/* Admin Oversight Actions */}
                  {isAdmin && (
                    <div className="p-4 bg-red-50/40 rounded-2xl border border-red-200/60 space-y-3">
                      <h4 className="text-xs font-black text-red-950 uppercase flex items-center gap-1">
                        <ShieldAlert className="w-4 h-4 text-red-650" /> Admin Oversight Controls
                      </h4>
                      <p className="text-[10px] text-gray-600 font-medium">As an administrator, you have full override capabilities. All actions will be logged in the immutable audit database.</p>
                      
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => setConfirmModal({
                            action: "ADMIN_OVERRIDE_APPROVE",
                            title: "Admin Override: Approve Refund",
                            desc: "Force-approve this dispute refund. Escrow funds will be returned to the buyer on-chain. Please add an admin audit explanation note."
                          })}
                          className="flex-1 py-2 bg-green-50/50 hover:bg-green-100 border border-green-200 text-green-700 rounded-xl text-[10px] font-black transition-colors"
                        >
                          Override Approve
                        </button>
                        <button
                          onClick={() => setConfirmModal({
                            action: "ADMIN_OVERRIDE_REJECT",
                            title: "Admin Override: Reject Refund",
                            desc: "Force-reject this dispute refund. Escrow funds will remain locked for creator payout releases. Please add an admin audit explanation note."
                          })}
                          className="flex-1 py-2 bg-red-50/50 hover:bg-red-100 border border-red-200 text-red-700 rounded-xl text-[10px] font-black transition-colors"
                        >
                          Override Reject
                        </button>
                        {refund.status !== "ESCALATED" && (
                          <button
                            onClick={() => setConfirmModal({
                              action: "FREEZE",
                              title: "Admin: Freeze Escrow Payout",
                              desc: "Freeze the escrow funds for this order. This sets the status to 'Escalated' and locks the creator from approving/rejecting manually until dispute resolution."
                            })}
                            className="flex-1 py-2 bg-purple-50/50 hover:bg-purple-105 border border-purple-200 text-purple-750 rounded-xl text-[10px] font-black transition-colors"
                          >
                            Freeze Escrow
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          </div>

          {/* Right Sidebar - Purchase Details */}
          <div className="space-y-6">
            
            {/* Purchase Details Sticky card */}
            <div className="bg-white rounded-3xl border border-gray-150 shadow-sm p-5 sticky top-24 space-y-4">
              <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider border-b border-gray-100 pb-2">Purchase & Escrow Details</h3>
              
              {order ? (
                <div className="space-y-3.5 text-xs font-semibold text-gray-600">
                  <div>
                    <span className="text-[10px] text-gray-450 block font-bold">Agent Name</span>
                    <p className="text-gray-900 font-extrabold">{order.agent?.name}</p>
                  </div>
                  
                  <div>
                    <span className="text-[10px] text-gray-450 block font-bold">Order ID</span>
                    <p className="text-gray-800 font-mono text-[10px]">#{order.id}</p>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-450 block font-bold">Purchase Date</span>
                    <p className="text-gray-700 font-bold">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-450 block font-bold">Price Held in Escrow</span>
                    <p className="text-purple-650 font-black text-sm">{order.price} ETH</p>
                  </div>

                  {isNew ? (
                    <div>
                      <span className="text-[10px] text-red-650 block font-black">Refund Window Remaining</span>
                      <p className="text-red-600 font-extrabold flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        {windowRemainingStr}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-[10px] text-gray-450 block font-bold">Status</span>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase mt-1 ${
                        refund.status === "APPROVED" ? "bg-green-50 text-green-700 border border-green-150" :
                        refund.status === "REJECTED" ? "bg-red-50 text-red-700 border border-red-150" :
                        "bg-amber-50 text-amber-700 border border-amber-150"
                      }`}>{refund.status}</span>
                    </div>
                  )}

                  {/* Destination Wallet Address */}
                  <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-purple-650 flex-shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[8px] font-black text-purple-600 uppercase tracking-wider block">Refund Destination Wallet</span>
                      <p className="text-[10px] font-mono font-bold text-purple-900 truncate">
                        {refund?.buyerWallet || activeWallet?.address || order.buyer?.walletAddress || "Not connected"}
                      </p>
                    </div>
                  </div>

                  {order.escrowTxHash && (
                    <a
                      href={`https://sepolia.basescan.org/tx/${order.escrowTxHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-purple-600 hover:text-purple-800 flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" /> View Onchain Escrow Tx
                    </a>
                  )}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-400 text-xs">
                  Loading order context...
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
              className="bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 max-w-sm w-full space-y-4"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                confirmModal.action.includes("APPROVE") ? "bg-green-100 text-green-600" :
                confirmModal.action.includes("REJECT") ? "bg-red-100 text-red-650" : "bg-amber-100 text-amber-600"
              }`}>
                {confirmModal.action.includes("APPROVE") ? <CheckCircle className="w-6 h-6" /> :
                 confirmModal.action.includes("REJECT") ? <XCircle className="w-6 h-6" /> : <Info className="w-6 h-6" />}
              </div>

              <div>
                <h3 className="font-black text-gray-900 text-sm">{confirmModal.title}</h3>
                <p className="text-[10px] text-gray-500 leading-relaxed mt-1">{confirmModal.desc}</p>
              </div>

              {/* Note entry if not a buyer reply */}
              {confirmModal.action !== "BUYER_REPLY" && (
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
                    {confirmModal.action.includes("REJECT") ? "Rejection Reason *" : "Decision Note (Optional)"}
                  </label>
                  <textarea
                    rows={3}
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder="Enter details..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none bg-white font-semibold text-gray-700"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => { setConfirmModal(null); setActionNote(""); }}
                  disabled={submitting}
                  className="flex-1 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={executeRefundAction}
                  disabled={submitting || (confirmModal.action.includes("REJECT") && !actionNote.trim())}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
                    confirmModal.action.includes("APPROVE") ? "bg-green-600 hover:bg-green-700" :
                    confirmModal.action.includes("REJECT") ? "bg-red-650 hover:bg-red-750" : "bg-amber-500 hover:bg-amber-600"
                  }`}
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
