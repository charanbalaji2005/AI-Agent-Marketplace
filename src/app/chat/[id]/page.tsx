"use client";

import { useState, useEffect, useRef, use } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Send, Loader2, Clock, ShieldAlert,
  AlertTriangle, Lock, Sparkles, MessageSquare, RefreshCw
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { CountdownTimer } from "@/components/shared/CountdownTimer";
import Loading from "@/app/loading";

interface Message {
  id: string;
  sender: "USER" | "AGENT" | string;
  content: string;
  createdAt: string;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ChatSessionPage({ params }: PageProps) {
  const { id } = use(params);
  const { authenticated, login, getAccessToken } = usePrivy();
  const router = useRouter();

  const [session, setSession] = useState<any | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [isExpired, setIsExpired] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authenticated) {
      fetchSessionData();
    } else {
      setLoading(false);
    }
  }, [authenticated, id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchSessionData = async () => {
    try {
      setError("");
      const token = await getAccessToken();
      const res = await fetch(`/api/chat/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load chat session details");
      }

      const data = await res.json();
      setSession(data.chatSession);
      setMessages(data.history || []);

      // Check if session has expired
      const expired =
        data.chatSession.status === "EXPIRED" ||
        new Date(data.chatSession.expiryTime).getTime() <= Date.now();
      if (expired) {
        setIsExpired(true);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load chat session");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending || isExpired) return;

    const messageText = input.trim();
    setInput("");
    setSending(true);
    setError("");

    // Optimistically add user message to list
    const tempUserMsg: Message = {
      id: Math.random().toString(),
      sender: "USER",
      content: messageText,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/chat/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: messageText }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403) {
          setIsExpired(true);
        }
        throw new Error(data.error || "Failed to send message");
      }

      // Replace messages list with updated history database records
      if (data.agentMessage) {
        setMessages((prev) => {
          // Remove optimistic message and apply verified ones
          const filtered = prev.filter((m) => m.id !== tempUserMsg.id);
          return [...filtered, data.userMessage, data.agentMessage];
        });
      }
    } catch (err: any) {
      setError(err.message || "Error posting message");
      // Remove optimistic message if fail
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const handleExpiration = () => {
    setIsExpired(true);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Sign in to view your chat session</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  if (error && !session) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 max-w-md mx-auto px-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-2 animate-bounce" />
          <h2 className="text-2xl font-black text-gray-900 font-sans">Session Error</h2>
          <p className="text-gray-500 text-xs leading-relaxed">{error}</p>
          <button onClick={() => router.push("/dashboard")} className="btn-primary py-2.5 px-6 font-bold flex items-center gap-1.5 mt-2">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const agent = session?.order?.agent;

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col justify-between">
      <Navbar />

      <div className="flex-1 max-w-4xl w-full mx-auto px-6 pt-24 pb-6 flex flex-col h-[calc(100vh-80px)]">
        
        {/* Chat Header */}
        <div className="flex items-center justify-between p-4 bg-white border border-gray-150 rounded-2xl shadow-sm mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")} className="p-2 border border-gray-100 hover:bg-gray-50 rounded-xl transition-colors">
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-black text-gray-950 text-sm leading-none">{agent?.name}</h2>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse mt-0.5" />
              </div>
              <span className="text-[9px] font-black uppercase text-purple-650 tracking-wider">
                {agent?.category}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {session && (
              <CountdownTimer
                expiryTime={session.expiryTime}
                onExpire={handleExpiration}
                className="bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-100 text-xs"
              />
            )}
          </div>
        </div>

        {/* Message Thread Panel */}
        <div className="flex-1 bg-white border border-gray-150 rounded-3xl p-6 shadow-sm overflow-y-auto mb-4 relative min-h-[300px]">
          
          <div className={`space-y-4 h-full flex flex-col justify-between ${isExpired ? "blur-[2px] pointer-events-none select-none" : ""}`}>
            
            {/* Message Stream */}
            <div className="space-y-4 overflow-y-auto flex-1 pr-2">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === "USER" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-sm leading-relaxed ${
                    m.sender === "USER"
                      ? "bg-purple-650 text-white rounded-tr-none"
                      : "bg-gray-100 text-gray-800 rounded-tl-none"
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Locked / Expired Overlay Screen */}
          <AnimatePresence>
            {isExpired && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-white/70 flex flex-col items-center justify-center p-6 text-center z-10 rounded-3xl backdrop-blur-[1px]">
                <div className="glass-card max-w-sm rounded-3xl p-6 border border-gray-200 bg-white shadow-xl space-y-4">
                  <Lock className="w-12 h-12 text-red-500 mx-auto mb-2 animate-pulse" />
                  <h3 className="text-lg font-black text-gray-900">Chat Session Expired</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    This private 6-hour dialogue session with **{agent?.name}** has reached its time limit. Purchase another session to unlock chat access.
                  </p>
                  <div className="flex flex-col gap-2">
                    <Link href={`/agent/${agent?.id}`} className="btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-purple-100">
                      <Sparkles className="w-4 h-4" /> Purchase Session Again
                    </Link>
                    <button onClick={() => router.push("/dashboard")} className="py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 transition-colors">
                      Back to Dashboard
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Input Controls Footer */}
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isExpired || sending}
            placeholder={isExpired ? "Chat session locked..." : "Send a message to agent..."}
            className="flex-1 px-4 py-3 rounded-2xl border border-gray-150 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-xs disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isExpired || sending || !input.trim()}
            className="p-3 px-5 btn-primary rounded-2xl font-bold flex items-center justify-center gap-1 shadow-md shadow-purple-100 disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-100 mt-3 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        
      </div>
    </div>
  );
}
