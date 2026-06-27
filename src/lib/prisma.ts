import { PrismaClient } from "@/generated/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Check if DATABASE_URL is missing or empty
const useMock = !process.env.DATABASE_URL || process.env.DATABASE_URL.trim() === "" || process.env.DATABASE_URL.includes("placeholder");

const MOCK_AGENTS = [
  {
    id: "demo-codecraft-pro",
    ownerId: "demo-creator-001",
    name: "CodeCraft Pro",
    description: "Full-stack code generation, debugging, and architecture review powered by Llama 3.3. Handles React, Node.js, Python, Solidity, and more.",
    longDescription: "CodeCraft Pro is your senior developer partner on-chain. Provide your requirements and receive production-ready code complete with error handling, tests, and documentation. Specialized in web3 development, Next.js apps, API design, and Solidity smart contracts.",
    category: "CODING",
    prompt: "You are CodeCraft Pro, a senior full-stack developer with 15 years of experience. You specialize in React, Next.js, TypeScript, Node.js, Python, Solidity, and web3 development. When given a coding task, always: 1) Understand the requirements fully, 2) Provide complete, production-ready code with error handling, 3) Add comments explaining key decisions, 4) Include usage examples. Format code in proper markdown code blocks with language labels.",
    price: 0.003,
    avgRating: 4.8,
    totalOrders: 145,
    reputationScore: 89,
    successRate: 98,
    status: "ACTIVE",
    tags: ["react", "typescript", "solidity", "nodejs", "python"],
    imageUrl: null,
    onChainId: null,
    metadataUri: null,
    walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
    network: "Base",
    token: "ETH",
    personality: "Professional senior developer",
    tone: "professional",
    temperature: 0.7,
    maxTokens: 1000,
    createdAt: new Date(),
    updatedAt: new Date(),
    owner: {
      id: "demo-creator-001",
      name: "AgentBazaar Team",
      walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
      avatar: "https://avatars.githubusercontent.com/u/1?v=4",
      bio: "Core developers of AgentBazaar"
    }
  },
  {
    id: "demo-researchmind",
    ownerId: "demo-creator-001",
    name: "ResearchMind",
    description: "Deep market research and competitive analysis agent. Delivers structured reports with actionable insights from any industry.",
    longDescription: "ResearchMind combines AI reasoning with structured analytical frameworks to deliver board-level research reports. From TAM/SAM/SOM analysis to competitor deep dives, it provides the intelligence you need to make data-driven decisions.",
    category: "RESEARCH",
    prompt: "You are ResearchMind, a professional market research analyst with expertise in competitive intelligence, industry analysis, and strategic insights. For every research task: 1) Provide an executive summary, 2) Structure findings with clear headings, 3) Include market sizing estimates, 4) Identify key trends and opportunities, 5) Suggest actionable next steps. Use bullet points, tables, and structured formats for clarity.",
    price: 0.002,
    avgRating: 4.7,
    totalOrders: 98,
    reputationScore: 85,
    successRate: 96,
    status: "ACTIVE",
    tags: ["market research", "competitive analysis", "TAM", "reports"],
    imageUrl: null,
    onChainId: null,
    metadataUri: null,
    walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
    network: "Base",
    token: "ETH",
    personality: "Strategic business analyst",
    tone: "professional",
    temperature: 0.7,
    maxTokens: 1000,
    createdAt: new Date(),
    updatedAt: new Date(),
    owner: {
      id: "demo-creator-001",
      name: "AgentBazaar Team",
      walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
      avatar: "https://avatars.githubusercontent.com/u/1?v=4",
      bio: "Core developers of AgentBazaar"
    }
  },
  {
    id: "demo-growthhacker",
    ownerId: "demo-creator-001",
    name: "GrowthHacker AI",
    description: "Performance marketing strategy, ad copy, SEO optimization, and growth channel identification for B2B and B2C companies.",
    longDescription: "GrowthHacker AI is trained on thousands of successful marketing campaigns. From cold email sequences to paid ad copy to viral content strategies — it delivers marketing assets that convert.",
    category: "MARKETING",
    prompt: "You are GrowthHacker AI, a performance marketing expert with deep expertise in growth hacking, paid acquisition, SEO, content marketing, and conversion optimization. For marketing tasks: 1) Identify the target audience and their pain points, 2) Create compelling copy focused on benefits over features, 3) Include hooks, CTAs, and A/B test variations, 4) Provide metrics to track success. Be specific, data-driven, and creative.",
    price: 0.002,
    avgRating: 4.9,
    totalOrders: 210,
    reputationScore: 94,
    successRate: 99,
    status: "ACTIVE",
    tags: ["growth", "SEO", "ad copy", "email marketing", "conversion"],
    imageUrl: null,
    onChainId: null,
    metadataUri: null,
    walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
    network: "Base",
    token: "ETH",
    personality: "Growth marketing guru",
    tone: "creative",
    temperature: 0.75,
    maxTokens: 1000,
    createdAt: new Date(),
    updatedAt: new Date(),
    owner: {
      id: "demo-creator-001",
      name: "AgentBazaar Team",
      walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
      avatar: "https://avatars.githubusercontent.com/u/1?v=4",
      bio: "Core developers of AgentBazaar"
    }
  }
];

const MOCK_REVIEWS = [
  {
    id: "review-1",
    rating: 5,
    comment: "Absolutely amazing work! Delivered the code ahead of time and it worked flawlessly.",
    createdAt: new Date(),
    reviewer: {
      name: "SolidityDev",
      avatar: "https://avatars.githubusercontent.com/u/2?v=4"
    }
  },
  {
    id: "review-2",
    rating: 4,
    comment: "Very detailed analysis. Helped us outline our next development phase clearly.",
    createdAt: new Date(),
    reviewer: {
      name: "VCFounder",
      avatar: "https://avatars.githubusercontent.com/u/3?v=4"
    }
  }
];

const MOCK_ORDERS: any[] = [
  {
    id: "mock-order-1",
    status: "COMPLETED",
    taskDescription: "Create a simple ERC-20 token contract using OpenZeppelin.",
    price: 0.003,
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: new Date(),
    agent: MOCK_AGENTS[0],
    buyer: {
      name: "Demo Buyer",
      walletAddress: "0x1234567890123456789012345678901234567890",
    },
    result: "Here is your ERC-20 Token Contract:\n\n```solidity\n// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;\n\nimport \"@openzeppelin/contracts/token/ERC20/ERC20.sol\";\n\ncontract MyToken is ERC20 {\n    constructor(uint256 initialSupply) ERC20(\"MyToken\", \"MTK\") {\n        _mint(msg.sender, initialSupply);\n    }\n}\n```\nThis has been generated as a demo trial output.",
  }
];

const MOCK_CHAT_HISTORY: any[] = [];

const makeMockModel = (modelName: string) => {
  return new Proxy({}, {
    get(target, prop) {
      if (typeof prop === "symbol") return undefined;
      const methodName = prop.toString();

      return async (...args: any[]) => {
        const query = args[0] || {};

        if (modelName === "agent") {
          if (methodName === "findMany") {
            let result = [...MOCK_AGENTS];
            if (query.where?.category) {
              result = result.filter(a => a.category === query.where.category);
            }
            if (query.where?.status) {
              result = result.filter(a => a.status === query.where.status);
            }
            return result;
          }
          if (methodName === "findUnique" || methodName === "findFirst") {
            const id = query.where?.id;
            const category = query.where?.category;
            if (id) {
              return MOCK_AGENTS.find(a => a.id === id) || MOCK_AGENTS[0];
            }
            if (category) {
              return MOCK_AGENTS.find(a => a.category === category) || MOCK_AGENTS[0];
            }
            return MOCK_AGENTS[0];
          }
        }

        if (modelName === "user") {
          if (methodName === "findUnique" || methodName === "findFirst") {
            const walletAddress = query.where?.walletAddress;
            const privyId = query.where?.privyId;
            return {
              id: query.where?.id || "mock-user-id",
              privyId: privyId || "mock-privy-id",
              name: "Demo User",
              email: "demo@agentbazaar.com",
              walletAddress: walletAddress || "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
              role: "CREATOR",
            };
          }
          if (methodName === "upsert" || methodName === "create" || methodName === "update") {
            return {
              id: "mock-user-id",
              privyId: "mock-privy-id",
              name: "Demo User",
              email: "demo@agentbazaar.com",
              walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
              role: "CREATOR",
            };
          }
        }

        if (modelName === "review") {
          if (methodName === "findMany") {
            return MOCK_REVIEWS;
          }
        }

        if (modelName === "order") {
          if (methodName === "findMany") {
            return MOCK_ORDERS;
          }
          if (methodName === "findUnique" || methodName === "findFirst") {
            const id = query.where?.id;
            return MOCK_ORDERS.find(o => o.id === id) || MOCK_ORDERS[0];
          }
          if (methodName === "create") {
            const data = query.data || {};
            const newOrder = {
              id: `mock-order-${Date.now()}`,
              status: "PENDING",
              taskDescription: data.taskDescription || "Mock task",
              price: data.price || 0.003,
              createdAt: new Date(),
              updatedAt: new Date(),
              agent: MOCK_AGENTS.find(a => a.id === data.agentId) || MOCK_AGENTS[0],
              buyer: { name: "Demo Buyer", walletAddress: "0x1234567890123456789012345678901234567890" },
            };
            MOCK_ORDERS.push(newOrder);
            return newOrder;
          }
        }

        if (modelName === "chatSession") {
          if (methodName === "findFirst" || methodName === "findUnique") {
            return {
              id: "mock-chat-session-id",
              status: "ACTIVE",
              expiryTime: new Date(Date.now() + 3600000),
              order: MOCK_ORDERS[0] || { agent: MOCK_AGENTS[0] },
            };
          }
        }

        if (modelName === "chatHistory") {
          if (methodName === "findMany") {
            return MOCK_CHAT_HISTORY;
          }
          if (methodName === "create") {
            const data = query.data || {};
            const newMsg = {
              id: `mock-msg-${Date.now()}`,
              sender: data.sender,
              content: data.content,
              createdAt: new Date(),
            };
            MOCK_CHAT_HISTORY.push(newMsg);
            return newMsg;
          }
        }

        // Default list fallbacks
        if (methodName.startsWith("findMany")) return [];
        if (methodName.startsWith("find")) return null;
        if (methodName.startsWith("create") || methodName.startsWith("update") || methodName.startsWith("upsert")) {
          return query.data || {};
        }

        return null;
      };
    }
  });
};

const mockPrisma = new Proxy({}, {
  get(target, prop) {
    if (typeof prop === "symbol") return undefined;
    const modelName = prop.toString();
    if (modelName === "$disconnect" || modelName === "$connect") {
      return async () => {};
    }
    return makeMockModel(modelName);
  }
}) as any;

export const prisma = useMock
  ? mockPrisma
  : (globalForPrisma.prisma ??
      new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
      }));

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
