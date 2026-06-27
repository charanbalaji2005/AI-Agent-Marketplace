"use client";

import { useEffect, useState, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Check, Trash2, Loader2, Sparkles, Inbox, Search, Eye } from "lucide-react";

export function NotificationBell() {
  const { authenticated, getAccessToken } = usePrivy();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL");

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authenticated) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // refresh every 30s
      return () => clearInterval(interval);
    }
  }, [authenticated]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      let token: string | null = null;
      try {
        token = await getAccessToken();
      } catch {
        // Privy not ready yet, skip silently
        return;
      }
      if (!token) return;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.warn("Notifications unavailable:", err?.message || err);
      }
    }
  };

  const handleAction = async (id: string, action: "READ" | "DELETE") => {
    try {
      let token: string | null = null;
      try { token = await getAccessToken(); } catch { return; }
      if (!token) return;

      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, action }),
      });

      if (res.ok) {
        if (action === "READ") {
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n))
          );
        } else {
          setNotifications((prev) => prev.filter((n) => n.id !== id));
        }
      }
    } catch (err) {
      console.warn("Notification action failed:", err);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => n.status === "UNREAD");
    await Promise.all(unread.map((n) => handleAction(n.id, "READ")));
  };

  const handleNotificationClick = async (n: any) => {
    // Mark as read first
    if (n.status === "UNREAD") {
      await handleAction(n.id, "READ");
    }

    setOpen(false);

    if (n.type === "REFUND") {
      // Find the order ID from the message (format: e.g. #ABCDEF12)
      const orderIdMatch = n.message.match(/order #([a-zA-Z0-9]+)/i);
      if (orderIdMatch) {
        try {
          const token = await getAccessToken();
          // Fetch creator and buyer refund lists to find matching details
          const [resCreator, resBuyer] = await Promise.all([
            fetch(`/api/refunds?role=creator`, { headers: { Authorization: `Bearer ${token}` } }),
            fetch(`/api/refunds?role=buyer`, { headers: { Authorization: `Bearer ${token}` } })
          ]);
          const dataCreator = await resCreator.json();
          const dataBuyer = await resBuyer.json();
          const allRefunds = [...(dataCreator.refunds || []), ...(dataBuyer.refunds || [])];
          
          const match = allRefunds.find((r: any) => r.orderId.toLowerCase().includes(orderIdMatch[1].toLowerCase()));
          if (match) {
            router.push(`/refunds/${match.id}`);
            return;
          }
        } catch (e) {
          console.error("Failed to query matching refund request:", e);
        }
      }
      router.push("/refunds");
    } else if (n.type === "ESCROW") {
      router.push("/dashboard?tab=sessions");
    }
  };

  const unreadCount = notifications.filter((n) => n.status === "UNREAD").length;

  const filteredNotifications = notifications.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase());
    
    if (filter === "UNREAD") return matchesSearch && n.status === "UNREAD";
    if (filter === "READ") return matchesSearch && n.status === "READ";
    return matchesSearch;
  });

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        title="In-app Notifications"
        className="p-2 rounded-xl hover:bg-gray-50 text-gray-500 hover:text-purple-600 transition-all flex items-center justify-center relative"
      >
        <Bell className="w-5.5 h-5.5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] font-black text-white flex items-center justify-center animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            className="absolute right-0 top-full mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-gray-150 py-4 z-50 flex flex-col max-h-[420px] overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 pb-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h4 className="font-black text-gray-900 text-xs flex items-center gap-1">
                  Notifications
                </h4>
                <p className="text-[9px] text-gray-400 font-semibold mt-0.5">Groq AI-Generated alerts</p>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[9px] font-bold text-purple-650 hover:text-purple-800 underline"
                >
                  Mark all read
                </button>
              )}
            </div>

            {/* Search & Filter Controls */}
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-450 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search updates..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-white pl-8 pr-3 py-1.5 rounded-xl border border-gray-200 text-[10px] focus:outline-none focus:ring-1 focus:ring-purple-400 font-medium text-gray-700"
                />
              </div>

              <div className="flex gap-1.5 text-[9px] font-bold text-gray-455">
                {(["ALL", "UNREAD", "READ"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilter(t)}
                    className={`px-2.5 py-0.5 rounded-lg border transition-colors ${
                      filter === t
                        ? "bg-purple-50 text-purple-650 border-purple-100"
                        : "bg-white border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
              {filteredNotifications.length === 0 ? (
                <div className="py-12 text-center text-gray-400 space-y-1">
                  <Inbox className="w-8 h-8 text-gray-200 mx-auto" />
                  <p className="text-[10px] font-semibold">No notifications found</p>
                </div>
              ) : (
                filteredNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 transition-colors relative flex items-start gap-2.5 group cursor-pointer whitespace-pre-line ${
                      n.status === "UNREAD" ? "bg-purple-50/20" : "hover:bg-gray-50/50"
                    }`}
                    onClick={() => handleNotificationClick(n)}
                  >
                    <div className="flex-1 space-y-1 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-900 leading-none">{n.title}</span>
                        {n.status === "UNREAD" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-600 flex-shrink-0 animate-pulse" />
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 leading-normal">{n.message}</p>
                      <span className="text-[8px] text-gray-400 font-bold block mt-1">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {n.status === "UNREAD" && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleAction(n.id, "READ"); }}
                          title="Mark read"
                          className="p-1 rounded-lg border border-purple-100 hover:bg-purple-150 text-purple-650"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(n.id, "DELETE"); }}
                        title="Delete"
                        className="p-1 rounded-lg border border-red-100 hover:bg-red-50 text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
