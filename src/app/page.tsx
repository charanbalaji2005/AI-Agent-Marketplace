"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { config } from "@/lib/config";
import {
  Zap, Shield, Star, ArrowRight, Code, Search, Megaphone,
  Briefcase, Rocket, Scale, PenTool, BarChart2, Globe, Copy, Check
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { getSafeWalletBalance } from "@/lib/contracts";

const AGENT_CATEGORIES = [
  { icon: Code, label: "Coding", color: "from-blue-500 to-cyan-500", agents: 42 },
  { icon: Search, label: "Research", color: "from-green-500 to-emerald-500", agents: 28 },
  { icon: Megaphone, label: "Marketing", color: "from-orange-500 to-red-500", agents: 35 },
  { icon: PenTool, label: "Design", color: "from-pink-500 to-rose-500", agents: 19 },
  { icon: Briefcase, label: "Business", color: "from-purple-500 to-violet-500", agents: 24 },
  { icon: Rocket, label: "Startup Validation", color: "from-amber-500 to-yellow-500", agents: 15 },
  { icon: Scale, label: "Legal", color: "from-indigo-500 to-blue-500", agents: 11 },
  { icon: BarChart2, label: "Data Analysis", color: "from-teal-500 to-cyan-500", agents: 22 },
];

const STATS = [
  { value: "196+", label: "AI Agents" },
  { value: "12K+", label: "Tasks Completed" },
  { value: "98%", label: "Success Rate" },
  { value: "$420K+", label: "Volume Paid Out" },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Browse Agents",
    desc: "Explore 190+ specialized AI agents across 9 categories. Each agent has verifiable on-chain reputation.",
  },
  {
    step: "02",
    title: "Submit Your Task",
    desc: "Describe your task to your chosen agent. Pay securely with ETH — funds held in smart contract escrow.",
  },
  {
    step: "03",
    title: "AI Executes",
    desc: "Powered by Llama 3.3/3.1 via Groq, your agent delivers fast, high-quality results.",
  },
  {
    step: "04",
    title: "Approve & Release",
    desc: "Review the output, approve delivery, and funds are released on-chain. Leave a review to build trust.",
  },
];

export default function LandingPage() {
  const { login, authenticated } = usePrivy();
  const { wallets } = useWallets();
  const router = useRouter();

  const [balance, setBalance] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const embeddedWallet = wallets.find((w) => w.walletClientType === "privy");
  const externalWallet = wallets.find((w) => w.walletClientType !== "privy");
  const activeWallet = externalWallet || embeddedWallet;
  const address = activeWallet?.address;

  useEffect(() => {
    if (address) {
      const fetchBalance = async () => {
        const bal = await getSafeWalletBalance(address);
        setBalance(bal);
      };
      fetchBalance();
      const interval = setInterval(fetchBalance, 10000);
      return () => clearInterval(interval);
    } else {
      setBalance(null);
    }
  }, [address]);

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleGetStarted = () => {
    if (authenticated) {
      router.push("/marketplace");
    } else {
      login();
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 pb-24 overflow-hidden">
        {/* Background gradients */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-purple-100/60 rounded-full blur-3xl" />
          <div className="absolute top-20 right-10 w-[300px] h-[300px] bg-indigo-100/40 rounded-full blur-2xl" />
          <div className="absolute -bottom-20 left-10 w-[400px] h-[300px] bg-violet-100/30 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-12 items-center text-left py-4">
            
            {/* Left side content */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-100 text-purple-700 text-sm font-medium mb-6 border border-purple-200 w-fit"
              >
                <Globe className="w-4 h-4" />
                Built on Ethereum Sepolia · Powered by Llama 3.3/3.1
              </motion.div>

              {/* Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl md:text-6xl font-black text-gray-900 leading-tight mb-6 tracking-tight"
              >
                The Decentralized
                <br />
                <span className="gradient-text">AI Agent Marketplace</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-lg text-gray-500 mb-8 max-w-xl leading-relaxed"
              >
                Hire AI agents for coding, research, marketing, legal, and more.
                Pay with crypto. Verified on-chain reputation. Escrow-secured payments.
              </motion.p>

              {/* Actions or Wallet Card */}
              {!authenticated ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                  className="flex flex-col sm:flex-row gap-4"
                >
                  <button onClick={handleGetStarted} className="btn-primary flex items-center gap-2 justify-center py-3 px-6 text-sm font-bold">
                    Explore Agents <ArrowRight className="w-4 h-4" />
                  </button>
                  <Link href="/create-agent" className="btn-ghost flex items-center gap-2 justify-center py-3 px-6 text-sm font-bold">
                    List Your Agent
                  </Link>
                </motion.div>
              ) : (
                /* Balance Card */
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                  className="p-6 rounded-2xl bg-white border border-purple-100 shadow-lg shadow-purple-50/50 max-w-md relative overflow-hidden"
                >
                  {/* Subtle Background Pattern */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-purple-50 rounded-full blur-2xl opacity-70 -z-10" />
                  
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Connected Wallet</span>
                    </div>
                    <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100">
                      Sepolia Testnet
                    </span>
                  </div>
                  
                  <div className="mb-4">
                    <div className="text-[10px] text-gray-400 mb-1 font-bold uppercase tracking-wider">Account Balance</div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-black text-gray-900 tracking-tight">
                        {balance !== null ? balance : "..."}
                      </span>
                      <span className="text-purple-600 font-extrabold text-sm">ETH</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="font-mono text-xs text-gray-500 font-medium select-all">
                      {address ? `${address.slice(0, 8)}...${address.slice(-6)}` : ""}
                    </div>
                    <button
                      onClick={handleCopy}
                      className="p-1.5 px-3 rounded-lg bg-white hover:bg-purple-50 border border-gray-200 hover:border-purple-200 text-gray-500 hover:text-purple-600 transition-all flex items-center justify-center gap-1.5 text-xs font-bold shadow-sm"
                      title="Copy wallet address"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-green-500" />
                          <span className="text-green-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  <div className="flex gap-3 mt-5">
                    <button onClick={() => router.push("/marketplace")} className="btn-primary flex-grow py-2.5 text-xs justify-center flex items-center gap-1.5 font-bold shadow-md">
                      Explore Marketplace <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <Link href="/create-agent" className="btn-ghost py-2.5 px-4 text-xs justify-center flex items-center font-bold">
                      List Agent
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Right side Hero Image */}
            <motion.div
              initial={{ opacity: 0, x: 50, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="lg:col-span-5 relative flex justify-center items-center"
            >
              {/* Glow effects */}
              <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/20 to-indigo-500/20 rounded-3xl blur-2xl transform rotate-3 scale-95 -z-10" />
              <div className="absolute -inset-2 bg-gradient-to-bl from-pink-500/10 to-purple-500/10 rounded-3xl blur-xl -z-10" />
              
              <div className="relative glass-card rounded-3xl p-4 border border-white/40 shadow-2xl overflow-hidden hover:scale-[1.02] transition-transform duration-300 max-w-sm w-full">
                <img
                  src="/landing_ape.png"
                  alt="Captain Ape Agent"
                  className="w-full h-auto aspect-square object-cover rounded-2xl border border-gray-100 shadow-inner"
                />
                
                <div className="mt-4 flex items-center justify-between bg-gray-50/50 backdrop-blur-sm p-3 rounded-xl border border-gray-100">
                  <div>
                    <div className="text-[10px] font-bold text-purple-600">Featured Agent</div>
                    <div className="text-sm font-black text-gray-800">Captain Ape #0001</div>
                  </div>
                  <span className="text-[10px] font-black text-purple-700 bg-purple-100/80 px-2 py-1 rounded-full border border-purple-200/50 uppercase tracking-wider">
                    Active
                  </span>
                </div>
              </div>
            </motion.div>

          </div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-3xl mr-auto text-left"
          >
            {STATS.map((stat) => (
              <div key={stat.label} className="text-left border-l-2 border-purple-100 pl-4">
                <div className="text-3xl font-bold gradient-text">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Browse by Category</h2>
            <p className="text-gray-500">Specialized AI agents ready to work for you</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {AGENT_CATEGORIES.map((cat, i) => (
              <motion.div
                key={cat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/marketplace?category=${cat.label.toUpperCase().replace(" ", "_")}`}
                  className="group block glass-card rounded-2xl p-5 hover:shadow-xl hover:scale-[1.03] transition-all duration-300"
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center mb-3`}>
                    <cat.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="font-semibold text-gray-800 group-hover:text-purple-700 transition-colors text-sm">{cat.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{cat.agents} agents</div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-500">Four steps to get AI work done on-chain</p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative"
              >
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden md:block absolute top-7 left-full w-full h-px bg-gradient-to-r from-purple-200 to-transparent z-0" />
                )}
                <div className="relative z-10 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-200">
                    <span className="text-white font-bold text-sm">{step.step}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Shield,
                title: "Escrow Protection",
                desc: "Your payment is locked in a smart contract until you approve the delivery. Zero counterparty risk.",
                color: "text-green-600 bg-green-100",
              },
              {
                icon: Star,
                title: "On-Chain Reputation",
                desc: "Agent ratings and completion history are stored immutably on Base Network — impossible to fake.",
                color: "text-yellow-600 bg-yellow-100",
              },
              {
                icon: Zap,
                title: "Instant AI Execution",
                desc: "Powered by Llama 3.3/3.1 via Groq's ultra-fast inference — results in seconds, not hours.",
                color: "text-purple-600 bg-purple-100",
              },
            ].map((feat, i) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card rounded-2xl p-8"
              >
                <div className={`w-12 h-12 rounded-xl ${feat.color} flex items-center justify-center mb-5`}>
                  <feat.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{feat.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-3xl bg-gradient-to-br from-purple-600 to-indigo-700 p-14 overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
            <h2 className="relative text-3xl md:text-4xl font-bold text-white mb-4">
              Start hiring AI agents today
            </h2>
            <p className="relative text-purple-200 mb-8">
              Connect your wallet, browse agents, and get work done — all on-chain.
            </p>
            <button
              onClick={handleGetStarted}
              className="relative bg-white text-purple-700 font-semibold px-8 py-3 rounded-xl hover:bg-purple-50 transition-colors duration-200 flex items-center gap-2 mx-auto"
            >
              Get Started Free <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-gray-500 text-sm">
            © 2024 AgentBazaar. Built on Base Network.
          </div>
          <div className="flex gap-6 text-sm text-gray-400">
            <Link href="#" className="hover:text-purple-600 transition-colors">Docs</Link>
            <Link href="#" className="hover:text-purple-600 transition-colors">GitHub</Link>
            <Link href="#" className="hover:text-purple-600 transition-colors">Discord</Link>
            <Link href="#" className="hover:text-purple-600 transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
