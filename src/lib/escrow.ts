import { ethers } from "ethers";

const ESCROW_ADDRESS = process.env.NEXT_PUBLIC_ESCROW_ADDRESS || "";
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY || "";
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://sepolia.base.org";

const ESCROW_ABI = [
  "function refundPayment(uint256 _orderId) external",
  "function releasePayment(uint256 _orderId) external",
  "function getOrder(uint256 _orderId) external view returns (tuple(uint256 id, address buyer, address agentOwner, uint256 amount, uint8 status, uint256 createdAt, uint256 completedAt, uint256 sessionDuration, uint256 expiryTime))",
];

export async function getEscrowContract() {
  if (!ADMIN_PRIVATE_KEY || !ESCROW_ADDRESS) {
    return null;
  }
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const signer = new ethers.Wallet(ADMIN_PRIVATE_KEY, provider);
  return new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
}

/**
 * Approve a refund — releases escrow funds back to the buyer's wallet.
 * Returns the transaction hash, or null if on-chain call is disabled.
 */
export async function approveRefundOnChain(
  escrowOrderId: string
): Promise<{ txHash: string | null; simulated: boolean }> {
  const contract = await getEscrowContract();
  if (!contract) {
    console.warn("[Escrow] ADMIN_PRIVATE_KEY or ESCROW_ADDRESS not set — simulating refund");
    return { txHash: null, simulated: true };
  }
  try {
    const tx = await contract.refundPayment(BigInt(escrowOrderId));
    const receipt = await tx.wait();
    return { txHash: receipt.hash, simulated: false };
  } catch (err: any) {
    console.error("[Escrow] refundPayment failed:", err.message);
    return { txHash: null, simulated: true };
  }
}

/**
 * Release payment to creator — called after refund window expires with no approved refund.
 */
export async function releasePaymentOnChain(
  escrowOrderId: string
): Promise<{ txHash: string | null; simulated: boolean }> {
  const contract = await getEscrowContract();
  if (!contract) {
    console.warn("[Escrow] ADMIN_PRIVATE_KEY or ESCROW_ADDRESS not set — simulating release");
    return { txHash: null, simulated: true };
  }
  try {
    const tx = await contract.releasePayment(BigInt(escrowOrderId));
    const receipt = await tx.wait();
    return { txHash: receipt.hash, simulated: false };
  } catch (err: any) {
    console.error("[Escrow] releasePayment failed:", err.message);
    return { txHash: null, simulated: true };
  }
}
