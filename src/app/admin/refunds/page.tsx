"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, RefreshCw, CheckCircle, XCircle, AlertCircle,
  Loader2, ExternalLink, Wallet, Search, Filter
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import Link from "next/link";

const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING:         { label: "Pending",            color: "text-gray-600 bg-gray-100" },
  WAITING_CREATOR: { label: "Waiting Creator",    color: "text-amber-700 bg-amber-50" },
  WAITING_BUYER:   { label: "Waiting Buyer",      color: "text-blue-700 bg-blue-50" },
  APPROVED:        { label: "Approved",           color: "text-green-700 bg-green-50" },
  REJECTED:        { label: "Rejected",           color: "text-red-700 bg-red-50" },
  ESCALATED:       { label: "Escalated",          color: "text-purple-700 bg-purple-50" },
  COMPLETED:       { label: "Completed",          color: "text-green-700 bg-green-100" },
  EXPIRED:         { label: "Expired",            color: "text-gray-500 bg-gray-100" },
  CANCELLED:       { label: "Cancelled",          color: "text-gray-500 bg-gray-100" },
};

export default function AdminRefundsPage() {
  const { authenticated, getAccessToken } = usePrivy();
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modal, setModal] = useState<{ id: string; action: string } | null>(null);
  const [note, setNote] = useState("");
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (authenticated) fetchAll();
    else setLoading(false);
  }, [authenticated]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      // Admin fetches all refunds via creator=all or special admin endpoint
      const res = await fetch("/api/admin/refunds", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRefunds(data.refunds || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleAction = async () => {
    if (!modal) return;
    setActing(true);
    try {
      const token = await getAccessToken();
      const action = modal.action === "ADMIN_APPROVE" ? "ADMIN_OVERRIDE_APPROVE" : "ADMIN_OVERRIDE_REJECT";
      const res = await fetch(`/api/refunds/${modal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, note }),
      });
      if (res.ok) {
        setModal(null);
        setNote("");
        fetchAll();
      }
    } catch (err) { console.error(err); }
    finally { setActing(false); }
  };

  const filtered = refunds.filter((r) => {
    const matchSearch =
      r.id.includes(search) ||
      r.order?.agent?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.order?.buyer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.buyerWallet?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
              <Shield className="w-6 h-6 text-purple-600" />
              Refund Oversight
            </h1>
            <p className="text-xs text-gray-500 mt-1">Admin view — all platform refund requests</p>
          </div>
          <button onClick={fetchAll} className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50">
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-48">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, agent, buyer..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["ALL", "WAITING_CREATOR", "APPROVED", "REJECTED", "ESCALATED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-2 rounded-xl text-[9px] font-black border transition-all ${
                  statusFilter === s
                    ? "bg-purple-600 text-white border-purple-600"
                    : "bg-white text-gray-600 border-gray-200 hover:border-purple-300"
                }`}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Requests", value: refunds.length, color: "text-gray-900" },
            { label: "Pending", value: refunds.filter((r) => r.status === "WAITING_CREATOR").length, color: "text-amber-600" },
            { label: "Approved", value: refunds.filter((r) => r.status === "APPROVED").length, color: "text-green-600" },
            { label: "Rejected", value: refunds.filter((r) => r.status === "REJECTED").length, color: "text-red-600" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
              <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
              <div className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
            <Shield className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-sm font-bold text-gray-400">No refund requests found</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-100 text-[9px] font-black text-gray-400 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-4">Buyer</th>
                    <th className="px-5 py-4">Agent</th>
                    <th className="px-5 py-4">Wallet</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Reason</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((r) => {
                    const meta = STATUS_META[r.status] || STATUS_META["PENDING"];
                    return (
                      <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-[10px] font-black text-purple-700 flex-shrink-0">
                              {(r.order?.buyer?.name || "A")[0]}
                            </div>
                            <span className="font-bold text-gray-800">{r.order?.buyer?.name || "Anon"}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-gray-700">{r.order?.agent?.name || "—"}</td>
                        <td className="px-5 py-4 font-mono text-gray-400 text-[10px]">
                          {r.buyerWallet ? `${r.buyerWallet.slice(0, 8)}...${r.buyerWallet.slice(-4)}` : "—"}
                        </td>
                        <td className="px-5 py-4 font-black text-purple-700">
                          {r.refundAmount?.toFixed(4) || "—"} ETH
                        </td>
                        <td className="px-5 py-4 text-gray-500">
                          {r.reason.replace(/_/g, " ")}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[8px] font-black ${meta.color}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-gray-400">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center gap-1.5 justify-end">
                            {r.txHash && (
                              <a href={`https://sepolia.basescan.org/tx/${r.txHash}`} target="_blank" rel="noopener noreferrer"
                                className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-400">
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {!["APPROVED", "REJECTED", "COMPLETED", "CANCELLED"].includes(r.status) && (
                              <>
                                <button
                                  onClick={() => { setModal({ id: r.id, action: "ADMIN_APPROVE" }); setNote(""); }}
                                  className="px-2.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-[9px] font-black flex items-center gap-1"
                                >
                                  <CheckCircle className="w-3 h-3" /> Override Approve
                                </button>
                                <button
                                  onClick={() => { setModal({ id: r.id, action: "ADMIN_REJECT" }); setNote(""); }}
                                  className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[9px] font-black flex items-center gap-1"
                                >
                                  <XCircle className="w-3 h-3" /> Override Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Admin Action Modal */}
      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 max-w-sm w-full space-y-4"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                modal.action === "ADMIN_APPROVE" ? "bg-green-100" : "bg-red-100"
              }`}>
                {modal.action === "ADMIN_APPROVE"
                  ? <CheckCircle className="w-5 h-5 text-green-600" />
                  : <XCircle className="w-5 h-5 text-red-600" />}
              </div>
              <h3 className="text-sm font-black text-gray-900">
                Admin {modal.action === "ADMIN_APPROVE" ? "Override Approval" : "Override Rejection"}
              </h3>
              <p className="text-[10px] text-gray-500">
                This admin action will override the creator's decision. It will be logged to the audit trail.
              </p>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Admin note (required)..."
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              />
              <div className="flex gap-2">
                <button onClick={() => setModal(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-xs font-bold">
                  Cancel
                </button>
                <button
                  onClick={handleAction}
                  disabled={acting || !note.trim()}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white disabled:opacity-60 flex items-center justify-center gap-1 ${
                    modal.action === "ADMIN_APPROVE" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {acting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Admin Action
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
