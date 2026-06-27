"use client";

import { useState, useEffect, useRef, use } from "react";
import { Send, Loader2, Sparkles, MessageSquare } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  id: string;
}

interface PageProps {
  params: Promise<{ agentId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default function EmbedWidgetPage({ params, searchParams }: PageProps) {
  const { agentId } = use(params);
  const resolvedSearchParams = use(searchParams);

  // Styling override query parameters
  const apiKey = (resolvedSearchParams.apiKey as string) || "";
  const theme = (resolvedSearchParams.theme as string) || "light";
  const primaryColor = (resolvedSearchParams.color as string) || "#7C3AED";
  const welcomeMessage = (resolvedSearchParams.welcome as string) || "Hello! How can I help you today?";
  const position = (resolvedSearchParams.position as string) || "right";
  const size = (resolvedSearchParams.size as string) || "medium";
  const borderRadius = parseInt((resolvedSearchParams.radius as string) || "12");
  
  // Suggested questions from comma separated query param
  const questionsParam = (resolvedSearchParams.questions as string) || "";
  const suggestedQuestions = questionsParam
    ? questionsParam.split(",")
    : ["Hi there!", "What can you do?"];

  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: welcomeMessage, id: "welcome" },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [agentName, setAgentName] = useState("AI Agent");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (apiKey) {
      fetchAgentInfo();
    }
  }, [apiKey, agentId]);

  const fetchAgentInfo = async () => {
    try {
      const res = await fetch("/api/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAgentName(data.model?.name || "AI Agent");
      }
    } catch (err) {
      console.error("Failed to load agent info inside embed", err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSend = async (messageText: string) => {
    if (!messageText.trim() || sending || !apiKey) return;

    setSending(true);
    setErrorMsg("");

    const userMessage: Message = {
      role: "user",
      content: messageText,
      id: Math.random().toString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      const res = await fetch("/api/v1/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages.slice(1).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to communicate with agent");

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response, id: Math.random().toString() },
      ]);
    } catch (err: any) {
      setErrorMsg(err.message || "Message transmission error");
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  // Theme styling definitions
  const isDark = theme === "dark";
  const isGlass = theme === "glass";

  const containerBg = isDark
    ? "bg-gray-950 text-white border-gray-800"
    : isGlass
    ? "bg-white/85 text-gray-800 border-white/40 backdrop-blur-md"
    : "bg-white text-gray-800 border-gray-150";

  const inputBg = isDark
    ? "bg-gray-900 border-gray-800 text-white placeholder-gray-500"
    : "bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400";

  return (
    <div
      className={`fixed inset-0 flex flex-col justify-between overflow-hidden border font-sans text-xs ${containerBg}`}
      style={{ borderRadius: `${borderRadius}px` }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 p-3.5 border-b select-none"
        style={{
          borderColor: isDark ? "#1F2937" : "#E5E7EB",
          backgroundColor: isDark ? "rgba(17, 24, 39, 0.5)" : "rgba(249, 250, 251, 0.5)",
        }}
      >
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <div>
          <h4 className="font-bold text-xs leading-none">{agentName}</h4>
          <span className="text-[8px] text-gray-400 font-semibold tracking-wider uppercase">
            Platform Embed
          </span>
        </div>
      </div>

      {/* Message Stream Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className="max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[11px] leading-relaxed shadow-sm font-semibold"
              style={{
                borderRadius: `${borderRadius}px`,
                borderTopRightRadius: m.role === "user" ? "0px" : `${borderRadius}px`,
                borderTopLeftRadius: m.role === "assistant" ? "0px" : `${borderRadius}px`,
                backgroundColor: m.role === "user" ? primaryColor : isDark ? "#1F2937" : "#F3F4F6",
                color: m.role === "user" ? "#FFFFFF" : isDark ? "#F3F4F6" : "#1F2937",
              }}
            >
              {m.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div
              className="px-3.5 py-2 flex items-center gap-1.5 rounded-xl bg-gray-100 text-gray-400"
              style={{ borderRadius: `${borderRadius}px` }}
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {messages.length === 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {suggestedQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSend(q)}
              className="px-3 py-1.5 bg-purple-50/50 hover:bg-purple-50 border border-purple-100 text-[10px] font-bold text-purple-700 rounded-full transition-colors"
              style={{ borderColor: primaryColor + "20", color: primaryColor }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input controls footer */}
      <div className="p-3 border-t bg-gray-50/50" style={{ borderColor: isDark ? "#1F2937" : "#E5E7EB" }}>
        {errorMsg && (
          <div className="mb-2 text-[9px] font-semibold text-red-600 bg-red-50 p-2 rounded-lg border border-red-100">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={sending || !apiKey}
            className={`flex-1 px-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-1 ${inputBg}`}
            style={{
              borderRadius: `${borderRadius}px`,
              borderColor: isDark ? "#374151" : "#E5E7EB",
            }}
          />
          <button
            type="submit"
            disabled={sending || !apiKey || !input.trim()}
            className="p-2 text-white rounded-xl shadow-sm flex items-center justify-center disabled:opacity-50"
            style={{
              backgroundColor: primaryColor,
              borderRadius: `${borderRadius}px`,
            }}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
