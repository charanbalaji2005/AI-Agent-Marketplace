"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { motion, AnimatePresence } from "framer-motion";
import {
  RefreshCw, Shield, Clock, CheckCircle, XCircle, AlertCircle,
  ExternalLink, Download, ChevronRight, Loader2, X, Receipt, Wallet
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import Link from "next/link";

const STATUS_META: Record<string, { label: string; color: string; icon: any }> = {
  PENDING:         { label: "Pending",            color: "text-gray-600 bg-gray-100",    icon: Clock },
  WAITING_CREATOR: { label: "Waiting for Creator", color: "text-amber-700 bg-amber-50",  icon: Clock },
  WAITING_BUYER:   { label: "Info Requested",      color: "text-blue-700 bg-blue-50",    icon: AlertCircle },
  APPROVED:        { label: "Approved",            color: "text-green-700 bg-green-50",  icon: CheckCircle },
  REJECTED:        { label: "Rejected",            color: "text-red-700 bg-red-50",      icon: XCircle },
  ESCALATED:       { label: "Escalated",           color: "text-purple-700 bg-purple-50",icon: AlertCircle },
  COMPLETED:       { label: "Completed",           color: "text-green-700 bg-green-100", icon: CheckCircle },
  EXPIRED:         { label: "Expired",             color: "text-gray-500 bg-gray-100",   icon: Clock },
  CANCELLED:       { label: "Cancelled",           color: "text-gray-500 bg-gray-100",   icon: XCircle },
};

export default function RefundsPage() {
  const { authenticated, login, getAccessToken } = usePrivy();
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleTab, setRoleTab] = useState<"buyer" | "creator">("buyer");
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  useEffect(() => {
    if (authenticated) {
      fetchRefunds();
    } else {
      setLoading(false);
    }
  }, [authenticated, roleTab]);

  const fetchRefunds = async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/refunds?role=${roleTab}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRefunds(data.refunds || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Shield className="w-12 h-12 text-gray-300" />
          <p className="text-gray-600 font-semibold">Connect your wallet to view refund history</p>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 pt-24 pb-16">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900">Refund Center</h1>
            <p className="text-xs text-gray-500 mt-1">Track and manage refund requests across your purchases and creator listings.</p>
          </div>
          <button
            onClick={fetchRefunds}
            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 shadow-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-gray-200 mb-6 gap-6 text-sm font-bold">
          <button
            onClick={() => setRoleTab("buyer")}
            className={`pb-3 transition-all border-b-2 -mb-[2px] ${
              roleTab === "buyer"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            Submitted Requests (Buyer)
          </button>
          <button
            onClick={() => setRoleTab("creator")}
            className={`pb-3 transition-all border-b-2 -mb-[2px] ${
              roleTab === "creator"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            Received Requests (Creator)
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : refunds.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-150 shadow-sm">
            <Shield className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-400">No refund requests found</p>
            <p className="text-xs text-gray-400 mt-1">Refund logs will appear here once submitted.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {refunds.map((r) => {
              const statusMeta = STATUS_META[r.status] || STATUS_META["PENDING"];
              const StatusIcon = statusMeta.icon;
              const agentName = r.order?.agent?.name || "Unknown Agent";
              const buyerName = r.order?.buyer?.name || "Anonymous";
              const formattedDate = new Date(r.createdAt).toLocaleDateString();
              const amount = r.refundAmount || 0;

              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Category Emoji */}
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-2xl flex-shrink-0">
                      {r.order?.agent?.category === "RESEARCH" ? "🔍"
                        : r.order?.agent?.category === "MARKETING" ? "📢"
                        : r.order?.agent?.category === "CODING" ? "💻"
                        : "🤖"}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="text-sm font-black text-gray-900 truncate">
                          {agentName}
                        </h3>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${statusMeta.color}`}>
                          <StatusIcon className="w-2.5 h-2.5" />
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-400 font-semibold">
                        <span>Order #{r.orderId?.slice(-8).toUpperCase()}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>Date: {formattedDate}</span>
                        <span className="hidden sm:inline">·</span>
                        <span className="font-bold text-purple-650">{amount.toFixed(4)} ETH</span>
                        {r.buyerWallet && (
                          <>
                            <span className="hidden sm:inline">·</span>
                            <span className="font-mono" title={r.buyerWallet}>
                              Wallet: {r.buyerWallet.slice(0, 6)}...{r.buyerWallet.slice(-4)}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Reasons & Note displays */}
                      <div className="mt-2 space-y-1 text-[10px] text-gray-500 font-medium">
                        <p><span className="font-bold text-gray-700">Reason:</span> {r.reason.replace("_", " ")}</p>
                        {r.comments && (
                          <p className="line-clamp-1 italic">Comments: "{r.comments}"</p>
                        )}
                        {r.creatorDecision && (
                          <p><span className="font-bold text-gray-700">Creator Decision:</span> {r.creatorDecision} {r.creatorNote && `("${r.creatorNote}")`}</p>
                        )}
                        {r.adminDecision && (
                          <p><span className="font-bold text-red-750">Admin Override:</span> {r.adminDecision} {r.adminNote && `("${r.adminNote}")`}</p>
                        )}
                        {r.resolvedAt && (
                          <p className="text-[9px] text-gray-400">Resolved On: {new Date(r.resolvedAt).toLocaleString()}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                    {/* Receipt Display */}
                    {(r.status === "APPROVED" || r.status === "COMPLETED") && (
                      <button
                        onClick={() => setSelectedReceipt(r)}
                        className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500 hover:text-purple-600 transition-colors"
                        title="Download Receipt"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {r.txHash && (
                      <a
                        href={`https://sepolia.basescan.org/tx/${r.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-400 hover:text-purple-600 transition-colors"
                        title="View on Explorer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    
                    <Link
                      href={`/refunds/${r.id}`}
                      className="flex items-center gap-1 px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-[10px] font-black transition-colors"
                    >
                      Manage <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      <AnimatePresence>
        {selectedReceipt && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 border border-gray-100 relative">
              <button onClick={() => setSelectedReceipt(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-150 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>

              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                <Receipt className="w-6 h-6 text-red-600" />
                <div>
                  <h3 className="font-black text-gray-900 text-base">Refund Receipt</h3>
                  <p className="text-[9px] text-gray-400">Transaction refund document by AgentBazaar</p>
                </div>
              </div>

              <div className="space-y-4 text-xs font-semibold text-gray-600">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Order ID:</span>
                  <span className="font-mono text-gray-900">{selectedReceipt.orderId}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Agent Name:</span>
                  <span className="text-gray-900">{selectedReceipt.order?.agent?.name || "Unknown Agent"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Refund Destination:</span>
                  <span className="font-mono text-gray-900 truncate max-w-[200px]" title={selectedReceipt.buyerWallet}>
                    {selectedReceipt.buyerWallet || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Reason:</span>
                  <span className="text-gray-900">{selectedReceipt.reason.replace("_", " ")}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-400">Resolution Date:</span>
                  <span className="text-gray-900">{selectedReceipt.resolvedAt ? new Date(selectedReceipt.resolvedAt).toLocaleString() : "N/A"}</span>
                </div>
                {selectedReceipt.txHash && (
                  <div className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">Refund Tx Hash:</span>
                    <span className="font-mono text-gray-900 text-[10px] truncate max-w-[200px]" title={selectedReceipt.txHash}>
                      {selectedReceipt.txHash}
                    </span>
                  </div>
                )}
                
                <div className="p-4 bg-red-50/50 rounded-2xl flex items-center justify-between border border-red-100 mt-2">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-red-600" />
                    <span className="text-red-950 font-black">Amount Refunded:</span>
                  </div>
                  <span className="text-red-600 font-black text-base">{selectedReceipt.refundAmount?.toFixed(4)} ETH</span>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button onClick={() => window.print()} className="flex-1 btn-primary py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-red-100 bg-red-650 hover:bg-red-755 border-none">
                  <Download className="w-3.5 h-3.5" /> Print / Save PDF
                </button>
                <button onClick={() => setSelectedReceipt(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors font-bold text-xs">
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
