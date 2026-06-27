"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Navbar } from "@/components/shared/Navbar";
import {
  Search, Send, Image as ImageIcon, Paperclip, Smile, MoreVertical,
  Check, CheckCheck, Loader2, User, Bot, Sparkles, AlertCircle, FileText, ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Participant {
  id: string;
  name: string | null;
  avatar: string | null;
  walletAddress: string | null;
}

interface Agent {
  id: string;
  name: string;
  category: string;
  imageUrl: string | null;
}

interface Conversation {
  id: string;
  agentId: string;
  creatorId: string;
  userId: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
  agent: Agent;
  creator: Participant;
  user: Participant;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  message: string;
  messageType: string;
  isRead: boolean;
  createdAt: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get("conversationId");

  const { authenticated, login, getAccessToken, ready } = usePrivy();
  const [currentUser, setCurrentUser] = useState<any>(null);

  // States
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConvId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchText, setSearchText] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [messageType, setMessageType] = useState<string>("text");
  
  // UI states
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);

  // Refs
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Load current user profile from DB
  useEffect(() => {
    if (ready && !authenticated) {
      login();
    }
  }, [ready, authenticated]);

  useEffect(() => {
    if (authenticated) {
      getAccessToken().then((token) => {
        fetch("/api/users", {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.user) {
              setCurrentUser(data.user);
            }
          })
          .catch((err) => console.error("Error fetching current user:", err));
      });
    }
  }, [authenticated]);

  // Load conversations
  const fetchConversations = async (silent = false) => {
    if (!authenticated) return;
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.conversations) {
        setConversations(data.conversations);
      }
    } catch (err) {
      console.error("Error fetching conversations:", err);
    } finally {
      if (!silent) setLoadingConvs(false);
    }
  };

  // Poll conversations every 3 seconds
  useEffect(() => {
    if (authenticated) {
      fetchConversations(false);
      const interval = setInterval(() => {
        fetchConversations(true);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [authenticated]);

  // Load messages for active conversation
  const fetchMessages = async (convId: string, silent = false) => {
    if (!authenticated) return;
    if (!silent) setLoadingMessages(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/chat/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.messages) {
        setMessages(data.messages);
        
        // If there are unread messages, mark them as read
        const activeConv = conversations.find(c => c.id === convId);
        if (activeConv && activeConv.unreadCount > 0) {
          markAsRead(convId);
        }
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  // Mark conversation as read
  const markAsRead = async (convId: string) => {
    try {
      const token = await getAccessToken();
      await fetch(`/api/chat/conversations/${convId}/read`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      // Refresh list to update count immediately
      fetchConversations(true);
    } catch (err) {
      console.error("Error marking messages as read:", err);
    }
  };

  // Poll messages every 2 seconds when conversation is active
  useEffect(() => {
    if (activeConvId) {
      fetchMessages(activeConvId, false);
      const interval = setInterval(() => {
        fetchMessages(activeConvId, true);
      }, 2000);
      return () => clearInterval(interval);
    } else {
      setMessages([]);
    }
  }, [activeConvId]);

  // Scroll to bottom when messages list changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Send message
  const handleSendMessage = async (e?: React.FormEvent, contentString?: string, customType?: string) => {
    if (e) e.preventDefault();
    const msgContent = contentString || newMessage;
    const msgType = customType || messageType;

    if (!msgContent.trim() || !activeConvId || !authenticated) return;

    setSending(true);
    setErrorMsg("");
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/chat/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: msgContent, messageType: msgType }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send message");

      // Clear states
      if (!contentString) {
        setNewMessage("");
        setMessageType("text");
      }

      // Add sent message locally & refresh list
      setMessages((prev) => [...prev, data.message]);
      fetchConversations(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  // Handle image and file upload (base64 inline)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "file") => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 4MB max for base64 inline upload
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg("File size must be less than 4MB");
      return;
    }

    setUploadingFile(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      if (base64Data) {
        // Send directly as base64 message content
        const fileNamePrefix = `[${file.name}] `;
        await handleSendMessage(undefined, fileNamePrefix + base64Data, type);
      }
      setUploadingFile(false);
    };
    reader.onerror = () => {
      setErrorMsg("Failed to read file");
      setUploadingFile(false);
    };
    reader.readAsDataURL(file);
  };

  const getChatPartner = (conv: Conversation) => {
    if (!currentUser) return null;
    return conv.userId === currentUser.id ? conv.creator : conv.user;
  };

  const activeConv = conversations.find((c) => c.id === activeConvId);
  const chatPartner = activeConv ? getChatPartner(activeConv) : null;

  // Filter conversations list
  const filteredConversations = conversations.filter((c) => {
    const partner = getChatPartner(c);
    const agentName = c.agent.name.toLowerCase();
    const partnerName = partner?.name?.toLowerCase() || "anonymous";
    const query = searchText.toLowerCase();
    return agentName.includes(query) || partnerName.includes(query);
  });

  // Helper to format timestamps
  const formatTime = (isoString: string | null) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDateLabel = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:py-6 flex flex-col md:flex-row gap-4 h-[calc(100vh-80px)] overflow-hidden">
        {/* Left Sidebar - Conversation list */}
        <div
          className={`${
            activeConvId ? "hidden md:flex" : "flex"
          } w-full md:w-80 flex-col bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-sm`}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-100 space-y-3">
            <h2 className="text-lg font-black text-gray-900 tracking-tight flex items-center gap-1.5">
              Messages
              <span className="text-[10px] font-bold text-purple-650 bg-purple-50 px-2 py-0.5 rounded-full">
                {conversations.filter(c => c.unreadCount > 0).length} Unread
              </span>
            </h2>
            
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search chats..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full bg-gray-50 pl-9 pr-4 py-2 border border-gray-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 font-medium"
              />
            </div>
          </div>

          {/* List Area */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {loadingConvs ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2 text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                <span className="text-xs font-semibold">Loading inbox...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 px-4 text-gray-400">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-xs font-bold">No conversations found</p>
                <p className="text-[10px] text-gray-400 mt-1">Start chatting with an agent creator from their profile page.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const partner = getChatPartner(conv);
                const isActive = conv.id === activeConvId;
                
                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setActiveConvId(conv.id);
                      markAsRead(conv.id);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 border ${
                      isActive
                        ? "bg-purple-50/50 border-purple-200 shadow-sm"
                        : "bg-white border-transparent hover:bg-gray-50/70"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-black overflow-hidden border border-purple-200">
                        {partner?.avatar ? (
                          <img src={partner.avatar} alt={partner.name || "User"} className="w-full h-full object-cover" />
                        ) : (
                          <span>{partner?.name ? partner.name[0].toUpperCase() : "U"}</span>
                        )}
                      </div>
                      <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                    </div>

                    {/* Meta */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-gray-800 truncate">
                          {partner?.name || "Anonymous Creator"}
                        </span>
                        <span className="text-[9px] text-gray-400 font-semibold">
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <Bot className="w-2.5 h-2.5" />
                          {conv.agent.name}
                        </span>
                      </div>

                      <p className="text-[10px] text-gray-500 truncate mt-1.5 font-medium leading-relaxed">
                        {conv.lastMessage?.startsWith("[") && conv.lastMessage.includes("] data:") 
                          ? "🖼️ Shared an attachment" 
                          : conv.lastMessage || "No messages yet"}
                      </p>
                    </div>

                    {/* Unread Badge */}
                    {conv.unreadCount > 0 && (
                      <span className="w-4 h-4 bg-purple-650 text-white rounded-full flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5 shadow-sm">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Main Chat Area */}
        <div
          className={`${
            !activeConvId ? "hidden md:flex" : "flex"
          } flex-1 flex-col bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-sm`}
        >
          {activeConvId && activeConv && chatPartner ? (
            <>
              {/* Header */}
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white z-10">
                <div className="flex items-center gap-3">
                  {/* Back button for mobile */}
                  <button
                    onClick={() => setActiveConvId(null)}
                    className="md:hidden p-1.5 hover:bg-gray-50 rounded-lg text-gray-500"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  {/* Avatar */}
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-black overflow-hidden border border-purple-200">
                      {chatPartner.avatar ? (
                        <img src={chatPartner.avatar} alt={chatPartner.name || "User"} className="w-full h-full object-cover" />
                      ) : (
                        <span>{chatPartner.name ? chatPartner.name[0].toUpperCase() : "U"}</span>
                      )}
                    </div>
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                  </div>

                  <div>
                    <h3 className="text-xs font-black text-gray-900 tracking-tight flex items-center gap-1">
                      {chatPartner.name || "Anonymous User"}
                      <span className="text-[8px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-1.5 py-0.2 rounded-full uppercase">
                        {activeConv.creatorId === chatPartner.id ? "CREATOR" : "BUYER"}
                      </span>
                    </h3>
                    <p className="text-[10px] text-gray-400 font-bold flex items-center gap-0.5 mt-0.5">
                      <Sparkles className="w-3 h-3 text-purple-500" />
                      Inquired Agent: {activeConv.agent.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button className="p-2 hover:bg-gray-50 rounded-xl text-gray-400 transition-colors">
                    <MoreVertical className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50/30 space-y-4">
                {loadingMessages && messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                    <span className="text-xs font-bold">Loading conversation...</span>
                  </div>
                ) : (
                  <>
                    <div className="text-center py-4">
                      <span className="text-[10px] font-bold text-gray-400 bg-white border border-gray-100 shadow-sm px-3 py-1 rounded-full uppercase tracking-wider">
                        Conversation Started
                      </span>
                    </div>

                    {messages.map((msg, i) => {
                      const isMe = msg.senderId === currentUser?.id;
                      const nextMsg = messages[i + 1];
                      const showAvatar = !isMe && (!nextMsg || nextMsg.senderId !== msg.senderId);

                      // Parse base64 attachments if uploaded
                      let content = msg.message;
                      let base64Src = "";
                      let attachmentName = "";
                      if (msg.messageType !== "text" && msg.message.startsWith("[")) {
                        const closeBracket = msg.message.indexOf("] ");
                        if (closeBracket !== -1) {
                          attachmentName = msg.message.substring(1, closeBracket);
                          base64Src = msg.message.substring(closeBracket + 2);
                        }
                      }

                      return (
                        <div key={msg.id} className={`flex items-end gap-2.5 ${isMe ? "justify-end" : "justify-start"}`}>
                          {/* Avatar for other participant */}
                          {!isMe && (
                            <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-[10px] text-purple-700 font-bold flex-shrink-0 overflow-hidden border border-purple-200">
                              {showAvatar && chatPartner.avatar ? (
                                <img src={chatPartner.avatar} alt="User" className="w-full h-full object-cover" />
                              ) : showAvatar ? (
                                <span>{chatPartner.name ? chatPartner.name[0].toUpperCase() : "U"}</span>
                              ) : (
                                <div className="opacity-0 w-full h-full bg-transparent" />
                              )}
                            </div>
                          )}

                          {/* Message Bubble container */}
                          <div className={`max-w-[70%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                            <div
                              className={`p-3 rounded-2xl text-xs font-medium leading-relaxed break-words shadow-sm border ${
                                isMe
                                  ? "bg-purple-650 border-purple-600 text-white rounded-br-none"
                                  : "bg-white border-gray-100 text-gray-800 rounded-bl-none"
                              }`}
                            >
                              {msg.messageType === "image" && base64Src ? (
                                <div className="space-y-2">
                                  <img
                                    src={base64Src}
                                    alt="Shared image"
                                    className="max-h-60 max-w-full rounded-lg object-contain shadow-sm"
                                  />
                                  {attachmentName && (
                                    <div className="text-[10px] font-bold opacity-80 truncate">{attachmentName}</div>
                                  )}
                                </div>
                              ) : msg.messageType === "file" && base64Src ? (
                                <a
                                  href={base64Src}
                                  download={attachmentName || "downloaded-file"}
                                  className="flex items-center gap-2 p-2 rounded-xl bg-purple-550/20 border border-purple-500/30 hover:underline"
                                >
                                  <FileText className="w-5 h-5 shrink-0" />
                                  <div className="text-left">
                                    <div className="text-[10px] font-black truncate max-w-[150px]">{attachmentName || "Shared File"}</div>
                                    <div className="text-[8px] opacity-75 font-semibold">Click to Download</div>
                                  </div>
                                </a>
                              ) : (
                                <span>{content}</span>
                              )}
                            </div>

                            {/* Timestamp & read receipts */}
                            <div className="flex items-center gap-1 mt-1 text-[9px] text-gray-400 font-bold">
                              <span>{formatTime(msg.createdAt)}</span>
                              {isMe && (
                                <span>
                                  {msg.isRead ? (
                                    <CheckCheck className="w-3 h-3 text-purple-650" />
                                  ) : (
                                    <Check className="w-3 h-3 text-gray-300" />
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </>
                )}
              </div>

              {/* Error boundary */}
              {errorMsg && (
                <div className="mx-4 my-2 px-3 py-2 bg-red-50 border border-red-100 rounded-xl flex items-center gap-1.5 text-[10px] font-bold text-red-700">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Chat Input Footer */}
              <form onSubmit={(e) => handleSendMessage(e)} className="p-4 border-t border-gray-100 flex items-center gap-2 bg-white">
                {/* Image upload shortcut */}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploadingFile}
                  className="p-2 hover:bg-gray-50 active:bg-gray-100 rounded-xl text-gray-400 hover:text-purple-650 transition-colors"
                  title="Upload Image"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input
                  type="file"
                  ref={imageInputRef}
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, "image")}
                  className="hidden"
                />

                {/* File upload shortcut */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                  className="p-2 hover:bg-gray-50 active:bg-gray-100 rounded-xl text-gray-400 hover:text-purple-650 transition-colors"
                  title="Upload File"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFileUpload(e, "file")}
                  className="hidden"
                />

                {/* Text input container */}
                <div className="flex-1 relative flex items-center">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={uploadingFile ? "Uploading file..." : "Type your message..."}
                    disabled={uploadingFile}
                    className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-2.5 pr-10 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    className="absolute right-3 text-gray-400 hover:text-purple-650 transition-colors"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                </div>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={sending || uploadingFile || !newMessage.trim()}
                  className="p-2.5 bg-purple-650 hover:bg-purple-750 text-white rounded-2xl disabled:opacity-50 transition-all shadow-sm flex items-center justify-center shrink-0"
                >
                  {sending || uploadingFile ? (
                    <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  ) : (
                    <Send className="w-4.5 h-4.5" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400 bg-gray-50/20">
              <Bot className="w-16 h-16 text-purple-250 mb-3 animate-pulse" />
              <h3 className="text-sm font-black text-gray-800">Select a Conversation</h3>
              <p className="text-xs text-gray-400 mt-1 max-w-xs font-medium">
                Choose a chat from the sidebar to view messages, share files, and collaborate on your AI agent order deliverables.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
