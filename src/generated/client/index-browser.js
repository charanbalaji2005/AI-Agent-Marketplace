
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
  skip
} = require('./runtime/index-browser.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.22.0
 * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
 */
Prisma.prismaVersion = {
  client: "5.22.0",
  engine: "605197351a3c8bdd595af2d2a9bc3025bca48ea2"
}

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}



/**
 * Enums
 */

exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  ReadUncommitted: 'ReadUncommitted',
  ReadCommitted: 'ReadCommitted',
  RepeatableRead: 'RepeatableRead',
  Serializable: 'Serializable'
});

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  privyId: 'privyId',
  name: 'name',
  email: 'email',
  walletAddress: 'walletAddress',
  avatar: 'avatar',
  bio: 'bio',
  role: 'role',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AgentScalarFieldEnum = {
  id: 'id',
  ownerId: 'ownerId',
  name: 'name',
  description: 'description',
  longDescription: 'longDescription',
  category: 'category',
  prompt: 'prompt',
  price: 'price',
  reputationScore: 'reputationScore',
  totalOrders: 'totalOrders',
  successRate: 'successRate',
  avgRating: 'avgRating',
  status: 'status',
  imageUrl: 'imageUrl',
  tags: 'tags',
  onChainId: 'onChainId',
  metadataUri: 'metadataUri',
  walletAddress: 'walletAddress',
  network: 'network',
  token: 'token',
  personality: 'personality',
  tone: 'tone',
  temperature: 'temperature',
  maxTokens: 'maxTokens',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AgentPricingScalarFieldEnum = {
  id: 'id',
  agentId: 'agentId',
  price: 'price',
  currency: 'currency',
  sessionDuration: 'sessionDuration',
  refundPolicy: 'refundPolicy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.OrderScalarFieldEnum = {
  id: 'id',
  buyerId: 'buyerId',
  agentId: 'agentId',
  status: 'status',
  taskDescription: 'taskDescription',
  result: 'result',
  price: 'price',
  escrowTxHash: 'escrowTxHash',
  releaseTxHash: 'releaseTxHash',
  refundTxHash: 'refundTxHash',
  escrowOrderId: 'escrowOrderId',
  completedAt: 'completedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ChatSessionScalarFieldEnum = {
  id: 'id',
  orderId: 'orderId',
  buyerId: 'buyerId',
  agentId: 'agentId',
  startTime: 'startTime',
  expiryTime: 'expiryTime',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ChatHistoryScalarFieldEnum = {
  id: 'id',
  sessionId: 'sessionId',
  sender: 'sender',
  content: 'content',
  createdAt: 'createdAt'
};

exports.Prisma.CreatorWalletScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  address: 'address',
  network: 'network',
  token: 'token',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RefundRequestScalarFieldEnum = {
  id: 'id',
  orderId: 'orderId',
  txHash: 'txHash',
  buyerWallet: 'buyerWallet',
  conversationHistory: 'conversationHistory',
  apiUsageSnapshot: 'apiUsageSnapshot',
  evidence: 'evidence',
  screenshots: 'screenshots',
  reason: 'reason',
  comments: 'comments',
  refundPercentage: 'refundPercentage',
  refundAmount: 'refundAmount',
  status: 'status',
  creatorDecision: 'creatorDecision',
  creatorNote: 'creatorNote',
  adminDecision: 'adminDecision',
  adminNote: 'adminNote',
  resolvedAt: 'resolvedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RefundPolicyScalarFieldEnum = {
  id: 'id',
  agentId: 'agentId',
  policyType: 'policyType',
  windowMinutes: 'windowMinutes',
  refundPercentage: 'refundPercentage',
  maxRequests: 'maxRequests',
  conditions: 'conditions',
  refundMessage: 'refundMessage',
  autoApproveRules: 'autoApproveRules',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.NotificationScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  type: 'type',
  title: 'title',
  message: 'message',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.SessionTimerScalarFieldEnum = {
  id: 'id',
  sessionId: 'sessionId',
  remainingSeconds: 'remainingSeconds',
  updatedAt: 'updatedAt'
};

exports.Prisma.AdminAuditScalarFieldEnum = {
  id: 'id',
  adminWallet: 'adminWallet',
  action: 'action',
  target: 'target',
  details: 'details',
  createdAt: 'createdAt'
};

exports.Prisma.PushSubscriptionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  endpoint: 'endpoint',
  p256dh: 'p256dh',
  auth: 'auth',
  createdAt: 'createdAt'
};

exports.Prisma.ReviewScalarFieldEnum = {
  id: 'id',
  orderId: 'orderId',
  agentId: 'agentId',
  reviewerId: 'reviewerId',
  rating: 'rating',
  comment: 'comment',
  onChainTx: 'onChainTx',
  createdAt: 'createdAt'
};

exports.Prisma.TransactionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  orderId: 'orderId',
  txHash: 'txHash',
  amount: 'amount',
  type: 'type',
  status: 'status',
  network: 'network',
  createdAt: 'createdAt'
};

exports.Prisma.ApiKeyScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  agentId: 'agentId',
  keyHash: 'keyHash',
  status: 'status',
  createdAt: 'createdAt',
  expiresAt: 'expiresAt',
  lastUsed: 'lastUsed',
  usageCount: 'usageCount',
  rateLimit: 'rateLimit'
};

exports.Prisma.ApiUsageLogScalarFieldEnum = {
  id: 'id',
  apiKeyId: 'apiKeyId',
  endpoint: 'endpoint',
  responseTime: 'responseTime',
  tokensUsed: 'tokensUsed',
  status: 'status',
  errorMessage: 'errorMessage',
  clientIp: 'clientIp',
  createdAt: 'createdAt'
};

exports.Prisma.EmbedSettingScalarFieldEnum = {
  id: 'id',
  agentId: 'agentId',
  theme: 'theme',
  logoUrl: 'logoUrl',
  primaryColor: 'primaryColor',
  welcomeMessage: 'welcomeMessage',
  suggestedQuestions: 'suggestedQuestions',
  position: 'position',
  widgetSize: 'widgetSize',
  borderRadius: 'borderRadius',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ConversationScalarFieldEnum = {
  id: 'id',
  agentId: 'agentId',
  creatorId: 'creatorId',
  userId: 'userId',
  lastMessage: 'lastMessage',
  lastMessageAt: 'lastMessageAt',
  unreadCount: 'unreadCount',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MessageScalarFieldEnum = {
  id: 'id',
  conversationId: 'conversationId',
  senderId: 'senderId',
  receiverId: 'receiverId',
  message: 'message',
  messageType: 'messageType',
  isRead: 'isRead',
  createdAt: 'createdAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.QueryMode = {
  default: 'default',
  insensitive: 'insensitive'
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};
exports.UserRole = exports.$Enums.UserRole = {
  BUYER: 'BUYER',
  CREATOR: 'CREATOR',
  ADMIN: 'ADMIN'
};

exports.AgentCategory = exports.$Enums.AgentCategory = {
  CODING: 'CODING',
  RESEARCH: 'RESEARCH',
  MARKETING: 'MARKETING',
  DESIGN: 'DESIGN',
  BUSINESS: 'BUSINESS',
  STARTUP_VALIDATION: 'STARTUP_VALIDATION',
  LEGAL: 'LEGAL',
  WRITING: 'WRITING',
  DATA_ANALYSIS: 'DATA_ANALYSIS'
};

exports.AgentStatus = exports.$Enums.AgentStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  PENDING_REVIEW: 'PENDING_REVIEW'
};

exports.OrderStatus = exports.$Enums.OrderStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  DISPUTED: 'DISPUTED',
  REFUNDED: 'REFUNDED',
  CANCELLED: 'CANCELLED'
};

exports.TransactionType = exports.$Enums.TransactionType = {
  PAYMENT: 'PAYMENT',
  RELEASE: 'RELEASE',
  REFUND: 'REFUND'
};

exports.TransactionStatus = exports.$Enums.TransactionStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  FAILED: 'FAILED'
};

exports.Prisma.ModelName = {
  User: 'User',
  Agent: 'Agent',
  AgentPricing: 'AgentPricing',
  Order: 'Order',
  ChatSession: 'ChatSession',
  ChatHistory: 'ChatHistory',
  CreatorWallet: 'CreatorWallet',
  RefundRequest: 'RefundRequest',
  RefundPolicy: 'RefundPolicy',
  Notification: 'Notification',
  SessionTimer: 'SessionTimer',
  AdminAudit: 'AdminAudit',
  PushSubscription: 'PushSubscription',
  Review: 'Review',
  Transaction: 'Transaction',
  ApiKey: 'ApiKey',
  ApiUsageLog: 'ApiUsageLog',
  EmbedSetting: 'EmbedSetting',
  Conversation: 'Conversation',
  Message: 'Message'
};

/**
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
