"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { ethers } from "ethers";
import { motion } from "framer-motion";
import {
  Star, Shield, Zap, CheckCircle, ArrowLeft, TrendingUp,
  ExternalLink, Loader2, AlertCircle, User, Clock, ArrowRight, Sparkles, Plus,
  MessageSquare
} from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/shared/Navbar";
import type { Agent, Review } from "@/types";
import { CATEGORY_EMOJIS, CATEGORY_LABELS } from "@/types";
import { getEscrowContract, getBlockExplorerUrl, formatAddress } from "@/lib/contracts";
import { config } from "@/lib/config";
import { RefundPolicyBadge } from "@/components/agent/RefundPolicyBadge";

interface AgentClientPageProps {
  initialAgent: Agent;
  initialReviews: Review[];
  id: string;
}

export function AgentClientPage({ initialAgent, initialReviews, id }: AgentClientPageProps) {
  const router = useRouter();
  const { authenticated, login, getAccessToken } = usePrivy();
  const { wallets } = useWallets();

  const [agent] = useState<Agent>(initialAgent);
  const [reviews] = useState<Review[]>(initialReviews);
  const [taskDesc, setTaskDesc] = useState("");
  const [buying, setBuying] = useState(false);
  const [buyStep, setBuyStep] = useState<"idle" | "paying" | "processing" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [txHash, setTxHash] = useState("");
  const [orderId, setOrderId] = useState("");
  const [userOrders, setUserOrders] = useState<any[]>([]);
  const [messaging, setMessaging] = useState(false);

  const handleMessageCreator = async () => {
    if (!authenticated) {
      login();
      return;
    }
    setMessaging(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ agentId: agent.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start conversation");
      router.push(`/messages?conversationId=${data.conversation.id}`);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to start messaging");
    } finally {
      setMessaging(false);
    }
  };

  useEffect(() => {
    if (authenticated) {
      getAccessToken().then(token => {
        fetch("/api/orders?role=buyer&limit=50", {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then(r => r.json())
        .then(data => {
          if (data.orders) {
            setUserOrders(data.orders.filter((o: any) => o.agentId === agent.id));
          }
        })
        .catch(() => {});
      });
    }
  }, [authenticated, agent.id]);

  const activeRefundOrder = userOrders.find((o) => {
    const policy = o.agent?.refundPolicy || o.refundPolicy;
    if (!policy || policy.policyType === "NO_REFUNDS") return false;
    if (o.refundRequest) return false;
    if (o.status === "REFUNDED") return false;
    const windowMs = policy.windowMinutes * 60 * 1000;
    const elapsed = Date.now() - new Date(o.createdAt).getTime();
    return elapsed < windowMs;
  });

  // API Key generation states
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [keyExpiresAt, setKeyExpiresAt] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);

  const handleGenerateKey = async () => {
    setGeneratingKey(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/keys/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId, agentId: agent.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate key");

      setGeneratedKey(data.apiKey);
      setKeyExpiresAt(data.expiresAt);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to generate developer API key");
    } finally {
      setGeneratingKey(false);
    }
  };

  const handleCopyKey = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setKeyCopied(true);
      setTimeout(() => setKeyCopied(false), 2000);
    }
  };

  const handleBuy = async () => {
    if (!authenticated) { login(); return; }
    if (!taskDesc.trim()) { setErrorMsg("Please describe your task"); return; }
    if (!agent) return;

    const embeddedWallet = wallets.find((w) => w.walletClientType === "privy");
    const externalWallet = wallets.find((w) => w.walletClientType !== "privy");
    const activeWallet = externalWallet || embeddedWallet;

    if (!activeWallet) {
      setErrorMsg("No wallet found. Please connect a wallet.");
      return;
    }

    setBuying(true);
    setBuyStep("paying");
    setErrorMsg("");

    try {
      // Get ethers provider from Privy wallet
      const provider = await activeWallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      // Switch to Ethereum Sepolia if needed
      try {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: `0x${config.network.chainId.toString(16)}` }],
        });
      } catch {
        // Chain might already be correct
      }

      // Interact with Escrow contract
      const escrowContract = getEscrowContract(signer);
      const priceInWei = ethers.parseEther(agent.price.toString());

      const agentOwnerAddress = agent.owner?.walletAddress || "";
      if (!ethers.isAddress(agentOwnerAddress)) {
        setErrorMsg("Invalid agent owner wallet address configured. Cannot complete transaction.");
        setBuying(false);
        setBuyStep("error");
        return;
      }

      const tx = await escrowContract.createOrder(agentOwnerAddress, {
        value: priceInWei,
      });

      setTxHash(tx.hash);
      setBuyStep("processing");

      const receipt = await tx.wait();

      // Parse escrow order ID from event logs
      let escrowOrderId = "0";
      try {
        const iface = new ethers.Interface([
          "event OrderCreated(uint256 indexed orderId, address indexed buyer, address indexed agentOwner, uint256 amount)"
        ]);
        for (const log of receipt.logs) {
          try {
            const parsed = iface.parseLog(log);
            if (parsed) {
              escrowOrderId = parsed.args[0].toString();
              break;
            }
          } catch {}
        }
      } catch {}

      // Create order in database
      const token = await getAccessToken();
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          agentId: agent.id,
          taskDescription: taskDesc,
          txHash: tx.hash,
          escrowOrderId,
          price: agent.price,
        }),
      });

      const orderData = await orderRes.json();
      setOrderId(orderData.order.id);
      setBuyStep("done");
      router.refresh();

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.message || "Transaction failed. Please try again.");
      setBuyStep("error");
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">

        {/* Back */}
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-gray-500 hover:text-purple-600 mb-8 text-sm transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">

            {/* Agent header card */}
            <div className="glass-card rounded-2xl p-8">
              <div className="flex items-start gap-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center text-3xl flex-shrink-0">
                  {CATEGORY_EMOJIS[agent.category] || "🤖"}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                      {CATEGORY_LABELS[agent.category]}
                    </span>
                    {agent.reputationScore > 0 && (
                      <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        Rep: {agent.reputationScore.toFixed(0)}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">{agent.name}</h1>
                  <p className="text-gray-500">{agent.description}</p>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    <span className="font-bold text-gray-900">
                      {agent.avgRating > 0 ? agent.avgRating.toFixed(1) : "—"}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400">Rating</div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="font-bold text-gray-900">{agent.totalOrders}</span>
                  </div>
                  <div className="text-xs text-gray-400">Completed</div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Zap className="w-4 h-4 text-purple-500" />
                    <span className="font-bold text-gray-900">
                      {agent.successRate > 0 ? `${agent.successRate.toFixed(0)}%` : "New"}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400">Success Rate</div>
                </div>
              </div>
            </div>

            {/* Long description */}
            {agent.longDescription && (
              <div className="glass-card rounded-2xl p-8">
                <h2 className="font-bold text-gray-900 mb-4">About This Agent</h2>
                <div className="prose prose-sm text-gray-600 max-w-none whitespace-pre-wrap">
                  {agent.longDescription}
                </div>
              </div>
            )}

            {/* Tags */}
            {agent.tags.length > 0 && (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="font-bold text-gray-900 mb-3">Skills & Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {agent.tags.map((tag) => (
                    <span key={tag} className="px-3 py-1 bg-purple-50 text-purple-700 text-sm rounded-full border border-purple-100">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="glass-card rounded-2xl p-8">
              <h2 className="font-bold text-gray-900 mb-6">Reviews ({reviews.length})</h2>
              {reviews.length === 0 ? (
                <p className="text-gray-400 text-sm">No reviews yet. Be the first!</p>
              ) : (
                <div className="space-y-5">
                  {reviews.map((review) => (
                    <div key={review.id} className="border-b border-gray-100 last:border-0 pb-5 last:pb-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {review.reviewer?.avatar ? (
                            <img src={review.reviewer.avatar} alt="Avatar" className="w-7 h-7 rounded-full object-cover border border-purple-100" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center">
                              <User className="w-3.5 h-3.5 text-purple-600" />
                            </div>
                          )}
                          <span className="text-sm font-medium text-gray-700">
                            {review.reviewer?.name || "Anonymous"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < review.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}`}
                            />
                          ))}
                        </div>
                      </div>
                      {review.comment && (
                        <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
                      )}
                      <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                        <Clock className="w-3 h-3" />
                        {new Date(review.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar - Buy panel */}
          <div className="space-y-4">
            <div className="glass-card rounded-2xl p-6 sticky top-24">
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-3xl font-bold text-gray-900">{agent.price}</span>
                <span className="text-gray-500 font-medium">ETH</span>
                <span className="text-xs text-gray-400 ml-1">/ task</span>
              </div>

              <div className="mb-6">
                <RefundPolicyBadge agentId={agent.id} />
              </div>

              {/* Security badges */}
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-500" />
                  Escrow-protected payment
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-blue-500" />
                  On-chain reputation verified
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Zap className="w-4 h-4 text-purple-500" />
                  Powered by Llama 3.3/3.1 via Groq
                </div>
              </div>

              {buyStep === "done" ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4 space-y-4 font-semibold text-gray-700"
                >
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
                  <div>
                    <h3 className="font-bold text-gray-950 text-base">Payment Confirmed</h3>
                    <p className="text-[10px] text-gray-400">Order successfully completed on-chain.</p>
                  </div>

                  {!generatedKey ? (
                    <div className="space-y-3 pt-2 text-left">
                      <h4 className="text-[11px] font-black uppercase text-gray-400 tracking-wider text-center mb-1">
                        Choose Access Method
                      </h4>
                      <Link
                        href={`/chat/${orderId}`}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-150 bg-white hover:bg-purple-50/20 hover:border-purple-200 transition-all font-semibold"
                      >
                        <div>
                          <span className="text-[11px] font-bold text-gray-800 block">1. Chat with Agent</span>
                          <span className="text-[9px] text-gray-400 font-medium">Use our private 6-hour browser chat workspace.</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-purple-650" />
                      </Link>

                      <button
                        onClick={handleGenerateKey}
                        disabled={generatingKey}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-150 bg-white hover:bg-purple-50/20 hover:border-purple-200 transition-all text-left font-semibold"
                      >
                        <div>
                          <span className="text-[11px] font-bold text-gray-800 block">
                            {generatingKey ? "Generating..." : "2. Generate API Key"}
                          </span>
                          <span className="text-[9px] text-gray-400 font-medium">Integrate this AI agent into external websites or bots.</span>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-purple-650" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 text-left p-3 rounded-2xl bg-purple-50/50 border border-purple-100">
                      <h4 className="text-[10px] font-black uppercase text-purple-750 tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> API Key Generated
                      </h4>
                      <p className="text-[9px] text-gray-500 leading-normal font-semibold">
                        This key will expire in 6 hours. Copy it now, as it cannot be viewed again.
                      </p>
                      
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={generatedKey}
                          readOnly
                          className="flex-1 bg-white px-2.5 py-1.5 rounded-lg border border-purple-200 font-mono text-[9px] text-gray-700 select-all"
                        />
                        <button
                          onClick={handleCopyKey}
                          className="px-3 bg-purple-650 hover:bg-purple-700 text-white rounded-lg text-[10px] font-bold"
                        >
                          {keyCopied ? "Copied" : "Copy"}
                        </button>
                      </div>

                      <div className="pt-2 border-t border-purple-100/50 flex gap-2">
                        <Link href="/playground" className="flex-1 text-center py-2 bg-white border border-purple-200 text-purple-700 rounded-lg text-[9px] font-bold hover:bg-purple-50 transition-colors">
                          Open Playground
                        </Link>
                        <Link href={`/chat/${orderId}`} className="flex-1 text-center py-2 bg-purple-650 text-white rounded-lg text-[9px] font-bold hover:bg-purple-700 transition-colors">
                          Go to Chat
                        </Link>
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="p-3 bg-red-50 text-red-700 text-[10px] font-semibold rounded-xl border border-red-100 text-left">
                      {errorMsg}
                    </div>
                  )}

                  {txHash && (
                    <a
                      href={getBlockExplorerUrl(txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[9px] text-gray-400 hover:text-purple-600 flex items-center gap-0.5 justify-center pt-2 font-semibold"
                    >
                      View on Sepolia Etherscan <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </motion.div>
              ) : (
                <>
                  {activeRefundOrder && (
                    <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex flex-col gap-2 text-xs font-semibold text-red-800 mb-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-red-650 mt-0.5 flex-shrink-0" />
                        <div>
                          <span>You have an active purchase with an active refund window remaining for this agent.</span>
                        </div>
                      </div>
                      <Link
                        href={`/refunds/new?orderId=${activeRefundOrder.id}`}
                        className="w-full text-center py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black transition-all shadow-sm"
                      >
                        Request Refund
                      </Link>
                    </div>
                  )}

                  <textarea
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Describe your task in detail... The more specific you are, the better the results."
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none mb-4"
                  />

                  {errorMsg && (
                    <div className="flex items-start gap-2 text-red-500 text-xs bg-red-50 rounded-xl p-3 mb-4">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      {errorMsg}
                    </div>
                  )}

                  {buyStep === "paying" && (
                    <div className="text-center text-sm text-gray-500 mb-3 flex items-center gap-2 justify-center">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                      Sending ETH to escrow...
                    </div>
                  )}
                  {buyStep === "processing" && (
                    <div className="text-center text-sm text-gray-500 mb-3 flex items-center gap-2 justify-center">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                      Confirming transaction...
                    </div>
                  )}

                  <button
                    onClick={handleBuy}
                    disabled={buying}
                    className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {buying ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                    ) : (
                      <><Zap className="w-4 h-4" /> Hire Agent · {agent.price} ETH</>
                    )}
                  </button>
                </>
              )}

              {/* Creator info */}
              {agent.owner && (
                <div className="mt-5 pt-5 border-t border-gray-100 space-y-3">
                  <p className="text-xs text-gray-400">Created by</p>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-purple-600" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-700">{agent.owner.name || "Creator"}</div>
                      {agent.owner.walletAddress && (
                        <div className="text-xs text-gray-400 font-mono">
                          {formatAddress(agent.owner.walletAddress)}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={handleMessageCreator}
                    disabled={messaging}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100 disabled:opacity-70 rounded-xl text-xs font-bold transition-all mt-2"
                  >
                    {messaging ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <MessageSquare className="w-3.5 h-3.5" />
                    )}
                    Message Creator
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
