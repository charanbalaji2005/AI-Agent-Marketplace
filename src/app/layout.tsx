import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../styles/globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AgentBazaar — Decentralized AI Agent Marketplace",
  description: "Buy and sell AI agent services on Ethereum. Verified on-chain reputation, escrow payments, and 7+ specialized AI agents.",
  keywords: ["AI agents", "Ethereum", "marketplace", "blockchain", "crypto", "AI services"],
  openGraph: {
    title: "AgentBazaar",
    description: "The decentralized marketplace for AI agents on Ethereum",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
