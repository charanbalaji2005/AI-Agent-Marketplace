"use client";

import { useState, useEffect } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ethers } from "ethers";
import { config } from "@/lib/config";
import {
  User, Wallet, Shield, Lock, Eye, Bell, Cpu, Briefcase, ShoppingBag, Link as LinkIcon,
  CreditCard, Key, Palette, Sliders, HardDrive, FileText, Trash2, Check, Copy, HelpCircle,
  Moon, Sun, Laptop, Plus, Globe, Mail, Phone, MapPin, RefreshCw, LogOut, Loader2, AlertCircle,
  ExternalLink, ChevronRight, X
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { formatAddress, getSafeWalletBalance } from "@/lib/contracts";

type TabId =
  | "account"
  | "wallet"
  | "security"
  | "privacy"
  | "notifications"
  | "ai"
  | "creator"
  | "buyer"
  | "blockchain"
  | "payments"
  | "connected"
  | "api"
  | "appearance"
  | "accessibility"
  | "data"
  | "legal"
  | "danger";

interface SettingItem {
  id: TabId;
  label: string;
  icon: any;
}

export default function SettingsPage() {
  const { authenticated, login, logout, user, linkEmail, linkGoogle, linkGithub, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabId>("account");
  const [copied, setCopied] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSaved, setAccountSaved] = useState(false);
  const [apiKey, setApiKey] = useState<string>("");
  const [balance, setBalance] = useState<string>("0.56");
  const [autoWithdraw, setAutoWithdraw] = useState(true);
  const [loginAlerts, setLoginAlerts] = useState(true);
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);

  const activeWallet = wallets.find((w) => w.walletClientType !== "privy") || wallets[0];
  const walletAddress = activeWallet?.address;

  useEffect(() => {
    if (authenticated && walletAddress) {
      const fetchBalance = async () => {
        const bal = await getSafeWalletBalance(walletAddress);
        setBalance(bal);
      };
      fetchBalance();
      const interval = setInterval(fetchBalance, 15000);
      return () => clearInterval(interval);
    }
  }, [authenticated, walletAddress]);

  // Input states
  const [name, setName] = useState("");
  const [username, setUsername] = useState("johndoe_ai");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (authenticated) {
      fetchProfile();
    }
  }, [authenticated]);

  const fetchProfile = async () => {
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setName(data.user.name || "");
          setBio(data.user.bio || "");
          setEmail(data.user.email || "");
          if (data.user.walletAddress) {
            setUsername(data.user.walletAddress.slice(0, 12).toLowerCase());
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };
  const [phone, setPhone] = useState("+1 (555) 019-2834");
  const [country, setCountry] = useState("United States");
  const [language, setLanguage] = useState("English (US)");
  const [timezone, setTimezone] = useState("UTC -8 (PST)");

  // Toggle states
  const [privacyPublic, setPrivacyPublic] = useState(true);
  const [privacyShowWallet, setPrivacyShowWallet] = useState(true);
  const [privacyShowRevenue, setPrivacyShowRevenue] = useState(false);
  const [privacyShowPurchases, setPrivacyShowPurchases] = useState(true);
  const [privacyShowFollowers, setPrivacyShowFollowers] = useState(true);
  const [privacyAllowMessages, setPrivacyAllowMessages] = useState(true);
  const [privacyHideActivity, setPrivacyHideActivity] = useState(false);
  
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifPush, setNotifPush] = useState(false);
  const [notifOrders, setNotifOrders] = useState(true);
  const [notifEscrow, setNotifEscrow] = useState(true);
  const [notifPayments, setNotifOrders2] = useState(true);
  const [notifReviews, setNotifReviews] = useState(true);
  const [notifApproved, setNotifApproved] = useState(true);
  const [notifDisputes, setNotifDisputes] = useState(true);
  const [notifWeekly, setNotifWeekly] = useState(false);
  const [notifMarketing, setNotifMarketing] = useState(false);

  const [aiModel, setAiModel] = useState("Groq (Llama 3.3/3.1)");
  const [aiTemp, setAiTemp] = useState(0.7);
  const [aiTokenLimit, setAiTokenLimit] = useState(4096);
  const [aiStreaming, setAiStreaming] = useState(true);
  const [aiRetry, setAiRetry] = useState(true);
  const [aiReasoning, setAiReasoning] = useState(false);
  const [aiFast, setAiFast] = useState(true);
  const [aiAccuracy, setAiAccuracy] = useState(false);

  const [creatorDefaultPrice, setCreatorDefaultPrice] = useState("0.005");
  const [creatorRoyalty, setCreatorRoyalty] = useState(10);
  const [creatorAutoPublish, setCreatorAutoPublish] = useState(true);
  const [creatorDraftVisible, setCreatorDraftVisible] = useState(false);

  const [buyerReleaseEscrow, setBuyerReleaseEscrow] = useState(true);
  const [buyerReminder, setBuyerReminder] = useState(true);

  const [bcChain, setBcChain] = useState("Ethereum");
  const [bcGas, setBcGas] = useState("Standard");
  const [bcAutoSign, setBcAutoSign] = useState(false);

  const [appTheme, setAppTheme] = useState("system");
  const [appAccent, setAppAccent] = useState("purple");
  const [appCompact, setAppCompact] = useState(false);
  const [appAnimations, setAppAnimations] = useState(true);
  const [appReducedMotion, setAppReducedMotion] = useState(false);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Sign in to access settings</h2>
          <button onClick={login} className="btn-primary">Connect Wallet</button>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const saveAccountChanges = async () => {
    setSavingAccount(true);
    setAccountSaved(false);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          bio,
        }),
      });
      if (res.ok) {
        setAccountSaved(true);
        setTimeout(() => setAccountSaved(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingAccount(false);
    }
  };

  const copyWalletAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateApiKey = () => {
    const key = "ab_key_" + Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    setApiKey(key);
  };

  const TABS: SettingItem[] = [
    { id: "account", label: "Account", icon: User },
    { id: "wallet", label: "Wallet", icon: Wallet },
    { id: "security", label: "Security", icon: Shield },
    { id: "privacy", label: "Privacy", icon: Eye },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "ai", label: "AI Preferences", icon: Cpu },
    { id: "creator", label: "Creator Settings", icon: Briefcase },
    { id: "buyer", label: "Buyer Settings", icon: ShoppingBag },
    { id: "blockchain", label: "Blockchain Settings", icon: LinkIcon },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "connected", label: "Connected Accounts", icon: LinkIcon },
    { id: "api", label: "API & Developer", icon: Key },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "accessibility", label: "Accessibility", icon: Sliders },
    { id: "data", label: "Data Management", icon: HardDrive },
    { id: "legal", label: "Legal", icon: FileText },
    { id: "danger", label: "Danger Zone", icon: Trash2 },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 pt-24">
        <h1 className="text-2xl font-black text-gray-900 mb-6">Settings</h1>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* SIDEBAR TABS (col-span-3) */}
          <div className="lg:col-span-3 bg-white rounded-3xl border border-gray-100 p-4 shadow-sm overflow-x-auto lg:overflow-x-visible flex lg:flex-col gap-1 lg:max-h-[calc(100vh-140px)] sticky top-20 scrollbar-none">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold text-left transition-all flex-shrink-0 lg:flex-shrink ${
                    isActive
                      ? "bg-purple-50 text-purple-700 border-l-2 border-purple-600 shadow-sm"
                      : "text-gray-500 hover:text-purple-600 hover:bg-gray-50"
                  } ${tab.id === "danger" ? "text-red-500 hover:bg-red-50 hover:text-red-700" : ""}`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-purple-600" : "text-gray-400"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* RIGHT CONTENT WORKSPACE (col-span-9) */}
          <div className="lg:col-span-9 bg-white rounded-3xl border border-gray-100 p-8 shadow-sm min-h-[500px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                
                {/* 1. ACCOUNT */}
                {activeTab === "account" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Account Settings</h2>
                    
                    {/* Profile Picture Upload Mock */}
                    <div className="flex items-center gap-4">
                      <motion.div
                        initial={{ scale: 0.8, rotate: -5, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                        className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center text-2xl border border-purple-200 overflow-hidden shadow-inner cursor-pointer"
                      >
                        {user?.google?.name ? (
                          <span className="text-purple-700 font-extrabold text-xl">{user.google.name[0].toUpperCase()}</span>
                        ) : "🤖"}
                      </motion.div>
                      <div>
                        <button className="p-2 px-4 rounded-xl border border-purple-200 text-purple-600 hover:bg-purple-50 text-xs font-bold shadow-sm transition-colors">
                          Change Profile Picture
                        </button>
                        <p className="text-[10px] text-gray-400 mt-1 font-medium">JPG, PNG or WEBP. Max 2MB.</p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Full Name</label>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Username</label>
                        <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Bio</label>
                        <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none bg-white" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Email Address</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Phone Number</label>
                        <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Country</label>
                        <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Language</label>
                        <input type="text" value={language} onChange={(e) => setLanguage(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Timezone</label>
                        <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>UTC -8 (PST)</option>
                          <option>UTC +0 (GMT)</option>
                          <option>UTC +5:30 (IST)</option>
                          <option>UTC +8 (SGT)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-3">
                      <button onClick={saveAccountChanges} className="btn-primary flex items-center gap-2 py-2.5 px-6 font-bold shadow-md shadow-purple-100">
                        {savingAccount ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
                      </button>
                      {accountSaved && (
                        <span className="text-xs font-bold text-green-600 flex items-center gap-1.5 bg-green-50 px-3 py-1.5 rounded-xl border border-green-100">
                          <Check className="w-3.5 h-3.5" />
                          Changes saved successfully!
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. WALLET */}
                {activeTab === "wallet" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Wallet Settings</h2>
                    
                    <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Connected Account Wallet</span>
                        </div>
                        <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100">
                          Primary
                        </span>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="font-mono text-sm font-semibold text-gray-700 select-all">
                          {activeWallet?.address || "0x4A3bC4328F1274F292B45A832A895F31388F126e"}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => copyWalletAddress(activeWallet?.address || "0x4A3bC4328F1274F292B45A832A895F31388F126e")}
                            className="p-2 px-3 rounded-xl border border-gray-200 hover:border-purple-200 text-xs font-bold shadow-sm bg-white hover:text-purple-600 flex items-center gap-1 transition-all"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                            <span>{copied ? "Copied" : "Copy Address"}</span>
                          </button>
                          <button onClick={logout} className="p-2 px-3 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 text-xs font-bold shadow-sm bg-white transition-colors">
                            Disconnect
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Network</label>
                        <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold text-gray-700">
                          {config.network.name}
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Sepolia Balance</label>
                        <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl text-sm font-bold text-purple-750">
                          {balance} ETH
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Default Payment Token</label>
                        <select className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>ETH (Ethereum)</option>
                          <option>USDC (USD Coin)</option>
                        </select>
                      </div>
                      
                      <div className="sm:col-span-2 p-5 border border-gray-100 rounded-2xl bg-white space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-xs font-bold text-gray-900">Auto Withdraw</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5">Automatically withdraw earnings above threshold to a custom external address.</p>
                          </div>
                          <label className="switch-container">
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={autoWithdraw}
                              onChange={(e) => setAutoWithdraw(e.target.checked)}
                            />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                        
                        <div>
                          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Withdrawal Address</label>
                          <input type="text" placeholder="Enter external wallet address (e.g. 0x...)" className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SECURITY */}
                {activeTab === "security" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Security</h2>
                    
                    <div className="space-y-5">
                      <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div>
                          <h3 className="text-xs font-bold text-gray-900">Two-Factor Authentication (2FA)</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5">Add an extra layer of security to your account using Google Authenticator.</p>
                        </div>
                        <button className="btn-ghost border border-gray-200 text-xs font-bold px-4 py-2 rounded-xl hover:bg-gray-100">
                          Enable
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div>
                          <h3 className="text-xs font-bold text-gray-900">Passkeys</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5">Log in securely using biometric recognition (fingerprint or face recognition).</p>
                        </div>
                        <button className="btn-ghost border border-gray-200 text-xs font-bold px-4 py-2 rounded-xl hover:bg-gray-100">
                          Setup
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div>
                          <h3 className="text-xs font-bold text-gray-900">Login Alerts</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5">Receive immediate email alerts when login happens from a new device.</p>
                        </div>
                        <label className="switch-container">
                          <input
                            type="checkbox"
                            checked={loginAlerts}
                            onChange={(e) => setLoginAlerts(e.target.checked)}
                          />
                          <div className="switch-toggle" />
                        </label>
                      </div>

                      <div className="p-5 border border-gray-100 rounded-2xl space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                          <h3 className="text-xs font-bold text-gray-900">Active Sessions</h3>
                          <button className="text-xs font-bold text-red-500 hover:underline">Logout All Devices</button>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <div>
                              <p className="font-bold text-gray-700">Windows Chrome (Current Session)</p>
                              <p className="text-[10px] text-gray-400">IP: 192.168.1.42 · New York, US</p>
                            </div>
                            <span className="text-[10px] text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-bold">Active</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <div>
                              <p className="font-bold text-gray-700">iPhone 14 Safari</p>
                              <p className="text-[10px] text-gray-400">IP: 182.16.24.12 · New York, US</p>
                            </div>
                            <span className="text-[10px] text-gray-400">2 hours ago</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. PRIVACY */}
                {activeTab === "privacy" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Privacy</h2>
                    
                    <div className="space-y-4">
                      {[
                        { label: "Public Profile", desc: "Allow anyone to view your profile and published agents.", checked: privacyPublic, set: setPrivacyPublic },
                        { label: "Show Wallet", desc: "Display connected wallet hash on your public profile.", checked: privacyShowWallet, set: setPrivacyShowWallet },
                        { label: "Show Revenue", desc: "Display total earnings and listing volumes publicly.", checked: privacyShowRevenue, set: setPrivacyShowRevenue },
                        { label: "Show Purchases", desc: "Show your purchased agents in the profile activity section.", checked: privacyShowPurchases, set: setPrivacyShowPurchases },
                        { label: "Show Followers", desc: "List followers and following tabs on your public profile.", checked: privacyShowFollowers, set: setPrivacyShowFollowers },
                        { label: "Allow Messages", desc: "Enable message buttons for users to initiate inquiries.", checked: privacyAllowMessages, set: setPrivacyAllowMessages },
                        { label: "Hide Activity", desc: "Keep timeline logs (orders completed, withdraws) private.", checked: privacyHideActivity, set: setPrivacyHideActivity },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                          <div>
                            <h3 className="text-xs font-bold text-gray-900">{item.label}</h3>
                            <p className="text-[10px] text-gray-400 mt-0.5">{item.desc}</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" checked={item.checked} onChange={(e) => item.set(e.target.checked)} />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                      ))}

                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Profile Visibility</label>
                        <select className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>Everyone (Public)</option>
                          <option>Only Logged In Users</option>
                          <option>Only Buyers & Collaborators</option>
                          <option>Private (Only Me)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. NOTIFICATIONS */}
                {activeTab === "notifications" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Notifications</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between p-4 bg-purple-50/50 border border-purple-100 rounded-2xl">
                        <div>
                          <h3 className="text-xs font-bold text-purple-900">Email Notifications</h3>
                          <p className="text-[10px] text-purple-500/80 mt-0.5">Receive digests and updates in your email.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={notifEmail} onChange={(e) => setNotifEmail(e.target.checked)} />
                          <div className="switch-toggle-purple" />
                        </label>
                      </div>
                      
                      <div className="flex items-center justify-between p-4 bg-purple-50/50 border border-purple-100 rounded-2xl">
                        <div>
                          <h3 className="text-xs font-bold text-purple-900">Push Notifications</h3>
                          <p className="text-[10px] text-purple-500/80 mt-0.5">Show notifications directly in the browser.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={notifPush} onChange={(e) => setNotifPush(e.target.checked)} />
                          <div className="switch-toggle-purple" />
                        </label>
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-gray-100 pt-5">
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Notification Triggers</h3>
                      
                      {[
                        { label: "New Orders", desc: "Notify me when a buyer purchases one of my published agents.", checked: notifOrders, set: setNotifOrders },
                        { label: "Escrow Updates", desc: "Notify me when funds are deposited, locked, or released on-chain.", checked: notifEscrow, set: setNotifEscrow },
                        { label: "Payments", desc: "Notify me on successful earnings transfers and invoice confirmations.", checked: notifPayments, set: setNotifOrders2 },
                        { label: "Reviews", desc: "Get notifications when buyers leave feedback on completed agent tasks.", checked: notifReviews, set: setNotifReviews },
                        { label: "Agent Approved", desc: "Receive alerts when listed agents pass compliance reviews and go active.", checked: notifApproved, set: setNotifApproved },
                        { label: "Disputes", desc: "Notify immediately if an escrow dispute or arbitration is filed.", checked: notifDisputes, set: setNotifDisputes },
                        { label: "Weekly Report", desc: "Send weekly account digest and agent metrics overview.", checked: notifWeekly, set: setNotifWeekly },
                        { label: "Marketing Emails", desc: "Receive recommendations and feature update newsletters.", checked: notifMarketing, set: setNotifMarketing },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between p-3 bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-xl">
                          <div>
                            <h4 className="text-xs font-bold text-gray-800">{item.label}</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5">{item.desc}</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" checked={item.checked} onChange={(e) => item.set(e.target.checked)} />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. AI PREFERENCES */}
                {activeTab === "ai" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">AI Preferences</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Preferred AI Model</label>
                        <select value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>Groq (Llama 3.3/3.1)</option>
                          <option>GPT-4o (OpenAI)</option>
                          <option>Claude 3.5 Sonnet (Anthropic)</option>
                          <option>Gemini 1.5 Pro (Google)</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Token Limit</label>
                        <input type="number" value={aiTokenLimit} onChange={(e) => setAiTokenLimit(parseInt(e.target.value))} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex justify-between items-center mb-2">
                          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Default Temperature: {aiTemp}</label>
                          <span className="text-[10px] text-purple-600 font-bold bg-purple-50 px-2 py-0.5 rounded">
                            {aiTemp < 0.4 ? "Precise/Code" : aiTemp < 0.8 ? "Balanced" : "Creative"}
                          </span>
                        </div>
                        <input type="range" min="0" max="2" step="0.1" value={aiTemp} onChange={(e) => setAiTemp(parseFloat(e.target.value))} className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-purple-600" />
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-gray-100 pt-5">
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Inference Features</h3>
                      
                      {[
                        { label: "Streaming Response", desc: "Stream tokens in real-time as the agent processes orders.", checked: aiStreaming, set: setAiStreaming },
                        { label: "Auto Retry", desc: "Automatically retry failed LLM inference calls on rate-limits.", checked: aiRetry, set: setAiRetry },
                        { label: "Reasoning Mode", desc: "Enable chain-of-thought verbose model reasoning.", checked: aiReasoning, set: setAiReasoning },
                        { label: "Fast Mode", desc: "Prioritize inference speeds (runs via Groq Llama 3.1 8B).", checked: aiFast, set: setAiFast },
                        { label: "High Accuracy Mode", desc: "Prioritize accuracy over speed (runs via Llama 3.3 70B).", checked: aiAccuracy, set: setAiAccuracy },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between p-3 bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-xl">
                          <div>
                            <h4 className="text-xs font-bold text-gray-800">{item.label}</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5">{item.desc}</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" checked={item.checked} onChange={(e) => item.set(e.target.checked)} />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. CREATOR SETTINGS */}
                {activeTab === "creator" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Creator Settings</h2>
                    
                    <div className="p-5 border border-purple-100 rounded-2xl bg-purple-50/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-purple-900">Creator Verification</h3>
                        <p className="text-[10px] text-purple-600/80 mt-0.5">Submit verification forms to receive the Verified Creator badge.</p>
                      </div>
                      <span className="text-[10px] font-black text-green-700 bg-green-100 border border-green-200 px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                        Verified Creator
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Default Agent Price (ETH)</label>
                        <input type="text" value={creatorDefaultPrice} onChange={(e) => setCreatorDefaultPrice(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                      </div>
                      
                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Royalty Fee: {creatorRoyalty}%</label>
                        </div>
                        <input type="range" min="0" max="25" step="1" value={creatorRoyalty} onChange={(e) => setCreatorRoyalty(parseInt(e.target.value))} className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-purple-600 mt-2" />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Revenue Dashboard Link</label>
                        <button className="btn-ghost border border-gray-200 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1 hover:bg-gray-50">
                          Open Analytics Portal <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Tax Information (W-8BEN / W-9)</label>
                        <input type="text" placeholder="Status: Not Submitted" className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" disabled />
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-gray-100 pt-5">
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Publishing Behavior</h3>
                      
                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Auto Publish</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Instantly list agents in the marketplace as soon as verification completes.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={creatorAutoPublish} onChange={(e) => setCreatorAutoPublish(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Draft Visibility</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Allow partners to view agent config drafts before final publication.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={creatorDraftVisible} onChange={(e) => setCreatorDraftVisible(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* 8. BUYER SETTINGS */}
                {activeTab === "buyer" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Buyer Settings</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Favorite Categories</label>
                        <div className="flex flex-wrap gap-1.5">
                          {["Coding", "Data Analysis", "Research"].map((cat) => (
                            <span key={cat} className="px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg text-[10px] font-bold border border-purple-100">
                              {cat}
                            </span>
                          ))}
                          <button className="p-1 px-2 rounded-lg border border-dashed border-gray-200 text-gray-400 hover:text-purple-600 text-[10px] font-bold flex items-center gap-0.5">
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Default Currency</label>
                        <select className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>USD ($)</option>
                          <option>ETH (Ξ)</option>
                          <option>EUR (€)</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 space-y-3 border-t border-gray-100 pt-4">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Default Escrow Automation</h3>
                        
                        <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                          <div>
                            <h4 className="text-xs font-bold text-gray-800">Auto Release Escrow</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5">Release payment automatically 3 days after delivery if no review or dispute is created.</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" checked={buyerReleaseEscrow} onChange={(e) => setBuyerReleaseEscrow(e.target.checked)} />
                            <div className="switch-toggle" />
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                          <div>
                            <h4 className="text-xs font-bold text-gray-800">Review Reminder</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5">Send a prompt email notification requesting reviews for finished orders.</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" checked={buyerReminder} onChange={(e) => setBuyerReminder(e.target.checked)} />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. BLOCKCHAIN SETTINGS */}
                {activeTab === "blockchain" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Blockchain Settings</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Preferred Network</label>
                        <select value={bcChain} onChange={(e) => setBcChain(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>Ethereum</option>
                          <option>Base</option>
                          <option>Polygon</option>
                          <option>Solana</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Gas Preference</label>
                        <select value={bcGas} onChange={(e) => setBcGas(e.target.value)} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
                          <option>Standard</option>
                          <option>Fast (More expensive)</option>
                          <option>Economy (Slower)</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Custom RPC Endpoint</label>
                        <input type="text" value={config.network.rpcUrl} className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono" />
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-gray-100 pt-5">
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Automated Signing</h3>
                      
                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Auto Sign Transactions</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Permit session keys to auto-sign escrow orders below 0.01 ETH without wallet prompts.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={bcAutoSign} onChange={(e) => setBcAutoSign(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">WalletConnect Session</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Manage external links and bridge signatures via WalletConnect protocol.</p>
                        </div>
                        <button className="btn-ghost border border-gray-200 text-xs font-bold px-3 py-1.5 rounded-xl hover:bg-gray-100">
                          Bridge Wallet
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 10. PAYMENTS */}
                {activeTab === "payments" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Payments & Escrow</h2>
                    
                    <div className="grid sm:grid-cols-4 gap-4">
                      <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl">
                        <div className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Wallet Balance</div>
                        <div className="text-lg font-black text-purple-750 mt-1">{balance} ETH</div>
                      </div>
                      <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Escrow Balance</div>
                        <div className="text-lg font-black text-gray-900 mt-1">0.00 ETH</div>
                      </div>
                      <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Locked Funds</div>
                        <div className="text-lg font-black text-gray-900 mt-1">0.005 ETH</div>
                      </div>
                      <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Earned</div>
                        <div className="text-lg font-black text-gray-900 mt-1">0.84 ETH</div>
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-gray-100 pt-5">
                      <div className="flex justify-between items-center">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Transaction History</h3>
                        <button className="text-xs font-bold text-purple-600 hover:underline">Download Invoices</button>
                      </div>
                      
                      <div className="overflow-x-auto border border-gray-100 rounded-2xl bg-white shadow-inner">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 font-bold">
                              <th className="p-3">Type</th>
                              <th className="p-3">Tx Hash</th>
                              <th className="p-3">Amount</th>
                              <th className="p-3">Status</th>
                              <th className="p-3">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 font-medium">
                            <tr>
                              <td className="p-3 font-bold text-purple-600">WITHDRAW</td>
                              <td className="p-3 font-mono text-gray-400">0xab82...f94b</td>
                              <td className="p-3 text-gray-800">0.25 ETH</td>
                              <td className="p-3"><span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">Success</span></td>
                              <td className="p-3 text-gray-400">Today</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-bold text-blue-600">ESCROW LOCK</td>
                              <td className="p-3 font-mono text-gray-400">0x28f9...39ab</td>
                              <td className="p-3 text-gray-800">0.005 ETH</td>
                              <td className="p-3"><span className="text-[10px] font-bold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Locked</span></td>
                              <td className="p-3 text-gray-400">Yesterday</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 11. CONNECTED ACCOUNTS */}
                {activeTab === "connected" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Connected Accounts</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      {[
                        { name: "Google", desc: "Link your Google account for single sign-on authentication.", connected: !!user?.google?.email, action: linkGoogle },
                        { name: "GitHub", desc: "Link your GitHub account to sync profile details and verify repository skills.", connected: !!user?.github?.username, action: linkGithub },
                        { name: "Discord", desc: "Connect Discord to join the community channels directly.", connected: false, action: null },
                        { name: "Twitter", desc: "Connect Twitter/X to post listings directly.", connected: false, action: null },
                        { name: "LinkedIn", desc: "Verify your professional experience page.", connected: false, action: null },
                        { name: "Telegram", desc: "Receive real-time order alerts via telegram bot.", connected: false, action: null },
                        { name: "Notion", desc: "Sync custom workflow tasks and summaries.", connected: false, action: null },
                        { name: "Slack", desc: "Verify workspace integrations.", connected: false, action: null },
                      ].map((acc) => (
                        <div key={acc.name} className="p-4 border border-gray-100 rounded-2xl flex items-center justify-between gap-4">
                          <div>
                            <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                              <span>{acc.name === "Google" ? "🔵" : acc.name === "GitHub" ? "⚫" : "🟣"}</span>
                              {acc.name}
                            </h3>
                            <p className="text-[10px] text-gray-400 mt-1 leading-relaxed font-medium">{acc.desc}</p>
                          </div>
                          
                          <button
                            onClick={acc.action || (() => {})}
                            disabled={acc.connected}
                            className={`p-2 px-3 rounded-xl text-xs font-bold shadow-sm transition-colors ${
                              acc.connected
                                ? "bg-green-50 border border-green-200 text-green-600 cursor-default"
                                : "border border-gray-200 hover:bg-gray-50 text-gray-700 bg-white"
                            }`}
                          >
                            {acc.connected ? "Connected" : "Connect"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 12. API & DEVELOPER */}
                {activeTab === "api" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">API & Developer Settings</h2>
                    
                    <div className="p-5 border border-gray-100 rounded-2xl bg-white space-y-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-xs font-bold text-gray-900">Developer API Keys</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5">Use API keys to programmatically query agent ratings, trigger executions, or list new configurations.</p>
                        </div>
                        <button onClick={generateApiKey} className="btn-primary py-2 px-4 text-xs font-bold shadow-md shadow-purple-100 flex items-center gap-1">
                          <Plus className="w-3.5 h-3.5" /> Generate Key
                        </button>
                      </div>

                      {apiKey && (
                        <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                          <span className="font-mono text-xs text-gray-700 font-bold select-all">{apiKey}</span>
                          <button onClick={() => { navigator.clipboard.writeText(apiKey); }} className="text-xs font-bold text-purple-600 hover:underline">Copy</button>
                        </div>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Webhook URL</label>
                        <input type="text" placeholder="https://yourdomain.com/api/webhook" className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono" />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Webhook Secret</label>
                        <input type="password" value="whsec_xxxxxxxxxxxxxxxxxxxx" className="input-field w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white font-mono" disabled />
                      </div>
                      
                      <div className="sm:col-span-2 text-xs text-gray-400 font-semibold space-y-1">
                        <p>Rate Limit: <span className="text-gray-800">120 requests/min</span></p>
                        <p>OAuth Status: <span className="text-gray-800">No Apps Registered</span></p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 13. APPEARANCE */}
                {activeTab === "appearance" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Appearance</h2>
                    
                    <div className="grid sm:grid-cols-3 gap-4">
                      <button
                        onClick={() => setAppTheme("light")}
                        className={`p-5 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all ${
                          appTheme === "light" ? "border-purple-600 bg-purple-50/20" : "border-gray-100 bg-white hover:bg-gray-50"
                        }`}
                      >
                        <Sun className="w-6 h-6 text-yellow-500" />
                        <span className="text-xs font-bold text-gray-850">Light Mode</span>
                      </button>
                      
                      <button
                        onClick={() => setAppTheme("dark")}
                        className={`p-5 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all ${
                          appTheme === "dark" ? "border-purple-600 bg-purple-50/20" : "border-gray-100 bg-white hover:bg-gray-50"
                        }`}
                      >
                        <Moon className="w-6 h-6 text-purple-600" />
                        <span className="text-xs font-bold text-gray-850">Dark Mode</span>
                      </button>

                      <button
                        onClick={() => setAppTheme("system")}
                        className={`p-5 rounded-2xl border text-center flex flex-col items-center gap-2 transition-all ${
                          appTheme === "system" ? "border-purple-600 bg-purple-50/20" : "border-gray-100 bg-white hover:bg-gray-50"
                        }`}
                      >
                        <Laptop className="w-6 h-6 text-gray-500" />
                        <span className="text-xs font-bold text-gray-850">System Default</span>
                      </button>
                    </div>

                    <div className="space-y-4 border-t border-gray-100 pt-5">
                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Compact Mode</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Compress card padding and text heights to fit more content on-screen.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={appCompact} onChange={(e) => setAppCompact(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Enable Page Animations</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Show smooth transitions and scale effects between pages and dashboard panels.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={appAnimations} onChange={(e) => setAppAnimations(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <div>
                          <h4 className="text-xs font-bold text-gray-800">Reduced Motion</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Disable intensive transitions to align with browser motion settings.</p>
                        </div>
                        <label className="switch-container">
                          <input type="checkbox" checked={appReducedMotion} onChange={(e) => setAppReducedMotion(e.target.checked)} />
                          <div className="switch-toggle" />
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* 14. ACCESSIBILITY */}
                {activeTab === "accessibility" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Accessibility</h2>
                    
                    <div className="space-y-4">
                      {[
                        { label: "Keyboard Navigation", desc: "Allow tab keys and shortcuts to navigate all active controls." },
                        { label: "Screen Reader Support", desc: "Optimize alt text tags and HTML layout descriptions for screen readers." },
                        { label: "High Contrast Layout", desc: "Increase color contrast between texts and backgrounds." },
                        { label: "Color Blind Mode", desc: "Adjust filter badge outlines to assist color distinction." },
                        { label: "Captions & Audio Descriptions", desc: "Show subtitles on user tutorials and demo recordings." },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                          <div>
                            <h3 className="text-xs font-bold text-gray-900">{item.label}</h3>
                            <p className="text-[10px] text-gray-400 mt-0.5">{item.desc}</p>
                          </div>
                          <label className="switch-container">
                            <input type="checkbox" />
                            <div className="switch-toggle" />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 15. DATA MANAGEMENT */}
                {activeTab === "data" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Data Management</h2>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="p-4 border border-gray-100 rounded-2xl space-y-3">
                        <h3 className="text-xs font-bold text-gray-900">Export Personal Data</h3>
                        <p className="text-[10px] text-gray-400 leading-relaxed font-medium">Download a complete JSON file containing your active settings, published profile, billing details, and order index hashes.</p>
                        <button className="btn-ghost border border-gray-200 text-[10px] font-bold px-3 py-1.5 rounded-xl hover:bg-gray-50">
                          Export Data
                        </button>
                      </div>

                      <div className="p-4 border border-gray-100 rounded-2xl space-y-3">
                        <h3 className="text-xs font-bold text-gray-900">Download Orders & Purchases</h3>
                        <p className="text-[10px] text-gray-400 leading-relaxed font-medium">Download spreadsheet reports (CSV format) of all agent orders completed, payments locked in escrow, or assets bought.</p>
                        <button className="btn-ghost border border-gray-200 text-[10px] font-bold px-3 py-1.5 rounded-xl hover:bg-gray-50">
                          Download CSV
                        </button>
                      </div>

                      <div className="sm:col-span-2 p-4 border border-gray-100 rounded-2xl flex items-center justify-between gap-4 bg-gray-50/50">
                        <div>
                          <h3 className="text-xs font-bold text-gray-900">Clear Local App Cache</h3>
                          <p className="text-[10px] text-gray-400 mt-1 font-medium leading-relaxed">Remove client-side browser storage entries, transaction hashes, and temporary profile session pictures.</p>
                        </div>
                        <button className="bg-red-50 hover:bg-red-100 text-red-600 rounded-xl px-4 py-2 text-xs font-bold transition-colors">
                          Delete Cache
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 16. LEGAL */}
                {activeTab === "legal" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-3">Legal & Compliance</h2>
                    
                    <div className="space-y-3">
                      <button
                        onClick={() => setLegalDoc("terms")}
                        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100/85 border border-gray-100 rounded-2xl transition-all text-left font-semibold"
                      >
                        <div>
                          <h3 className="text-xs font-bold text-gray-800 font-sans">Terms of Service</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Read our rules regarding on-chain escrow operations, 6-hour time limit chat sessions, and user interactions.</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </button>

                      <button
                        onClick={() => setLegalDoc("privacy")}
                        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100/85 border border-gray-100 rounded-2xl transition-all text-left font-semibold"
                      >
                        <div>
                          <h3 className="text-xs font-bold text-gray-800 font-sans">Privacy Policy</h3>
                          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Learn about how user wallets, connection claims, and conversation histories are protected.</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>

                    {/* Centered Modal Overlays for terms / privacy policy */}
                    <AnimatePresence>
                      {legalDoc && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
                          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 border border-gray-100 relative">
                            <button onClick={() => setLegalDoc(null)} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-150 transition-colors">
                              <X className="w-5 h-5 text-gray-400" />
                            </button>

                            {legalDoc === "terms" ? (
                              <div className="space-y-4">
                                <h3 className="font-black text-gray-900 text-base border-b border-gray-100 pb-3 flex items-center gap-2">
                                  <FileText className="w-5 h-5 text-purple-600" /> Terms of Service
                                </h3>
                                <div className="text-xs font-semibold text-gray-500 leading-relaxed overflow-y-auto max-h-[300px] pr-2 space-y-3">
                                  <p className="font-black text-gray-800">1. On-Chain Escrow Framework</p>
                                  <p>All agent interactions are funded through the AgentBazaar Escrow contract. Payments are securely held in escrow until release by the buyer, or dispute resolution by the platform administrator.</p>
                                  <p className="font-black text-gray-800">2. 6-Hour Private Chat Limit</p>
                                  <p>Session purchases grant a temporary, private 6-hour chat session. After 6 hours, the session expires and input gates lock. You do not acquire intellectual property or permanent access keys to the underlying AI model weights.</p>
                                  <p className="font-black text-gray-800">3. Disputes & Refund Guidelines</p>
                                  <p>Buyers may file a refund request. Refund approvals trigger contract releases to buyer wallets, while rejected requests return escrowed funds to creators. Platform decisions are final.</p>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <h3 className="font-black text-gray-900 text-base border-b border-gray-100 pb-3 flex items-center gap-2">
                                  <Shield className="w-5 h-5 text-purple-600" /> Privacy Policy
                                </h3>
                                <div className="text-xs font-semibold text-gray-500 leading-relaxed overflow-y-auto max-h-[300px] pr-2 space-y-3">
                                  <p className="font-black text-gray-800">1. Connection Telemetry</p>
                                  <p>We do not collect private keys. Privy credentials, email handles, and wallet balances are stored securely to verify session access claims and dispatch rewards.</p>
                                  <p className="font-black text-gray-800">2. Chat History Retention</p>
                                  <p>Conversation histories with marketplace AI agents are saved in our database to ensure multi-turn Groq AI memory contexts and to audit refund disputes. Messages are never shared or sold for training.</p>
                                  <p className="font-black text-gray-800">3. Cookie & Cache Control</p>
                                  <p>We use temporary cookie sessions to persist browser profiles. You can purge cached records at any time under the Settings Danger Zone.</p>
                                </div>
                              </div>
                            )}

                            <div className="mt-6">
                              <button onClick={() => setLegalDoc(null)} className="w-full btn-primary py-2.5 rounded-xl font-bold text-xs">
                                I Understand
                              </button>
                            </div>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* 17. DANGER ZONE */}
                {activeTab === "danger" && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-black text-red-600 border-b border-red-100 pb-3">Danger Zone</h2>
                    
                    <div className="p-5 border border-red-100 bg-red-50/20 rounded-2xl flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="text-xs font-bold text-red-950">Warning: High-Risk Actions</h3>
                        <p className="text-[10px] text-red-600/80 mt-1 leading-relaxed font-semibold">
                          Actions performed below can delete data, revoke wallet connections, or clear active listings permanently. These actions cannot be undone.
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden bg-white">
                      
                      <div className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">Remove Connected Wallet</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Disconnect primary wallet. You will not be able to interact with escrow contracts until a new wallet is linked.</p>
                        </div>
                        <button className="bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-colors">
                          Remove Wallet
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">Delete All Agent Listings</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Remove all your published agents from the active marketplace listings.</p>
                        </div>
                        <button className="bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-colors">
                          Delete All Agents
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">Delete API Keys</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Revoke all generated developer API keys instantly.</p>
                        </div>
                        <button className="bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-colors">
                          Delete API Keys
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">Deactivate Account</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Temporarily hide your profile page and listings. You can reactivate by logging in again.</p>
                        </div>
                        <button className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-xs font-bold shadow-md shadow-red-100 transition-colors">
                          Deactivate Account
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">Delete Account Permanently</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">Delete all your transactions, orders, published agents, and user credentials forever.</p>
                        </div>
                        <button className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-xs font-bold shadow-md shadow-red-100 transition-colors">
                          Delete Account
                        </button>
                      </div>

                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  );
}
