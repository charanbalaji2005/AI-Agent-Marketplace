"use client";

import { useState, useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, CheckCircle, Wallet, Star, Calendar, MessageSquare, Share2, Plus,
  Globe, Code, Sparkles, TrendingUp, Clock, ArrowUpRight, Copy, Check,
  Heart, UserCheck, Shield, Zap, ExternalLink,
  DollarSign, Activity, Users, Star as StarIcon, Award as Trophy
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { getSafeWalletBalance } from "@/lib/contracts";
import Loading from "@/app/loading";
import Link from "next/link";
import { CreatorAgentChatBox } from "@/components/agent/CreatorAgentChatBox";

export default function ProfilePage() {
  const { authenticated, login, user: privyUser, getAccessToken } = usePrivy();
  const { wallets } = useWallets();

  const [profile, setProfile] = useState({ name: "John Doe", bio: "I build AI agents for startups, marketing automation, research, and Web3 workflows." });
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [balance, setBalance] = useState<string>("0.00");
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [copiedProfileUrl, setCopiedProfileUrl] = useState(false);

  // Real backend data states
  const [backendStats, setBackendStats] = useState<any>(null);
  const [backendAgents, setBackendAgents] = useState<any[]>([]);
  const [backendPurchased, setBackendPurchased] = useState<any[]>([]);
  const [backendReviews, setBackendReviews] = useState<any[]>([]);
  const [chatPreviewAgent, setChatPreviewAgent] = useState<any>(null);

  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
  const walletAddress = activeWallet?.address || "0x4A3bC4328F1274F292B45A832A895F31388F126e";

  useEffect(() => {
    if (authenticated) {
      fetchProfile();
      fetchBalance();
    } else {
      setLoading(false);
    }
  }, [authenticated, activeWallet]);

  const fetchProfile = async () => {
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.user) {
        setProfile({
          name: data.user.name || "Anonymous Creator",
          bio: data.user.bio || "Building AI agents for the decentralized future.",
        });
        setProfileAvatar(data.user.avatar || null);
        setBackendAgents(data.user.agents || []);
        if (data.stats) setBackendStats(data.stats);
        if (data.purchasedAgents) setBackendPurchased(data.purchasedAgents);
        if (data.reviewsList) setBackendReviews(data.reviewsList);
        // Pick first agent for the chat preview box
        if (data.user.agents?.length > 0) {
          setChatPreviewAgent(data.user.agents[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBalance = async () => {
    if (activeWallet?.address) {
      const bal = await getSafeWalletBalance(activeWallet.address);
      setBalance(bal);
    }
  };

  const copyAddress = (address: string, isMainWallet: boolean) => {
    navigator.clipboard.writeText(address);
    if (isMainWallet) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 2000);
    }
  };

  const shareProfile = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    navigator.clipboard.writeText(url);
    setCopiedProfileUrl(true);
    setTimeout(() => setCopiedProfileUrl(false), 2000);
  };

  if (loading) {
    return <Loading />;
  }

  // Profile data defaults & extensions based on user details
  const displayAvatar = profileAvatar || "/avatars/avatar_1.png";
  const displayTitle = "AI Automation Expert";
  const displayLevel = "Level 8 Creator";
  const memberSince = "Member since 2026";
  const ratingScore = "4.9";

  const stats = [
    { label: "Agents Published", value: backendStats?.agentsPublished ?? backendAgents.length, icon: Code, color: "text-blue-500 bg-blue-50" },
    { label: "Agents Purchased", value: backendStats?.agentsPurchased ?? backendPurchased.length, icon: Heart, color: "text-pink-500 bg-pink-50" },
    { label: "Total Sales", value: backendStats ? `$${backendStats.totalSales.toFixed(2)}` : "$0.00", icon: DollarSign, color: "text-green-500 bg-green-50" },
    { label: "Revenue", value: backendStats ? `$${backendStats.revenue.toFixed(2)}` : "$0.00", icon: TrendingUp, color: "text-purple-500 bg-purple-50" },
    { label: "Tasks Completed", value: backendStats?.tasksCompleted ?? 0, icon: CheckCircle, color: "text-emerald-500 bg-emerald-50" },
    { label: "Followers", value: 0, icon: Users, color: "text-indigo-500 bg-indigo-50" },
    { label: "Following", value: 0, icon: UserCheck, color: "text-orange-500 bg-orange-50" },
    { label: "Reviews", value: backendStats?.reviewsCount ?? backendReviews.length, icon: StarIcon, color: "text-yellow-500 bg-yellow-50" },
  ];

  const reputation = [
    { label: "Trust Score", value: "98%", status: "High" },
    { label: "Completion Rate", value: "99%", status: "Exceptional" },
    { label: "Average Response", value: "12 sec", status: "Instant" },
    { label: "Repeat Buyers", value: "68%", status: "Loyal" },
    { label: "Escrow Success", value: "100%", status: "Perfect" },
    { label: "Disputes", value: "1", status: "Resolved" },
  ];

  const skills = [
    "Python", "LangGraph", "CrewAI", "Groq", "OpenAI", "Solana",
    "Ethereum", "React", "Next.js", "Node.js", "Supabase", "RAG",
    "Vector Database", "Blockchain"
  ];

  const publishedAgents = backendAgents.length > 0 ? backendAgents : [
    { id: "demo-1", name: "Research Agent", avgRating: 5, totalOrders: 132, price: 0.019, category: "RESEARCH", description: "AI-powered research assistant" },
  ];

  const purchasedAgents = backendPurchased.length > 0 ? backendPurchased : [];

  const reviewsList = backendReviews.length > 0 ? backendReviews : [];

  const timeline = [
    { event: "Withdrew Earnings", time: "Today", desc: "0.25 ETH withdrawn to linked wallet.", icon: ArrowUpRight, color: "bg-green-500" },
    { event: "Received Review", time: "5 hours ago", desc: "5-star review left on Marketing Agent.", icon: StarIcon, color: "bg-yellow-500" },
    { event: "Completed Order", time: "Yesterday", desc: "Successfully completed deployment task for client.", icon: CheckCircle, color: "bg-blue-500" },
    { event: "Published Agent", time: "2 days ago", desc: "Listed SEO Agent in marketplace.", icon: Plus, color: "bg-purple-500" },
  ];

  const achievements = [
    { label: "Top Seller", icon: "🏆", color: "from-amber-100 to-yellow-200 border-amber-300 text-amber-800" },
    { label: "Early Creator", icon: "🚀", color: "from-blue-100 to-indigo-200 border-blue-300 text-blue-800" },
    { label: "100 Orders", icon: "💎", color: "from-cyan-100 to-blue-200 border-cyan-300 text-cyan-800" },
    { label: "5 Star Creator", icon: "⭐", color: "from-yellow-100 to-orange-200 border-yellow-300 text-yellow-800" },
    { label: "Trending Agent", icon: "🔥", color: "from-red-100 to-orange-200 border-red-300 text-red-800" },
    { label: "Verified", icon: "🛡️", color: "from-green-100 to-emerald-200 border-green-300 text-green-800" },
  ];

  const socials = [
    { name: "Website", url: "#", icon: Globe },
    { name: "GitHub", url: "#", icon: Code },
    { name: "LinkedIn", url: "#", icon: UserCheck },
    { name: "Twitter", url: "#", icon: MessageSquare },
    { name: "Discord", url: "#", icon: Share2 },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 pt-24">
        {/* Main Grid Layout */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: HERO & WALLET DETAILS (col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* HERO SECTION */}
            <div className="glass-card rounded-3xl p-6 border border-white text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-r from-purple-500 to-indigo-600 -z-10" />
              
              {/* Profile Image */}
              <motion.div
                initial={{ scale: 0.5, rotate: -15, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                whileHover={{ scale: 1.08, rotate: 3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="relative w-24 h-24 mx-auto mt-6 rounded-full border-4 border-white overflow-hidden shadow-md cursor-pointer group z-20"
              >
                <img src={displayAvatar} alt="Avatar" className="w-full h-auto aspect-square object-cover" />
                <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <span className="text-[10px] text-white font-black bg-purple-600/90 px-1.5 py-0.5 rounded-full uppercase tracking-wider">Creator</span>
                </div>
              </motion.div>
              
              <div className="flex items-center justify-center gap-1.5 mt-4">
                <h2 className="text-xl font-bold text-gray-900">{profile.name}</h2>
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-purple-100 text-purple-600" title="Verified Creator">
                  <CheckCircle className="w-4 h-4 fill-purple-100" />
                </span>
              </div>
              <p className="text-xs text-purple-600 font-bold bg-purple-50 px-2.5 py-0.5 rounded-full w-fit mx-auto mt-1 border border-purple-100">
                {displayTitle}
              </p>

              {/* Wallet Info Mini */}
              <div className="mt-5 p-3.5 bg-gray-50 rounded-2xl border border-gray-100 text-left">
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Creator Address</span>
                  <span className="text-purple-600 font-semibold">{displayLevel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-gray-600 font-semibold select-all">
                    {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                  </span>
                  <button
                    onClick={() => copyAddress(walletAddress, true)}
                    className="p-1 px-2.5 rounded-lg bg-white border border-gray-200 text-gray-400 hover:text-purple-600 text-[10px] font-bold shadow-sm transition-all"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Rating and Meta */}
              <div className="flex items-center justify-center gap-6 mt-4 py-3 border-y border-gray-100 text-sm">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="font-bold text-gray-900">{ratingScore} Rating</span>
                </div>
                <div className="flex items-center gap-1 text-gray-400 font-medium">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  <span className="text-xs">{memberSince}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2 mt-5">
                <button className="btn-primary py-2 text-xs font-bold justify-center">Follow</button>
                <button className="btn-ghost py-2 text-xs font-bold justify-center border border-gray-200 hover:bg-gray-50">Message</button>
                <button
                  onClick={shareProfile}
                  className="btn-ghost py-2 text-xs font-bold justify-center border border-gray-200 hover:bg-gray-50 text-gray-600 flex items-center gap-1 relative overflow-hidden"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedProfileUrl ? "Copied" : "Share"}</span>
                </button>
              </div>
            </div>

            {/* WALLET INFORMATION CARD */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-purple-600" />
                Wallet Information
              </h3>
              
              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400 font-medium">Connected Wallet</span>
                  <button 
                    onClick={() => copyAddress("0xA34fB2315678afecb367f032d93F642f64180a3E", false)}
                    className="font-mono text-gray-800 font-bold hover:text-purple-600 flex items-center gap-1 select-all"
                  >
                    0xA34f...92FE
                    {copiedWallet ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 text-gray-400" />}
                  </button>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400 font-medium">Network</span>
                  <span className="font-semibold text-gray-800">Base</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400 font-medium">Balance</span>
                  <span className="font-bold text-gray-900">{balance} ETH</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400 font-medium">USDC</span>
                  <span className="font-bold text-gray-900">342.88 USDC</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-2.5 text-xs font-bold text-center shadow-md shadow-purple-200">
                  Deposit
                </button>
                <button className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl py-2.5 text-xs font-bold text-center">
                  Withdraw
                </button>
              </div>
            </div>

            {/* ACHIEVEMENTS CARD */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-purple-600" />
                Achievements
              </h3>
              
              <div className="grid grid-cols-2 gap-2">
                {achievements.map((ach) => (
                  <div
                    key={ach.label}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border bg-gradient-to-br text-[10px] font-black tracking-tight ${ach.color}`}
                  >
                    <span className="text-sm leading-none">{ach.icon}</span>
                    <span>{ach.label}</span>
                  </div>
                ))}
              </div>
            </div>
            
          </div>

          {/* RIGHT COLUMN: BIO, STATS, SKILLS, REVIEWS & REPUTATION (col-span-8) */}
          <div className="lg:col-span-8 space-y-6">

            {/* BIO CARD */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-3">About</h3>
              <p className="text-sm text-gray-600 leading-relaxed font-medium whitespace-pre-line">
                {profile.bio}
              </p>
            </div>

            {/* STATISTICS GRID */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-4 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" />
                Statistics
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {stats.map((st) => (
                  <div key={st.label} className="p-4 rounded-2xl bg-gray-50/50 border border-gray-100 flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${st.color} flex items-center justify-center`}>
                      <st.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{st.label}</div>
                      <div className="text-lg font-black text-gray-900 mt-0.5">{st.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* REPUTATION CARD */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-600" />
                Reputation Card
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {reputation.map((rep) => (
                  <div key={rep.label} className="p-4 rounded-2xl bg-gradient-to-br from-white to-gray-50 border border-gray-100">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">{rep.label}</div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-black text-gray-900">{rep.value}</span>
                      <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                        {rep.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SKILLS CARD */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                <Code className="w-4 h-4 text-purple-600" />
                Skills & Technologies
              </h3>
              
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3.5 py-1.5 bg-purple-50/50 hover:bg-purple-50 text-purple-700 text-xs font-bold rounded-xl border border-purple-100/50 transition-colors"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* PUBLISHED AGENTS GRID */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-4 mb-4 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-600" />
                  Published Agents
                </span>
                <span className="text-[10px] font-black text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  {publishedAgents.length} Agents
                </span>
              </h3>
              
              {publishedAgents.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs font-semibold">
                  No published agents yet.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {publishedAgents.map((ag: any) => (
                    <div key={ag.id || ag.name} className="group border border-gray-100 bg-white rounded-2xl p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-xl">
                          {ag.category === "RESEARCH" ? "🔍" : ag.category === "MARKETING" ? "📢" : ag.category === "CODING" ? "💻" : ag.category === "BUSINESS" ? "💼" : "🤖"}
                        </div>
                        <Link
                          href={`/agent/${ag.id}`}
                          className="text-[9px] font-black text-purple-600 bg-purple-50 px-2 py-1 rounded-lg border border-purple-100 hover:bg-purple-100 transition-colors"
                        >
                          View →
                        </Link>
                      </div>
                      <h4 className="font-bold text-gray-900 text-sm group-hover:text-purple-600 transition-colors">{ag.name}</h4>
                      {ag.description && (
                        <p className="text-[10px] text-gray-400 font-medium mt-1 line-clamp-2">{ag.description}</p>
                      )}
                      <div className="flex items-center gap-0.5 mt-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-3 h-3 ${i < Math.round(ag.avgRating || 0) ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}`} />
                        ))}
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50 text-xs">
                        <span className="text-gray-400 font-medium">{ag.totalOrders} Sales</span>
                        <span className="font-black text-purple-600">{ag.price} ETH</span>
                      </div>

                      {/* Trial Chat Box */}
                      <div className="mt-3 relative">
                        <CreatorAgentChatBox agent={ag} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PURCHASED AGENTS & TIMELINE SIDE-BY-SIDE */}
            <div className="grid sm:grid-cols-2 gap-6">
              
              {/* Purchased Agents */}
              <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
                <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-purple-600" />
                  Purchased Agents
                </h3>
                
                {purchasedAgents.length === 0 ? (
                  <div className="text-center py-6 text-gray-400 text-[10px] font-semibold">
                    No purchased agents yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {purchasedAgents.map((ag: any) => (
                      <Link key={ag.id} href={`/agent/${ag.id}`} className="p-3 bg-gray-50 rounded-2xl border border-gray-100 text-center flex flex-col items-center hover:border-purple-200 hover:bg-purple-50/20 transition-all">
                        <span className="text-2xl mb-1">
                          {ag.category === "RESEARCH" ? "🔍" : ag.category === "MARKETING" ? "📢" : ag.category === "CODING" ? "💻" : ag.category === "BUSINESS" ? "💼" : "🤖"}
                        </span>
                        <span className="text-[10px] font-bold text-gray-800">{ag.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Activity Timeline */}
              <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
                <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-600" />
                  Activity Timeline
                </h3>
                
                <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-purple-100">
                  {timeline.map((item) => (
                    <div key={item.event} className="flex gap-3 relative z-10">
                      <div className={`w-6 h-6 rounded-full ${item.color} flex items-center justify-center text-white flex-shrink-0 shadow-sm`}>
                        <item.icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-gray-900">{item.event}</h4>
                          <span className="text-[10px] text-gray-400 font-bold">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5 font-medium">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* REVIEWS */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4">Reviews ({reviewsList.length})</h3>
              
              {reviewsList.length === 0 ? (
                <div className="text-center py-6 text-gray-400 text-[10px] font-semibold">
                  No reviews yet. Be the first!
                </div>
              ) : (
                <div className="space-y-4">
                  {reviewsList.map((rev: any, i: number) => (
                    <div key={i} className="border-b border-gray-100 last:border-0 pb-4 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {rev.reviewer?.avatar ? (
                            <img src={rev.reviewer.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-xs font-bold text-purple-700">
                              {(rev.reviewer?.name || "A")[0]}
                            </div>
                          )}
                          <span className="text-xs font-bold text-gray-700">{rev.reviewer?.name || "Anonymous"}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, idx) => (
                            <Star key={idx} className={`w-3 h-3 ${idx < rev.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}`} />
                          ))}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-gray-600 leading-relaxed font-medium pl-7">
                          "{rev.comment}"
                        </p>
                      )}
                      <div className="text-[9px] text-gray-400 font-bold pl-7 uppercase tracking-wider">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SOCIAL LINKS */}
            <div className="glass-card rounded-3xl p-6 border border-white shadow-sm flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Connect & Follow</span>
              <div className="flex items-center gap-3">
                {socials.map((soc) => (
                  <a
                    key={soc.name}
                    href={soc.url}
                    title={soc.name}
                    className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-gray-500 hover:text-purple-600 hover:bg-purple-50 transition-all flex items-center justify-center shadow-sm"
                  >
                    <soc.icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
