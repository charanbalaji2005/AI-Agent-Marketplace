export const config = {
  privy: {
    appId: process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY!,
    model: "llama-3.3-70b-versatile",
    fastModel: "llama-3.1-8b-instant",
  },
  contracts: {
    agentRegistry: process.env.NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS as `0x${string}`,
    escrow: process.env.NEXT_PUBLIC_ESCROW_ADDRESS as `0x${string}`,
    reputation: process.env.NEXT_PUBLIC_REPUTATION_ADDRESS as `0x${string}`,
  },
  network: {
    chainId: 11155111, // Ethereum Sepolia
    name: "Ethereum Sepolia",
    rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.ankr.com/eth_sepolia",
    blockExplorer: "https://sepolia.etherscan.io",
  },
  app: {
    name: "AgentBazaar",
    description: "Decentralized AI Agent Marketplace on Ethereum",
    url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  },
};
