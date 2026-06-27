"use client";

import { useState, useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, ShoppingCart, ArrowRight, Star, CheckCircle, ShoppingBag, Inbox } from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import type { Order } from "@/types";
import { CATEGORY_EMOJIS } from "@/types";

export default function OrdersPage() {
  const { authenticated, login, getAccessToken } = usePrivy();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"buyer" | "seller">("buyer");

  useEffect(() => {
    if (authenticated) fetchOrders();
  }, [authenticated, tab]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/orders?role=${tab}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setOrders(data.orders || []);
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
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Sign in to view your orders</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  const statusColor: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700",
    PROCESSING: "bg-blue-100 text-blue-700",
    COMPLETED: "bg-green-100 text-green-700",
    DISPUTED: "bg-orange-100 text-orange-700",
    REFUNDED: "bg-gray-100 text-gray-600",
    CANCELLED: "bg-red-100 text-red-600",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-16">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          {[
            { id: "buyer" as const, label: "Purchased Tasks (Buyer)", icon: ShoppingBag },
            { id: "seller" as const, label: "Received Tasks (Creator)", icon: Inbox },
          ].map((t) => {
            const TabIcon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                title={t.label}
                className={`p-3 rounded-xl transition-all ${
                  tab === t.id
                    ? "bg-purple-600 text-white shadow-md shadow-purple-200"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-purple-300"
                }`}
              >
                <TabIcon className="w-5 h-5" />
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="glass-card rounded-2xl p-14 text-center">
            <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-600 mb-2">No orders yet</h3>
            <p className="text-gray-400 text-sm mb-6">
              {tab === "buyer"
                ? "Browse the marketplace to hire your first AI agent"
                : "Create an agent to start receiving orders"}
            </p>
            <Link href={tab === "buyer" ? "/marketplace" : "/create-agent"} className="btn-primary inline-block">
              {tab === "buyer" ? "Browse Marketplace" : "Create Agent"}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href={`/orders/${order.id}`}>
                  <div className="glass-card rounded-2xl p-6 hover:shadow-lg transition-all duration-200 group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-2xl flex-shrink-0">
                          {order.agent ? CATEGORY_EMOJIS[order.agent.category] : "🤖"}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 group-hover:text-purple-700 transition-colors">
                            {order.agent?.name || "Unknown Agent"}
                          </h3>
                          <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">
                            {order.taskDescription}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColor[order.status]}`}>
                              {order.status}
                            </span>
                            <span className="text-xs text-gray-400">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                            {order.review && (
                              <span className="flex items-center gap-1 text-xs text-yellow-600">
                                <Star className="w-3 h-3 fill-yellow-500" />
                                {order.review.rating}/5
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-bold text-gray-900">{order.price} ETH</div>
                        {order.status === "COMPLETED" && !order.review && tab === "buyer" && (
                          <div className="text-xs text-purple-600 mt-1 flex items-center gap-1 justify-end">
                            <Star className="w-3 h-3" />
                            Leave review
                          </div>
                        )}
                        <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-purple-500 transition-colors mt-2 ml-auto" />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
