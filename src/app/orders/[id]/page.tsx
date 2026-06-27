"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { ethers } from "ethers";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, CheckCircle, Loader2, Star, ExternalLink,
  Copy, Shield, Zap, AlertCircle, RefreshCw, Clock
} from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/shared/Navbar";
import type { Order } from "@/types";
import { getEscrowContract, getBlockExplorerUrl } from "@/lib/contracts";
import { config } from "@/lib/config";

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { getAccessToken } = usePrivy();
  const { wallets } = useWallets();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [releasing, setReleasing] = useState(false);
  const [reexecuting, setReexecuting] = useState(false);

  // Review state
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);

  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setOrder(data.order);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReleasePayment = async () => {
    if (!order) return;
    const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
    if (!activeWallet) { setError("No wallet connected"); return; }

    setReleasing(true);
    setError("");
    try {
      const provider = await activeWallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${config.network.chainId.toString(16)}` }],
      });

      const escrow = getEscrowContract(signer);
      const tx = await escrow.releasePayment(order.escrowOrderId);
      await tx.wait();

      const token = await getAccessToken();
      await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "release", txHash: tx.hash }),
      });

      await fetchOrder();
      setShowReview(true);
    } catch (err: any) {
      setError(err?.message || "Failed to release payment");
    } finally {
      setReleasing(false);
    }
  };

  const handleReexecute = async () => {
    if (!order) return;
    setReexecuting(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/ai/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (data.order) {
        setOrder((prev) => prev ? { ...prev, result: data.result, status: data.order.status } : prev);
      }
    } catch (err) {
      setError("Re-execution failed");
    } finally {
      setReexecuting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!order || rating === 0) return;
    setSubmittingReview(true);
    try {
      const token = await getAccessToken();
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderId: order.id, rating, comment }),
      });
      setReviewDone(true);
      setShowReview(false);
      await fetchOrder();
    } catch (err) {
      setError("Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const copyResult = () => {
    if (order?.result) {
      navigator.clipboard.writeText(order.result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center pt-32">
          <p className="text-gray-500">Order not found</p>
          <Link href="/orders" className="text-purple-600 mt-4 inline-block">← Back to Orders</Link>
        </div>
      </div>
    );
  }

  const statusColor: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
    PROCESSING: "bg-blue-100 text-blue-700 border-blue-200",
    COMPLETED: "bg-green-100 text-green-700 border-green-200",
    DISPUTED: "bg-orange-100 text-orange-700 border-orange-200",
    REFUNDED: "bg-gray-100 text-gray-600 border-gray-200",
  };

  const policy = order.agent?.refundPolicy;
  const isRefundActive = order.status !== "REFUNDED" &&
                         !order.refundRequest &&
                         policy &&
                         policy.policyType !== "NO_REFUNDS" &&
                         (Date.now() - new Date(order.createdAt).getTime()) < (policy.windowMinutes * 60 * 1000);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">

        <Link href="/orders" className="inline-flex items-center gap-2 text-gray-500 hover:text-purple-600 mb-8 text-sm transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>

        {/* Order header */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{order.agent?.name}</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Order #{order.id.slice(-8).toUpperCase()}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusColor[order.status] || "bg-gray-100 text-gray-600"}`}>
              {order.status}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
            <div>
              <p className="text-xs text-gray-400 mb-1">Amount</p>
              <p className="font-semibold text-gray-900">{order.price} ETH</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Created</p>
              <p className="font-medium text-gray-700 text-sm">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Network</p>
              <p className="font-medium text-gray-700 text-sm">Ethereum Sepolia</p>
            </div>
            {order.escrowTxHash && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Escrow Tx</p>
                <a
                  href={getBlockExplorerUrl(order.escrowTxHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-600 text-sm flex items-center gap-1 hover:underline"
                >
                  View <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Task */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <h2 className="font-bold text-gray-900 mb-3">Task Description</h2>
          <p className="text-gray-600 text-sm leading-relaxed">{order.taskDescription}</p>
        </div>

        {/* AI Result */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-500" /> AI Output
            </h2>
            {order.result && (
              <button
                onClick={copyResult}
                className="text-xs text-gray-500 hover:text-purple-600 flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? "Copied!" : "Copy"}
              </button>
            )}
          </div>

          {order.status === "PROCESSING" || (!order.result && order.status === "PENDING") ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
              <p className="text-gray-500 text-sm">Llama 3.3 is working on your task...</p>
              <button
                onClick={handleReexecute}
                disabled={reexecuting}
                className="text-xs text-purple-600 flex items-center gap-1 mt-2"
              >
                <RefreshCw className="w-3 h-3" /> Retry execution
              </button>
            </div>
          ) : order.result ? (
            <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-mono max-h-[500px] overflow-y-auto border border-gray-100">
              {order.result}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm">
              No output yet.
              <button onClick={handleReexecute} disabled={reexecuting} className="ml-2 text-purple-600">
                {reexecuting ? "Running..." : "Execute now"}
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        {error && (
          <div className="flex items-start gap-2 text-red-500 bg-red-50 rounded-xl p-4 text-sm mb-4">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            {error}
          </div>
        )}

        {order.status === "COMPLETED" && !order.review && !reviewDone && (
          <div className="glass-card rounded-2xl p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Leave a Review</h2>
              <button onClick={() => setShowReview(!showReview)} className="text-sm text-purple-600">
                {showReview ? "Hide" : "Write review"}
              </button>
            </div>
            <AnimatePresence>
              {showReview && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2 mb-4">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)}>
                        <Star className={`w-7 h-7 transition-colors ${n <= rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you think of this agent's work?"
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none mb-3"
                  />
                  <button
                    onClick={handleSubmitReview}
                    disabled={submittingReview || rating === 0}
                    className="btn-primary flex items-center gap-2 disabled:opacity-60"
                  >
                    {submittingReview ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : "Submit Review"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {order.review && (
          <div className="glass-card rounded-2xl p-6 mb-6 bg-green-50/50 border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="font-medium text-green-800 text-sm">Review Submitted</span>
            </div>
            <div className="flex gap-1 mb-2">
              {[1,2,3,4,5].map(n => (
                <Star key={n} className={`w-4 h-4 ${n <= order.review!.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}`} />
              ))}
            </div>
            {order.review.comment && <p className="text-sm text-gray-600">{order.review.comment}</p>}
          </div>
        )}

        {isRefundActive && (
          <div className="glass-card rounded-2xl p-6 mb-6 bg-red-50/10 border border-red-200">
            <div className="flex items-start gap-3 mb-5">
              <Shield className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <h3 className="font-semibold text-gray-900">Request a Refund</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Unsatisfied with the output? Submit a refund request before the window expires.
                </p>
                {policy && (
                  <p className="text-[10px] text-gray-400 font-semibold mt-1">
                    Refund Window: {policy.windowMinutes >= 60 ? `${policy.windowMinutes / 60} hours` : `${policy.windowMinutes} minutes`} ({policy.refundPercentage}% back)
                  </p>
                )}
              </div>
            </div>
            <Link
              href={`/refunds/new?orderId=${order.id}`}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black transition-all inline-block text-center"
            >
              Request Refund
            </Link>
          </div>
        )}

        {order.status === "COMPLETED" && order.escrowOrderId && !order.releaseTxHash && (
          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-start gap-3 mb-5">
              <Shield className="w-5 h-5 text-green-500 mt-0.5" />
              <div>
                <h3 className="font-semibold text-gray-900">Release Payment</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Satisfied with the result? Release the escrowed ETH to the agent creator.
                </p>
              </div>
            </div>
            <button
              onClick={handleReleasePayment}
              disabled={releasing}
              className="btn-primary flex items-center gap-2 disabled:opacity-70"
            >
              {releasing ? <><Loader2 className="w-4 h-4 animate-spin" /> Releasing...</> : <><CheckCircle className="w-4 h-4" /> Release {order.price} ETH</>}
            </button>
          </div>
        )}

        {order.releaseTxHash && (
          <div className="text-center pt-4">
            <a
              href={getBlockExplorerUrl(order.releaseTxHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-purple-600 flex items-center gap-1 justify-center"
            >
              Payment released on-chain <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
