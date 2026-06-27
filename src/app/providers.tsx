"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { config } from "@/lib/config";
import { sepolia, mainnet, localhost } from "viem/chains";

export function Providers({ children }: { children: React.ReactNode }) {
  // Dynamically set default chain depending on configured RPC endpoint
  const isLocal =
    config.network.rpcUrl.includes("127.0.0.1") ||
    config.network.rpcUrl.includes("localhost");

  const defaultChain = isLocal ? localhost : sepolia;

  return (
    <PrivyProvider
      appId={config.privy.appId}
      config={{
        appearance: {
          theme: "light",
          accentColor: "#7c3aed",
          logo: "/logo.svg",
          showWalletLoginFirst: false,
        },
        loginMethods: ["email", "google", "github", "wallet"],
        embeddedWallets: {
          createOnLogin: "users-without-wallets",
          requireUserPasswordOnCreate: false,
          noPromptOnSignature: false,
        },
        defaultChain: defaultChain,
        supportedChains: [sepolia, mainnet, localhost],
      }}
    >
      {children}
    </PrivyProvider>
  );
}
