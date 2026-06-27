"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { usePrivyUser } from "@/hooks/usePrivyUser";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ethers } from "ethers";
import { config } from "@/lib/config";
import {
  Zap, Menu, X, ChevronDown, Wallet, LogOut,
  LayoutDashboard, Store, Plus, User, Settings, ClipboardList, MessageSquare
} from "lucide-react";
import { formatAddress, getSafeWalletBalance } from "@/lib/contracts";
import { NotificationBell } from "./NotificationBell";

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

const NAV_LINKS = [
  { href: "/marketplace", label: "Marketplace", icon: Store },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/messages", label: "Messages", icon: MessageSquare },
];

export function Navbar() {
  usePrivyUser();
  const { login, logout, authenticated, user } = usePrivy();
  const { wallets } = useWallets();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [balance, setBalance] = useState<string | null>(null);

  useEffect(() => {
    if (authenticated) {
      const savedAvatar = getCookie("user_avatar");
      if (savedAvatar) {
        setAvatar(savedAvatar);
      }
      
      // Enforce 24-hour cookie session
      const loggedIn = getCookie("user_logged_in");
      if (!loggedIn) {
        logout();
        deleteCookie("user_avatar");
        deleteCookie("user_name");
        deleteCookie("user_logged_in");
        setAvatar(null);
      }
    } else {
      setAvatar(null);
    }
  }, [authenticated]);

  const embeddedWallet = wallets.find((w) => w.walletClientType === "privy");
  const externalWallet = wallets.find((w) => w.walletClientType !== "privy");
  const activeWallet = externalWallet || embeddedWallet;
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
    } else {
      setBalance(null);
    }
  }, [authenticated, walletAddress]);

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2" title="AgentBazaar Home">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center hover:scale-105 transition-transform">
            <Zap className="w-4.5 h-4.5 text-white" />
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                title={link.label}
                className={`p-2 rounded-xl transition-all duration-200 hover:bg-gray-50 flex items-center justify-center ${
                  pathname === link.href
                    ? "text-purple-600 bg-purple-50/50 shadow-sm border border-purple-100/50"
                    : "text-gray-500 hover:text-purple-600"
                }`}
              >
                <Icon className="w-5.5 h-5.5" />
              </Link>
            );
          })}
        </div>

        {/* Right section */}
        <div className="flex items-center gap-3">
          {authenticated ? (
            <>
              {/* Wallet Balance Capsule */}
              {balance !== null && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-100 rounded-xl text-xs font-bold text-purple-700 shadow-sm" title="Sepolia ETH Balance">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span>{balance} ETH</span>
                </div>
              )}

              <NotificationBell />

              <Link href="/create-agent" title="List Agent" className="hidden md:flex items-center justify-center p-2 rounded-xl btn-ghost text-purple-650 hover:bg-purple-50">
                <Plus className="w-5.5 h-5.5" />
              </Link>

              {/* User menu */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  title="User Profile Menu"
                  className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {avatar ? (
                    <img src={avatar} alt="Avatar" className="w-8 h-8 rounded-full object-cover border border-purple-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        {(user?.email?.address || user?.google?.name || "?")[0].toUpperCase()}
                      </span>
                    </div>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -5 }}
                      className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50"
                    >
                      {walletAddress && (
                        <div className="px-4 py-3 border-b border-gray-100">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Wallet className="w-3.5 h-3.5" />
                            <span className="font-mono">{formatAddress(walletAddress)}</span>
                          </div>
                        </div>
                      )}
                      {[
                        { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
                        { href: "/marketplace", icon: Store, label: "Marketplace" },
                        { href: "/orders", icon: Zap, label: "My Orders" },
                        { href: "/messages", icon: MessageSquare, label: "Messages" },
                        { href: "/profile", icon: User, label: "Profile" },
                        { href: "/settings", icon: Settings, label: "Settings" },
                      ].map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-purple-600 transition-colors"
                        >
                          <item.icon className="w-4 h-4" />
                          {item.label}
                        </Link>
                      ))}
                      <div className="border-t border-gray-100 mt-1 pt-1">
                        <button
                          onClick={() => {
                            logout();
                            deleteCookie("user_avatar");
                            deleteCookie("user_name");
                            deleteCookie("user_logged_in");
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 w-full transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <button
              onClick={login}
              title="Connect Wallet"
              className="btn-primary p-2.5 rounded-xl flex items-center justify-center"
            >
              <Wallet className="w-5.5 h-5.5" />
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 hover:bg-gray-50 rounded-lg"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-gray-100 bg-white"
          >
            <div className="px-6 py-4 space-y-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-gray-700 hover:text-purple-600 py-2"
                >
                  {link.label}
                </Link>
              ))}
              {authenticated && (
                <Link
                  href="/create-agent"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-purple-600 font-medium py-2"
                >
                  + List an Agent
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
