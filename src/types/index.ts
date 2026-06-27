export type UserRole = "BUYER" | "CREATOR" | "ADMIN";

export type AgentCategory =
  | "CODING"
  | "RESEARCH"
  | "MARKETING"
  | "DESIGN"
  | "BUSINESS"
  | "STARTUP_VALIDATION"
  | "LEGAL"
  | "WRITING"
  | "DATA_ANALYSIS";

export type AgentStatus = "ACTIVE" | "INACTIVE" | "PENDING_REVIEW";

export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "DISPUTED"
  | "REFUNDED"
  | "CANCELLED";

export type TransactionType = "PAYMENT" | "RELEASE" | "REFUND";
export type TransactionStatus = "PENDING" | "CONFIRMED" | "FAILED";

export interface User {
  id: string;
  privyId: string;
  name?: string;
  email?: string;
  walletAddress?: string;
  avatar?: string;
  bio?: string;
  role: UserRole;
  createdAt: Date;
}

export interface Agent {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  longDescription?: string;
  category: AgentCategory;
  prompt: string;
  price: number;
  reputationScore: number;
  totalOrders: number;
  successRate: number;
  avgRating: number;
  status: AgentStatus;
  imageUrl?: string;
  tags: string[];
  onChainId?: string;
  metadataUri?: string;
  createdAt: Date;
  owner?: User;
  reviews?: Review[];
  refundPolicy?: any;
}

export interface Order {
  id: string;
  buyerId: string;
  agentId: string;
  status: OrderStatus;
  taskDescription: string;
  result?: string;
  price: number;
  escrowTxHash?: string;
  releaseTxHash?: string;
  escrowOrderId?: string;
  completedAt?: Date;
  createdAt: Date;
  buyer?: User;
  agent?: Agent;
  review?: Review;
  transactions?: any[];
  refundRequest?: any;
  refundPolicy?: any;
}

export interface Review {
  id: string;
  orderId: string;
  agentId: string;
  reviewerId: string;
  rating: number;
  comment?: string;
  onChainTx?: string;
  createdAt: Date;
  reviewer?: User;
}

export interface Transaction {
  id: string;
  userId: string;
  orderId?: string;
  txHash: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  network: string;
  createdAt: Date;
}

export interface AgentFormData {
  name: string;
  description: string;
  longDescription: string;
  category: AgentCategory;
  prompt: string;
  price: number;
  tags: string[];
  imageUrl?: string;
}

export interface CreateOrderPayload {
  agentId: string;
  taskDescription: string;
  txHash: string;
  escrowOrderId: string;
  price: number;
}

export const CATEGORY_LABELS: Record<AgentCategory, string> = {
  CODING: "Coding",
  RESEARCH: "Research",
  MARKETING: "Marketing",
  DESIGN: "Design",
  BUSINESS: "Business",
  STARTUP_VALIDATION: "Startup Validation",
  LEGAL: "Legal",
  WRITING: "Writing",
  DATA_ANALYSIS: "Data Analysis",
};

export const CATEGORY_EMOJIS: Record<AgentCategory, string> = {
  CODING: "💻",
  RESEARCH: "🔬",
  MARKETING: "📣",
  DESIGN: "🎨",
  BUSINESS: "💼",
  STARTUP_VALIDATION: "🚀",
  LEGAL: "⚖️",
  WRITING: "✍️",
  DATA_ANALYSIS: "📊",
};
