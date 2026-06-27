"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Loader2, Sparkles, Bot, X, ChevronDown, ExternalLink,
  Copy, RotateCcw, ThumbsUp, ThumbsDown, Share2, Download, FileText, Check, CheckCheck,
  Paperclip, Image as ImageIcon, Mic, StopCircle, ArrowDown, Trash2, Edit3, User
} from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  messageType?: "text" | "image" | "file";
  attachments?: Array<{ name: string; base64: string; type: string }>;
  timestamp: Date;
  model?: string;
  responseTime?: number;
  tokensUsed?: number;
  liked?: boolean;
  disliked?: boolean;
}

interface Agent {
  id: string;
  name: string;
  description?: string;
  category?: string;
  price?: number;
}

interface CreatorAgentChatBoxProps {
  agent: Agent;
}

const DEMO_LIMIT = 5; // Raised limit for better experience

export function CreatorAgentChatBox({ agent }: CreatorAgentChatBoxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm **${agent.name}**. This is a premium sandbox workspace preview. Ask me anything, or try sharing files/images to see how I process them! 🚀`,
      timestamp: new Date(),
      model: "llama-3.3-70b-versatile",
      responseTime: 0.1,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [demoCount, setDemoCount] = useState(0);
  const [history, setHistory] = useState<Array<{ role: string; content: string }>>([]);
  
  // Custom states for redesigned features
  const [streamingText, setStreamingText] = useState("");
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isCopiedId, setIsCopiedId] = useState<string | null>(null);
  const [isSharedId, setIsSharedId] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<Array<{ name: string; base64: string; type: string }>>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editInput, setEditInput] = useState("");
  const [isListening, setIsListening] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const streamIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-expand input textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  // Scroll visibility checker
  const handleScroll = () => {
    if (scrollAreaRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
      setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 100);
    }
  };

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, streamingText, isThinking]);

  // Simulated Voice Input
  const handleVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Voice input is not supported in your browser. Try Google Chrome.");
      return;
    }
    
    setIsListening(true);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${text}` : text));
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // Simulated streaming typing effect
  const startStreaming = (messageId: string, fullText: string) => {
    setStreamingId(messageId);
    setStreamingText("");
    
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    
    let currentIndex = 0;
    const words = fullText.split(" ");
    
    streamIntervalRef.current = setInterval(() => {
      if (currentIndex < words.length) {
        setStreamingText((prev) => (prev ? `${prev} ${words[currentIndex]}` : words[currentIndex]));
        currentIndex++;
      } else {
        // Complete streaming
        if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, content: fullText } : m))
        );
        setStreamingId(null);
        setStreamingText("");
      }
    }, 45); // Adjust for simulation speed
  };

  // Stop Generation
  const stopGeneration = () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
    }
    if (streamingId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === streamingId ? { ...m, content: streamingText || "Generation stopped." } : m))
      );
      setStreamingId(null);
      setStreamingText("");
    }
    setSending(false);
  };

  // File attachments select
  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "file") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("File size must be less than 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setPendingAttachments((prev) => [
          ...prev,
          { name: file.name, base64, type }
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  // Send message implementation
  const handleSend = async (messageText: string, attached = pendingAttachments) => {
    if ((!messageText.trim() && attached.length === 0) || sending || demoCount >= DEMO_LIMIT) return;

    const userMsgId = Math.random().toString();
    const userMsg: Message = {
      id: userMsgId,
      role: "user",
      content: messageText,
      attachments: attached.length > 0 ? attached : undefined,
      timestamp: new Date(),
    };

    setSending(true);
    setIsThinking(true);
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setPendingAttachments([]);

    const startTime = Date.now();

    try {
      // Compile message context
      let compiledPrompt = messageText;
      if (attached.length > 0) {
        attached.forEach((file) => {
          compiledPrompt += `\n\n[Attachment: ${file.name} (${file.type})]`;
        });
      }

      const res = await fetch("/api/agents/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          message: compiledPrompt,
          history,
        }),
      });

      const data = await res.json();
      setIsThinking(false);

      if (!res.ok) throw new Error(data.error || "Demo request failed");

      const executionTime = ((Date.now() - startTime) / 1000).toFixed(2);
      const assistantMsgId = Math.random().toString();
      
      const assistantMsg: Message = {
        id: assistantMsgId,
        role: "assistant",
        content: "", // Start empty for streaming
        timestamp: new Date(),
        model: "llama-3.3-70b-versatile",
        responseTime: Number(executionTime),
        tokensUsed: Math.floor(messageText.length / 4) + Math.floor(data.response.length / 4) + 12,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setHistory((prev) => [
        ...prev,
        { role: "user", content: messageText },
        { role: "assistant", content: data.response },
      ]);
      setDemoCount((c) => c + 1);

      // Start the simulated streaming typing effect
      startStreaming(assistantMsgId, data.response);
    } catch (err: any) {
      setIsThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          role: "assistant",
          content: "⚠️ Demo unavailable at the moment. Please try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  // Copy message
  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopiedId(id);
    setTimeout(() => setIsCopiedId(null), 2500);
  };

  // Like / Dislike
  const toggleLike = (id: string, type: "like" | "dislike") => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        if (type === "like") {
          return { ...m, liked: !m.liked, disliked: false };
        } else {
          return { ...m, disliked: !m.disliked, liked: false };
        }
      })
    );
  };

  // Share
  const shareMessage = (id: string) => {
    navigator.clipboard.writeText(`Check out this AI response from ${agent.name}: "${window.location.href}"`);
    setIsSharedId(id);
    setTimeout(() => setIsSharedId(null), 2500);
  };

  // Download Markdown
  const downloadMarkdown = (text: string) => {
    const element = document.createElement("a");
    const file = new Blob([`# Response from ${agent.name}\n\n${text}`], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `${agent.name.replace(/\s+/g, "_")}_response.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Delete message
  const handleDeleteMessage = (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  // Edit message
  const handleEditMessage = (id: string, content: string) => {
    setEditingMessageId(id);
    setEditInput(content);
  };

  const saveEditedMessage = (id: string) => {
    if (!editInput.trim()) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, content: editInput } : m))
    );
    setEditingMessageId(null);
    // Regenerate response after editing
    handleSend(editInput);
  };

  const isLimitReached = demoCount >= DEMO_LIMIT;

  // Custom components to style Markdown inside messages nicely
  const MarkdownComponents = {
    h1: ({ children }: any) => <h1 className="text-sm font-black text-purple-950 mt-3 mb-1 border-b border-purple-100 pb-0.5">{children}</h1>,
    h2: ({ children }: any) => <h2 className="text-xs font-black text-purple-900 mt-2.5 mb-0.5">{children}</h2>,
    h3: ({ children }: any) => <h3 className="text-xs font-bold text-gray-800 mt-2 mb-0.5">{children}</h3>,
    p: ({ children }: any) => <p className="mb-2 leading-relaxed text-[11px] font-semibold">{children}</p>,
    ul: ({ children }: any) => <ul className="list-disc pl-4 mb-2 space-y-1 text-[11px] font-semibold">{children}</ul>,
    ol: ({ children }: any) => <ol className="list-decimal pl-4 mb-2 space-y-1 text-[11px] font-semibold">{children}</ol>,
    li: ({ children }: any) => <li className="leading-relaxed">{children}</li>,
    blockquote: ({ children }: any) => <blockquote className="border-l-2 border-purple-300 pl-2 py-0.5 my-2 bg-purple-50/50 rounded-r-lg text-[10px] text-purple-900 italic font-medium">{children}</blockquote>,
    a: ({ href, children }: any) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-purple-650 hover:underline font-black">{children}</a>,
    table: ({ children }: any) => <div className="overflow-x-auto my-2 rounded-lg border border-gray-100 shadow-sm"><table className="w-full text-left border-collapse text-[10px]">{children}</table></div>,
    thead: ({ children }: any) => <thead className="bg-purple-50/50 font-bold border-b border-gray-100">{children}</thead>,
    tbody: ({ children }: any) => <tbody className="divide-y divide-gray-50">{children}</tbody>,
    tr: ({ children }: any) => <tr>{children}</tr>,
    th: ({ children }: any) => <th className="px-2 py-1.5 font-black text-purple-950">{children}</th>,
    td: ({ children }: any) => <td className="px-2 py-1 text-gray-700">{children}</td>,
    pre: ({ children }: any) => <pre className="bg-gray-900 text-purple-200 p-2.5 rounded-xl my-2 overflow-x-auto text-[10px] font-mono shadow-sm select-all">{children}</pre>,
    code: ({ children }: any) => <code className="bg-purple-50/50 text-purple-750 px-1 py-0.2 rounded font-mono text-[9px] border border-purple-100">{children}</code>,
  };

  return (
    <div className="relative">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between p-3.5 bg-white hover:bg-purple-50/30 border border-gray-150 hover:border-purple-200 rounded-2xl transition-all group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center">
            <Bot className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-left">
            <span className="text-xs font-black text-gray-900 block">{agent.name}</span>
            <span className="text-[9px] font-semibold text-gray-400">
              {isLimitReached ? "Sandbox complete — Purchase session" : `${DEMO_LIMIT - demoCount} sandbox prompts left`}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-black uppercase text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-500 animate-spin" /> Preview Sandbox
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </div>
      </button>

      {/* Redesigned AI Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full left-0 right-0 mb-3 z-30 bg-white/95 backdrop-blur-md border border-purple-100 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            style={{ height: "500px" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 bg-gradient-to-r from-purple-50/40 via-indigo-50/20 to-white flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-purple-100 flex items-center justify-center border border-purple-200">
                  <Bot className="w-4 h-4 text-purple-600 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-black text-gray-900">{agent.name}</span>
                    <span className="text-[7.5px] font-black text-purple-600 bg-purple-555/10 px-1.5 py-0.5 rounded-full border border-purple-200/50 uppercase">
                      Llama 3.3
                    </span>
                  </div>
                  <div className="text-[8.5px] text-gray-400 font-bold">
                    Sandbox Preview · Free Trial
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="text-[9px] font-bold text-gray-400">
                  {DEMO_LIMIT - demoCount}/{DEMO_LIMIT} messages
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Body */}
            <div
              ref={scrollAreaRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 bg-gray-50/20 space-y-5"
            >
              {messages.map((m) => {
                const isMe = m.role === "user";
                const isStreaming = m.id === streamingId;
                
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col ${isMe ? "items-end" : "items-start"} space-y-1`}
                  >
                    {/* Participant Details Above Message */}
                    <div className="flex items-center gap-1.5 px-1">
                      {!isMe && (
                        <>
                          <div className="w-4 h-4 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center">
                            <Bot className="w-2.5 h-2.5 text-purple-600" />
                          </div>
                          <span className="text-[9px] font-black text-gray-800">{agent.name}</span>
                        </>
                      )}
                      {isMe && (
                        <>
                          <span className="text-[9px] font-black text-gray-800">You</span>
                          <div className="w-4 h-4 rounded-full bg-purple-50 border border-purple-150 flex items-center justify-center">
                            <User className="w-2.5 h-2.5 text-purple-750" />
                          </div>
                        </>
                      )}
                      <span className="text-[7.5px] text-gray-400 font-bold">
                        {m.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {/* Chat Bubble with Glassmorphism */}
                    <div className={`flex items-start gap-2.5 ${isMe ? "flex-row-reverse" : "flex-row"} w-full`}>
                      <div className={`relative max-w-[75%] rounded-2xl p-3 shadow-sm border text-[10px] leading-relaxed transition-all ${
                        isMe
                          ? "bg-purple-600/95 border-purple-550 text-white rounded-tr-none shadow-purple-100"
                          : "bg-white/80 backdrop-blur-sm border-purple-100/50 text-gray-800 rounded-tl-none"
                      }`}>
                        
                        {/* Render inline user attachments if present */}
                        {m.attachments && m.attachments.map((file, i) => (
                          <div key={i} className="mb-2 p-1.5 rounded-xl bg-purple-950/20 border border-purple-400/20 flex items-center gap-2 max-w-full">
                            {file.type === "image" ? (
                              <img src={file.base64} alt="attached" className="max-h-24 max-w-full rounded object-contain shadow-xs" />
                            ) : (
                              <div className="flex items-center gap-1.5 text-white">
                                <FileText className="w-4 h-4 text-purple-200" />
                                <span className="text-[9px] font-bold truncate max-w-[120px]">{file.name}</span>
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Inline edit container for user */}
                        {editingMessageId === m.id ? (
                          <div className="space-y-1.5 min-w-[200px]">
                            <textarea
                              value={editInput}
                              onChange={(e) => setEditInput(e.target.value)}
                              className="w-full text-gray-800 bg-gray-50 border border-gray-200 rounded-xl p-2 focus:outline-none focus:ring-1 focus:ring-purple-400 text-[10px]"
                            />
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => setEditingMessageId(null)}
                                className="px-2 py-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 text-[8px] font-bold"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => saveEditedMessage(m.id)}
                                className="px-2 py-1 rounded bg-purple-600 text-white text-[8px] font-bold"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Markdown renderer */
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={MarkdownComponents as any}
                          >
                            {isStreaming ? streamingText : m.content}
                          </ReactMarkdown>
                        )}

                        {/* Streaming cursor */}
                        {isStreaming && (
                          <span className="inline-block w-1.5 h-3 bg-purple-500 animate-pulse ml-0.5" />
                        )}
                      </div>

                      {/* Read receipts for user */}
                      {isMe && !editingMessageId && (
                        <div className="self-end mb-0.5">
                          <CheckCheck className="w-3.5 h-3.5 text-purple-600" />
                        </div>
                      )}
                    </div>

                    {/* AI response details and metrics (sources, response time, token counts) */}
                    {!isMe && !isStreaming && (
                      <div className="flex items-center gap-2 pl-1.5 text-[8px] text-gray-400 font-bold">
                        {m.responseTime && <span>⏱️ {m.responseTime}s</span>}
                        {m.tokensUsed && <span>⚡ {m.tokensUsed} tokens</span>}
                        {m.model && <span>🤖 {m.model}</span>}
                      </div>
                    )}

                    {/* Message Actions */}
                    {!isMe && !isStreaming && (
                      <div className="flex items-center gap-1.5 pl-1.5 mt-0.5 opacity-60 hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => copyToClipboard(m.id, m.content)}
                          className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-purple-650 transition-colors"
                          title="Copy text"
                        >
                          {isCopiedId === m.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                        </button>
                        <button
                          onClick={() => handleSend(m.content)} // retry/regenerate
                          className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-purple-650 transition-colors"
                          title="Regenerate"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => toggleLike(m.id, "like")}
                          className={`p-1 hover:bg-gray-100 rounded transition-colors ${m.liked ? "text-purple-650 font-bold" : "text-gray-400"}`}
                          title="Like"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => toggleLike(m.id, "dislike")}
                          className={`p-1 hover:bg-gray-100 rounded transition-colors ${m.disliked ? "text-purple-650 font-bold" : "text-gray-400"}`}
                          title="Dislike"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => shareMessage(m.id)}
                          className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-purple-650 transition-colors"
                          title="Share"
                        >
                          {isSharedId === m.id ? <Check className="w-3 h-3 text-green-500" /> : <Share2 className="w-3 h-3" />}
                        </button>
                        <button
                          onClick={() => downloadMarkdown(m.content)}
                          className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-purple-650 transition-colors"
                          title="Download Markdown"
                        >
                          <Download className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteMessage(m.id)}
                          className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-550 transition-colors"
                          title="Delete message"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* User Edit Actions */}
                    {isMe && !editingMessageId && (
                      <div className="flex items-center gap-1.5 pr-5 mt-0.5 opacity-60 hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEditMessage(m.id, m.content)}
                          className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-purple-650 transition-colors"
                          title="Edit message"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteMessage(m.id)}
                          className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-550 transition-colors"
                          title="Delete message"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {/* Thinking/Waiting indicators */}
              {isThinking && (
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center gap-1.5 px-1">
                    <div className="w-4 h-4 rounded-full bg-purple-100 flex items-center justify-center">
                      <Bot className="w-2.5 h-2.5 text-purple-600" />
                    </div>
                    <span className="text-[9px] font-black text-gray-800">{agent.name}</span>
                  </div>
                  <div className="px-3.5 py-2.5 bg-purple-50/50 border border-purple-100 rounded-2xl rounded-tl-none flex items-center gap-2 text-[10px] text-purple-750 font-bold shadow-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                    Thinking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Scroll bottom floating indicator */}
            {showScrollBottom && (
              <button
                onClick={() => scrollToBottom()}
                className="absolute bottom-20 right-4 p-2 bg-purple-600 hover:bg-purple-750 text-white rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 z-40"
              >
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </button>
            )}

            {/* Input Form or Purchase CTA */}
            {isLimitReached ? (
              <div className="p-4 border-t border-gray-100 bg-purple-50/30 text-center space-y-3.5 flex-shrink-0 z-10">
                <p className="text-[10px] font-black text-gray-600 leading-normal">
                  You've hit the limit of {DEMO_LIMIT} free messages. Purchase a session to continue chatting with this agent.
                </p>
                <Link
                  href={`/agent/${agent.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-purple-650 hover:bg-purple-750 text-white rounded-xl text-[10px] font-black transition-all shadow-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Unlock Unlimited Session · {agent.price} ETH
                </Link>
              </div>
            ) : (
              <div className="border-t border-gray-100 p-3 bg-white space-y-2 flex-shrink-0 z-10">
                {/* Attachments preview list */}
                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pb-1">
                    {pendingAttachments.map((file, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 border border-purple-100 rounded-xl text-[9px] font-black text-purple-700">
                        {file.type === "image" ? <ImageIcon className="w-3 h-3 text-purple-500" /> : <FileText className="w-3 h-3 text-purple-500" />}
                        <span className="truncate max-w-[100px]">{file.name}</span>
                        <button
                          onClick={() => setPendingAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                          className="hover:bg-purple-100 rounded p-0.5 ml-1 text-purple-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Form controls */}
                <form onSubmit={handleFormSubmit} className="flex items-end gap-2">
                  <div className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2 flex items-end gap-2 focus-within:ring-2 focus-within:ring-purple-400 transition-shadow">
                    
                    {/* Image Attachment trigger */}
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-purple-600 transition-colors self-center"
                      title="Attach Image"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                    <input
                      type="file"
                      ref={imageInputRef}
                      accept="image/*"
                      onChange={(e) => handleAttachment(e, "image")}
                      className="hidden"
                    />

                    {/* File Attachment trigger */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-purple-600 transition-colors self-center"
                      title="Attach PDF or File"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pdf,.doc,.docx,.txt,.json"
                      onChange={(e) => handleAttachment(e, "file")}
                      className="hidden"
                    />

                    {/* Input textarea */}
                    <textarea
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={sending ? "Waiting for response..." : "Ask a question..."}
                      disabled={sending}
                      rows={1}
                      className="flex-1 bg-transparent resize-none border-0 p-0 text-[10px] font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-0 max-h-32 leading-relaxed"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend(input);
                        }
                      }}
                    />

                    {/* Voice recognition */}
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`p-1 rounded transition-colors self-center ${isListening ? "bg-red-50 text-red-500 animate-pulse" : "hover:bg-gray-200 text-gray-400 hover:text-purple-650"}`}
                      title="Voice typing"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Send or Stop generation */}
                  {sending || streamingId ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      className="p-3 bg-red-650 hover:bg-red-750 text-white rounded-2xl shadow-md transition-all self-center"
                      title="Stop generation"
                    >
                      <StopCircle className="w-4 h-4 animate-pulse" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() && pendingAttachments.length === 0}
                      className="p-3 bg-purple-600 hover:bg-purple-750 text-white rounded-2xl shadow-md disabled:opacity-50 transition-all self-center"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </form>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
