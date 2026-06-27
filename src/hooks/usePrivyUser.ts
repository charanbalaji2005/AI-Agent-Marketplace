"use client";

import { useEffect, useRef } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";

function setCookie(name: string, value: string, hours: number) {
  const expires = new Date(Date.now() + hours * 3600 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export function usePrivyUser() {
  const { user, authenticated, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const synced = useRef(false);

  useEffect(() => {
    if (!authenticated || !user || synced.current) return;

    const syncUser = async () => {
      try {
        const token = await getAccessToken();
        const embeddedWallet = wallets.find((w) => w.walletClientType === "privy");
        const externalWallet = wallets.find((w) => w.walletClientType !== "privy");
        const walletAddress = externalWallet?.address || embeddedWallet?.address;

        const res = await fetch("/api/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email: user.email?.address || user.google?.email,
            name: user.google?.name || user.github?.name,
            walletAddress,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setCookie("user_avatar", data.user.avatar || "", 24);
            setCookie("user_name", data.user.name || "", 24);
            setCookie("user_logged_in", "true", 24);
          }
        }

        synced.current = true;
      } catch (err) {
        console.error("Failed to sync user:", err);
      }
    };

    syncUser();
  }, [authenticated, user, wallets]);

  return { user, authenticated };
}
