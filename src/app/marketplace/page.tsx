"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search, Star, Zap, Globe, Code, Megaphone,
  PenTool, Briefcase, Rocket, Scale, Edit3, BarChart2,
  Clock, ArrowDownWideNarrow, ArrowUpNarrowWide
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { AgentCard } from "@/components/marketplace/AgentCard";
import type { Agent, AgentCategory } from "@/types";

const CATEGORIES = [
  "ALL", "CODING", "RESEARCH", "MARKETING", "DESIGN",
  "BUSINESS", "STARTUP_VALIDATION", "LEGAL", "WRITING", "DATA_ANALYSIS"
];

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "All Agents",
  CODING: "Coding",
  RESEARCH: "Research",
  MARKETING: "Marketing",
  DESIGN: "Design",
  BUSINESS: "Business",
  STARTUP_VALIDATION: "Startup",
  LEGAL: "Legal",
  WRITING: "Writing",
  DATA_ANALYSIS: "Data Analysis",
};

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  ALL: Globe,
  CODING: Code,
  RESEARCH: Search,
  MARKETING: Megaphone,
  DESIGN: PenTool,
  BUSINESS: Briefcase,
  STARTUP_VALIDATION: Rocket,
  LEGAL: Scale,
  WRITING: Edit3,
  DATA_ANALYSIS: BarChart2,
};

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "ALL";

  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState("rating");
  const [maxPrice, setMaxPrice] = useState<number | "">("");

  useEffect(() => {
    fetchAgents();
  }, [selectedCategory, sortBy, maxPrice]);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== "ALL") params.set("category", selectedCategory);
      params.set("sort", sortBy);
      if (maxPrice) params.set("maxPrice", maxPrice.toString());

      const res = await fetch(`/api/agents?${params}`);
      const data = await res.json();
      setAgents(data.agents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = agents.filter((a) =>
    search === "" ||
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Agent Marketplace</h1>
          <p className="text-gray-500">
            {agents.length}+ agents ready to work · Escrow-secured · On-chain reputation
          </p>
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search agents by name or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-gray-100 border border-gray-200">
              {[
                { value: "rating", label: "Top Rated", icon: Star },
                { value: "orders", label: "Most Orders", icon: Zap },
                { value: "price_low", label: "Price: Low to High", icon: ArrowDownWideNarrow },
                { value: "price_high", label: "Price: High to Low", icon: ArrowUpNarrowWide },
                { value: "newest", label: "Newest", icon: Clock },
              ].map((opt) => {
                const SortIcon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setSortBy(opt.value)}
                    title={opt.label}
                    className={`p-2 rounded-lg transition-all ${
                      sortBy === opt.value
                        ? "bg-white text-purple-600 shadow-sm border border-gray-200/50"
                        : "text-gray-500 hover:text-purple-600 hover:bg-white/50"
                    }`}
                  >
                    <SortIcon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
            <input
              type="number"
              placeholder="Max ETH price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : "")}
              className="w-36 px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-8 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] || Globe;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                title={CATEGORY_LABELS[cat] || cat}
                className={`shrink-0 p-3 rounded-xl transition-all duration-200 ${
                  selectedCategory === cat
                    ? "bg-purple-600 text-white shadow-lg shadow-purple-200"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-purple-300 hover:text-purple-600"
                }`}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
        </div>

        {/* Agents grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="glass-card rounded-2xl p-6 animate-pulse">
                <div className="w-12 h-12 bg-gray-200 rounded-xl mb-4" />
                <div className="h-4 bg-gray-200 rounded mb-2 w-3/4" />
                <div className="h-3 bg-gray-100 rounded mb-1" />
                <div className="h-3 bg-gray-100 rounded w-5/6" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Zap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-500 mb-2">No agents found</h3>
            <p className="text-gray-400 text-sm">Try adjusting your search or filters</p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filtered.map((agent, i) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <AgentCard agent={agent} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    }>
      <MarketplaceContent />
    </Suspense>
  );
}
