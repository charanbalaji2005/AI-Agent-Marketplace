import { ethers } from "ethers";
import { config } from "./config";

// ABIs
export const ESCROW_ABI = [
  "function createOrder(address _agentOwner) external payable returns (uint256)",
  "function releasePayment(uint256 _orderId) external",
  "function refundPayment(uint256 _orderId) external",
  "function raiseDispute(uint256 _orderId) external",
  "function getOrder(uint256 _orderId) external view returns (tuple(uint256 id, address buyer, address agentOwner, uint256 amount, uint8 status, uint256 createdAt, uint256 completedAt))",
  "function getBuyerOrders(address _buyer) external view returns (uint256[])",
  "event OrderCreated(uint256 indexed orderId, address indexed buyer, address indexed agentOwner, uint256 amount)",
  "event PaymentReleased(uint256 indexed orderId, address indexed agentOwner, uint256 amount)",
  "event PaymentRefunded(uint256 indexed orderId, address indexed buyer, uint256 amount)",
];

export const AGENT_REGISTRY_ABI = [
  "function createAgent(string _name, string _category, uint256 _priceInWei, string _metadataUri) external returns (uint256)",
  "function updateAgent(uint256 _agentId, uint256 _newPrice, string _metadataUri, bool _isActive) external",
  "function deactivateAgent(uint256 _agentId) external",
  "function getAgent(uint256 _agentId) external view returns (tuple(uint256 id, address owner, string name, string category, uint256 priceInWei, string metadataUri, bool isActive, uint256 createdAt))",
  "function getOwnerAgents(address _owner) external view returns (uint256[])",
  "function getTotalAgents() external view returns (uint256)",
  "event AgentCreated(uint256 indexed agentId, address indexed owner, string name, uint256 price)",
];

export const REPUTATION_ABI = [
  "function getReputation(uint256 _agentId) external view returns (tuple(uint256 agentId, uint256 totalRatings, uint256 ratingSum, uint256 completedOrders, uint256 totalRevenue, uint256 successRate, uint256 lastUpdated))",
  "function getAverageRating(uint256 _agentId) external view returns (uint256)",
  "function calculateReputation(uint256 _agentId) external view returns (uint256)",
];

export function getProvider() {
  return new ethers.JsonRpcProvider(config.network.rpcUrl);
}

export function getEscrowContract(signerOrProvider: ethers.Signer | ethers.Provider) {
  return new ethers.Contract(config.contracts.escrow, ESCROW_ABI, signerOrProvider);
}

export function getAgentRegistryContract(signerOrProvider: ethers.Signer | ethers.Provider) {
  return new ethers.Contract(config.contracts.agentRegistry, AGENT_REGISTRY_ABI, signerOrProvider);
}

export function getReputationContract(signerOrProvider: ethers.Signer | ethers.Provider) {
  return new ethers.Contract(config.contracts.reputation, REPUTATION_ABI, signerOrProvider);
}

export function ethToWei(amount: number): bigint {
  return ethers.parseEther(amount.toString());
}

export function weiToEth(amount: bigint): string {
  return ethers.formatEther(amount);
}

export function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function getBlockExplorerUrl(txHash: string): string {
  return `${config.network.blockExplorer}/tx/${txHash}`;
}

const PUBLIC_SEPOLIA_RPCS = [
  config.network.rpcUrl, // Primary URL from environment variables
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.sepolia.org",
  "https://rpc2.sepolia.org",
  "https://rpc.ankr.com/eth_sepolia"
];

export async function getSafeWalletBalance(walletAddress: string): Promise<string> {
  if (!walletAddress) return "0.0000";
  
  // Clean address format
  const cleanAddress = walletAddress.trim();
  
  for (const rpcUrl of PUBLIC_SEPOLIA_RPCS) {
    if (!rpcUrl) continue;
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, {
        staticNetwork: true // Speed up queries by skipping network probe
      });
      const bal = await provider.getBalance(cleanAddress);
      return parseFloat(ethers.formatEther(bal)).toFixed(4);
    } catch (err) {
      console.warn(`RPC endpoint ${rpcUrl} connection failed, trying next fallback...`);
    }
  }
  return "0.0000"; // Safe fallback to prevent uncaught page-crashing exceptions
}
