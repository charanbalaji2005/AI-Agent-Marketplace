"use client";

import { useState, useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ethers } from "ethers";
import {
  ShieldAlert, Shield, Users, BarChart2, ShoppingCart, Zap,
  AlertTriangle, Settings, RefreshCw, X, Check, Trash2, ArrowLeft,
  FileText, HelpCircle, UserCheck, Eye, Loader2, Globe
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { getEscrowContract, getBlockExplorerUrl } from "@/lib/contracts";
import { config } from "@/lib/config";
import Loading from "@/app/loading";

type AdminTab = "overview" | "users" | "agents" | "orders" | "refunds" | "logs";

export default function AdminPortalPage() {
  const { authenticated, login, getAccessToken, user } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
  const walletAddress = user?.wallet?.address || activeWallet?.address;

  useEffect(() => {
    if (authenticated) {
      fetchAdminData();
    } else {
      setLoading(false);
    }
  }, [authenticated]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError("");
      const token = await getAccessToken();
      const res = await fetch("/api/admin/data", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 403) {
          throw new Error("Access Denied: Wallet is not an authorized administrator.");
        }
        throw new Error("Failed to load admin dataset");
      }

      const adminData = await res.json();
      setData(adminData);
    } catch (err: any) {
      setError(err.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  const handleRefundAction = async (refund: any, approve: boolean) => {
    setProcessingAction(refund.id);
    setError("");
    setSuccess("");

    try {
      const token = await getAccessToken();
      let txHash = "";

      if (approve) {
        // Trigger on-chain refundPayment transaction in MetaMask
        if (!activeWallet) throw new Error("No wallet connected for contract execution");
        const provider = await activeWallet.getEthereumProvider();
        const ethersProvider = new ethers.BrowserProvider(provider);
        const signer = await ethersProvider.getSigner();

        // Switch to the correct network
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: `0x${config.network.chainId.toString(16)}` }],
        });

        const escrow = getEscrowContract(signer);
        const tx = await escrow.refundPayment(refund.order.escrowOrderId);
        await tx.wait();
        txHash = tx.hash;
      }

      const res = await fetch("/api/admin/refunds/action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          refundRequestId: refund.id,
          action: approve ? "APPROVE" : "REJECT",
          txHash,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to resolve refund request");
      }

      setSuccess(approve ? "Refund approved and transaction executed!" : "Refund dispute rejected.");
      await fetchAdminData();
    } catch (err: any) {
      setError(err.message || "Refund execution failed");
    } finally {
      setProcessingAction(null);
    }
  };

  const handleToggleAgentStatus = async (agentId: string, currentStatus: string) => {
    setProcessingAction(agentId);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE",
        }),
      });

      if (!res.ok) throw new Error("Failed to toggle agent status");
      await fetchAdminData();
    } catch (err: any) {
      setError(err.message || "Failed to update agent");
    } finally {
      setProcessingAction(null);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <ShieldAlert className="w-12 h-12 text-red-500 mb-2 animate-bounce" />
          <h2 className="text-xl font-semibold text-gray-700">Admin Authentication Required</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  const adminWallet = process.env.NEXT_PUBLIC_ADMIN_WALLET || "0xEdCC8975e1176126e3af1441C69a539589E6055A";
  const isAuthorized = walletAddress && walletAddress.toLowerCase() === adminWallet.toLowerCase();

  if (loading) {
    return <Loading />;
  }

  if (!isAuthorized || error.includes("Access Denied")) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 max-w-md mx-auto px-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-2 animate-bounce" />
          <h2 className="text-2xl font-black text-gray-900 font-sans">Unauthorized Access</h2>
          <p className="text-gray-500 text-xs leading-relaxed">
            Your connected wallet address (**{walletAddress}**) is not registered as an administrator. 
            Access is strictly restricted to the platform owner.
          </p>
          <button onClick={() => router.push("/dashboard")} className="btn-primary py-2.5 px-6 font-bold flex items-center gap-1.5 mt-2">
            <ArrowLeft className="w-4 h-4" /> Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const stats = data?.stats || { totalUsers: 0, totalCreators: 0, totalAgents: 0, totalOrders: 0, escrowBalance: 0 };

  return (
    <div className="min-h-screen bg-gray-50/50 flex">
      <Navbar />

      {/* Admin Sidebar Navigation */}
      <div className="w-64 bg-white border-r border-gray-150 pt-20 pb-10 flex flex-col justify-between hidden md:flex">
        <div className="px-4 space-y-6">
          <div className="flex items-center gap-2 px-3 py-2 text-purple-750 font-black text-sm">
            <Shield className="w-5 h-5" />
            Admin Management
          </div>

          <div className="space-y-1.5 text-xs font-semibold text-gray-500">
            {[
              { id: "overview", label: "Overview Stats", icon: BarChart2 },
              { id: "users", label: "Users & Creators", icon: Users },
              { id: "agents", label: "Marketplace Agents", icon: Globe },
              { id: "orders", label: "Orders & Escrow", icon: ShoppingCart },
              { id: "refunds", label: "Refund Disputes", icon: AlertTriangle },
              { id: "logs", label: "System Audit Logs", icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setActiveTab(tab.id as AdminTab);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  activeTab === tab.id
                    ? "bg-purple-50 text-purple-650"
                    : "hover:bg-gray-50 hover:text-gray-700"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4">
          <Link href="/dashboard" className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700 font-bold text-xs rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" /> Exit Portal
          </Link>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 min-w-0 pt-20 p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-8">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div>
              <h1 className="text-2xl font-black text-gray-900 capitalize">{activeTab} Panel</h1>
              <p className="text-[10px] text-gray-400 font-bold tracking-wider uppercase">Administrative Control Center</p>
            </div>
            <button onClick={fetchAdminData} className="p-2.5 border border-gray-200 bg-white hover:bg-gray-50 rounded-xl transition-colors shadow-sm">
              <RefreshCw className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Success / Error Alerts */}
          {error && (
            <div className="p-4 bg-red-50 text-red-700 text-xs font-semibold rounded-2xl border border-red-100 flex items-start gap-2 animate-shake">
              <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-50 text-green-700 text-xs font-semibold rounded-2xl border border-green-100 flex items-start gap-2 animate-bounce">
              <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Tab 1: Overview */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              
              {/* Metric grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-blue-600 bg-blue-100" },
                  { label: "Total Creators", value: stats.totalCreators, icon: UserCheck, color: "text-green-600 bg-green-100" },
                  { label: "Listed Agents", value: stats.totalAgents, icon: Globe, color: "text-purple-600 bg-purple-100" },
                  { label: "Escrow Held", value: `${stats.escrowBalance.toFixed(4)} ETH`, icon: Zap, color: "text-yellow-600 bg-yellow-100" },
                ].map((stat) => (
                  <div key={stat.label} className="glass-card bg-white rounded-3xl p-5 border border-white shadow-sm">
                    <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
                      <stat.icon className="w-4 h-4" />
                    </div>
                    <div className="text-2xl font-black text-gray-900">{stat.value}</div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1 block">{stat.label}</span>
                  </div>
                ))}
              </div>

              {/* Quick disputes glance */}
              <div className="glass-card rounded-3xl bg-white border border-white p-6 shadow-sm">
                <h3 className="font-black text-gray-900 text-sm mb-4">Refund Disputes In Escrow ({data?.refundRequests?.filter((r: any) => r.status === "PENDING").length || 0})</h3>
                {data?.refundRequests?.filter((r: any) => r.status === "PENDING").length === 0 ? (
                  <p className="text-xs text-gray-400 font-semibold">No pending disputes raised.</p>
                ) : (
                  <div className="space-y-3">
                    {data?.refundRequests
                      ?.filter((r: any) => r.status === "PENDING")
                      .slice(0, 3)
                      .map((refund: any) => (
                        <div key={refund.id} className="flex justify-between items-center p-4 bg-gray-50 border border-gray-100 rounded-2xl text-xs font-semibold">
                          <div>
                            <span className="font-bold text-gray-900">{refund.order.agent.name}</span>
                            <span className="text-gray-400 block text-[10px] mt-0.5">Reason: {refund.reason}</span>
                          </div>
                          <button onClick={() => setActiveTab("refunds")} className="text-xs font-bold text-purple-650 hover:underline">
                            Review Dispute
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Users List */}
          {activeTab === "users" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              {data?.users?.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">No registered users found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">User ID</th>
                        <th className="px-6 py-4">Name / Email</th>
                        <th className="px-6 py-4">Wallet Address</th>
                        <th className="px-6 py-4">Platform Role</th>
                        <th className="px-6 py-4">Registration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {data?.users?.map((u: any) => (
                        <tr key={u.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-[10px] text-gray-400">{u.id}</td>
                          <td className="px-6 py-4">
                            <span className="font-bold text-gray-900 block">{u.name || "Anonymous"}</span>
                            <span className="text-gray-400 text-[10px]">{u.email || "No Email"}</span>
                          </td>
                          <td className="px-6 py-4 font-mono text-[10px]">{u.walletAddress || "N/A"}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              u.role === "ADMIN" ? "bg-purple-50 text-purple-700 border border-purple-100" :
                              u.role === "CREATOR" ? "bg-green-50 text-green-700 border border-green-100" :
                              "bg-gray-50 text-gray-500 border border-gray-100"
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-6 py-4">{new Date(u.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Listed Agents */}
          {activeTab === "agents" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              {data?.agents?.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">No listed agents found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Agent Name</th>
                        <th className="px-6 py-4">Creator</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Price</th>
                        <th className="px-6 py-4 text-right">Visibility Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {data?.agents?.map((a: any) => (
                        <tr key={a.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-bold text-gray-900 block">{a.name}</span>
                            <span className="text-gray-400 text-[10px] truncate max-w-[150px] block">Prompt: {a.prompt.slice(0, 30)}...</span>
                          </td>
                          <td className="px-6 py-4 font-bold text-gray-800">{a.owner.name || "AdminFallback"}</td>
                          <td className="px-6 py-4 text-[10px] uppercase font-black text-purple-650">{a.category}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              a.status === "ACTIVE" ? "bg-green-50 text-green-700 border border-green-100" :
                              "bg-red-50 text-red-700 border border-red-100"
                            }`}>
                              {a.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold">{a.price.toFixed(4)} ETH</td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleToggleAgentStatus(a.id, a.status)}
                              disabled={processingAction === a.id}
                              className={`p-2 py-1 rounded-xl text-xs font-bold transition-all border ${
                                a.status === "ACTIVE"
                                  ? "bg-red-50 hover:bg-red-100 border-red-200 text-red-700"
                                  : "bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                              }`}
                            >
                              {processingAction === a.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : a.status === "ACTIVE" ? (
                                "Deactivate"
                              ) : (
                                "Activate"
                              )}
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

          {/* Tab 4: Escrow Orders */}
          {activeTab === "orders" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              {data?.orders?.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">No orders created yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Order ID</th>
                        <th className="px-6 py-4">Buyer Address</th>
                        <th className="px-6 py-4">Agent Name</th>
                        <th className="px-6 py-4">Escrow Status</th>
                        <th className="px-6 py-4">Price</th>
                        <th className="px-6 py-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {data?.orders?.map((o: any) => (
                        <tr key={o.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-[10px] text-gray-400">{o.id}</td>
                          <td className="px-6 py-4 font-mono text-[10px]">{o.buyer.walletAddress || "N/A"}</td>
                          <td className="px-6 py-4 font-bold text-gray-900">{o.agent.name}</td>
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
                          <td className="px-6 py-4 font-bold text-purple-650">{o.price.toFixed(4)} ETH</td>
                          <td className="px-6 py-4">{new Date(o.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 5: Refund Requests (Disputes Resolver) */}
          {activeTab === "refunds" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              {data?.refundRequests?.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">No refund request logs found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Agent & Buyer</th>
                        <th className="px-6 py-4">Reason</th>
                        <th className="px-6 py-4">Evidence</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Escrow Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {data?.refundRequests?.map((refund: any) => (
                        <tr key={refund.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-bold text-gray-900 block">{refund.order.agent.name}</span>
                            <span className="text-gray-400 text-[10px] font-mono">{refund.order.buyer.walletAddress?.slice(0, 10)}...</span>
                          </td>
                          <td className="px-6 py-4 font-black uppercase text-red-600 text-[10px]">{refund.reason}</td>
                          <td className="px-6 py-4 text-xs font-semibold leading-relaxed max-w-[200px] truncate" title={refund.evidence}>
                            "{refund.evidence}"
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              refund.status === "APPROVED" ? "bg-green-50 text-green-700 border border-green-100" :
                              refund.status === "REJECTED" ? "bg-red-50 text-red-700 border border-red-100" :
                              "bg-yellow-50 text-yellow-700 border border-yellow-100"
                            }`}>
                              {refund.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {refund.status === "PENDING" ? (
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={() => handleRefundAction(refund, true)}
                                  disabled={processingAction === refund.id}
                                  className="p-1.5 px-3 bg-green-50 border border-green-100 hover:bg-green-100 text-green-700 rounded-lg font-bold text-[10px]"
                                >
                                  {processingAction === refund.id ? <Loader2 className="w-3 animate-spin" /> : "Approve"}
                                </button>
                                <button
                                  onClick={() => handleRefundAction(refund, false)}
                                  disabled={processingAction === refund.id}
                                  className="p-1.5 px-3 bg-red-50 border border-red-100 hover:bg-red-100 text-red-700 rounded-lg font-bold text-[10px]"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-400 font-bold">Resolved</span>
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

          {/* Tab 6: System Audit Logs */}
          {activeTab === "logs" && (
            <div className="glass-card rounded-3xl bg-white border border-white shadow-sm overflow-hidden">
              {data?.auditLogs?.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">No audit logs recorded.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Action Date</th>
                        <th className="px-6 py-4">Admin Wallet</th>
                        <th className="px-6 py-4">Action</th>
                        <th className="px-6 py-4">Target Order</th>
                        <th className="px-6 py-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-600">
                      {data?.auditLogs?.map((log: any) => (
                        <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-6 py-4">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="px-6 py-4 font-mono text-[10px] text-gray-400">{log.adminWallet}</td>
                          <td className="px-6 py-4 font-black uppercase text-purple-650">{log.action}</td>
                          <td className="px-6 py-4 font-mono text-[10px]">{log.target || "N/A"}</td>
                          <td className="px-6 py-4 leading-relaxed font-semibold">{log.details}</td>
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
    </div>
  );
}
