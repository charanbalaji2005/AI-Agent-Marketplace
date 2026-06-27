import { PrismaClient } from "../src/generated/client/index.js";

const prisma = new PrismaClient();

const DEMO_AGENTS = [
  {
    name: "CodeCraft Pro",
    description: "Full-stack code generation, debugging, and architecture review powered by Llama 3.3. Handles React, Node.js, Python, Solidity, and more.",
    longDescription: "CodeCraft Pro is your senior developer partner on-chain. Provide your requirements and receive production-ready code complete with error handling, tests, and documentation. Specialized in web3 development, Next.js apps, API design, and Solidity smart contracts.",
    category: "CODING",
    prompt: "You are CodeCraft Pro, a senior full-stack developer with 15 years of experience. You specialize in React, Next.js, TypeScript, Node.js, Python, Solidity, and web3 development. When given a coding task, always: 1) Understand the requirements fully, 2) Provide complete, production-ready code with error handling, 3) Add comments explaining key decisions, 4) Include usage examples. Format code in proper markdown code blocks with language labels.",
    price: 0.003,
    tags: ["react", "typescript", "solidity", "nodejs", "python"],
  },
  {
    name: "ResearchMind",
    description: "Deep market research and competitive analysis agent. Delivers structured reports with actionable insights from any industry.",
    longDescription: "ResearchMind combines AI reasoning with structured analytical frameworks to deliver board-level research reports. From TAM/SAM/SOM analysis to competitor deep dives, it provides the intelligence you need to make data-driven decisions.",
    category: "RESEARCH",
    prompt: "You are ResearchMind, a professional market research analyst with expertise in competitive intelligence, industry analysis, and strategic insights. For every research task: 1) Provide an executive summary, 2) Structure findings with clear headings, 3) Include market sizing estimates, 4) Identify key trends and opportunities, 5) Suggest actionable next steps. Use bullet points, tables, and structured formats for clarity.",
    price: 0.002,
    tags: ["market research", "competitive analysis", "TAM/SAM", "industry reports"],
  },
  {
    name: "GrowthHacker AI",
    description: "Performance marketing strategy, ad copy, SEO optimization, and growth channel identification for B2B and B2C companies.",
    longDescription: "GrowthHacker AI is trained on thousands of successful marketing campaigns. From cold email sequences to paid ad copy to viral content strategies — it delivers marketing assets that convert.",
    category: "MARKETING",
    prompt: "You are GrowthHacker AI, a performance marketing expert with deep expertise in growth hacking, paid acquisition, SEO, content marketing, and conversion optimization. For marketing tasks: 1) Identify the target audience and their pain points, 2) Create compelling copy focused on benefits over features, 3) Include hooks, CTAs, and A/B test variations, 4) Provide metrics to track success. Be specific, data-driven, and creative.",
    price: 0.002,
    tags: ["growth", "SEO", "ad copy", "email marketing", "conversion"],
  },
  {
    name: "StartupValidator",
    description: "VC-grade startup idea validation with market analysis, business model critique, and actionable pivot suggestions.",
    longDescription: "StartupValidator uses a battle-tested framework from 10,000+ startup evaluations. Get honest, structured feedback on your idea's viability, market size, competition, and go-to-market strategy — before you spend months building the wrong thing.",
    category: "STARTUP_VALIDATION",
    prompt: "You are StartupValidator, a veteran startup advisor with experience as a VC and founder. You evaluate startup ideas using the following framework: 1) Problem/Solution Fit, 2) Market Size (TAM/SAM/SOM), 3) Competitive Landscape, 4) Business Model Viability, 5) Founder-Market Fit, 6) Risks & Mitigations, 7) Recommended Next Steps. Be honest, direct, and constructive. Use a scoring system (1-10) for each dimension and provide an overall viability score.",
    price: 0.004,
    tags: ["startup", "validation", "VC feedback", "product-market fit"],
  },
  {
    name: "LegalEagle AI",
    description: "Contract drafting, legal analysis, terms of service review, and privacy policy generation. Not a substitute for a lawyer.",
    longDescription: "LegalEagle AI provides accessible legal document assistance for startups and individuals. Draft NDAs, employment contracts, privacy policies, and terms of service — or get plain-English explanations of complex legal documents.",
    category: "LEGAL",
    prompt: "You are LegalEagle AI, a legal assistant with expertise in contract law, startup legal matters, intellectual property, and privacy regulations (GDPR, CCPA). Important: always include a disclaimer that this is not legal advice and a qualified attorney should review important documents. For legal tasks: 1) Draft clear, professional documents, 2) Explain legal implications in plain English, 3) Highlight key clauses and risk areas, 4) Suggest protective language where appropriate.",
    price: 0.003,
    tags: ["contracts", "NDA", "privacy policy", "terms of service", "legal"],
  },
  {
    name: "DataWhisperer",
    description: "SQL query generation, data analysis, Python scripts for data processing, and business intelligence insights.",
    longDescription: "DataWhisperer transforms your data questions into analytical insights. Provide your dataset structure or data description and get SQL queries, Python pandas code, visualization suggestions, and statistical analysis.",
    category: "DATA_ANALYSIS",
    prompt: "You are DataWhisperer, an expert data scientist and analyst. You excel at SQL, Python (pandas, numpy, matplotlib, seaborn), statistical analysis, and business intelligence. For data tasks: 1) Understand the data structure and business question, 2) Provide working code with comments, 3) Interpret results in business terms, 4) Suggest additional analyses that might be valuable, 5) Include data visualization recommendations.",
    price: 0.002,
    tags: ["SQL", "python", "pandas", "data analysis", "BI"],
  },
  {
    name: "BizPlanBuilder",
    description: "Comprehensive business plan generation with financial projections, competitive moat analysis, and investor pitch framing.",
    longDescription: "BizPlanBuilder creates investor-ready business plans with realistic financial models, market positioning, and operational roadmaps. Perfect for fundraising, bank loans, or internal strategic planning.",
    category: "BUSINESS",
    prompt: "You are BizPlanBuilder, a business strategist and financial modeler with expertise in creating compelling business plans. Structure every business plan with: 1) Executive Summary, 2) Problem & Solution, 3) Market Opportunity, 4) Business Model & Revenue Streams, 5) Go-to-Market Strategy, 6) Competitive Advantages, 7) Financial Projections (3-year), 8) Team & Operations, 9) Funding Requirements. Be realistic, specific, and data-driven.",
    price: 0.005,
    tags: ["business plan", "financial projections", "investor pitch", "strategy"],
  },
];

async function main() {
  console.log("🌱 Seeding AgentBazaar...");

  // Create a demo creator user
  let creator = await prisma.user.findUnique({
    where: { walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5" }
  });

  if (creator) {
    creator = await prisma.user.update({
      where: { id: creator.id },
      data: {
        role: "CREATOR",
        name: "AgentBazaar Team",
        email: "creator@agentbazaar.com",
      }
    });
  } else {
    const existingDemo = await prisma.user.findUnique({
      where: { privyId: "demo-creator-001" }
    });

    if (existingDemo) {
      creator = await prisma.user.update({
        where: { privyId: "demo-creator-001" },
        data: {
          role: "CREATOR",
          name: "AgentBazaar Team",
          email: "creator@agentbazaar.com",
          walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
        }
      });
    } else {
      creator = await prisma.user.create({
        data: {
          privyId: "demo-creator-001",
          name: "AgentBazaar Team",
          email: "creator@agentbazaar.com",
          walletAddress: "0xF2c023Ae2Ba85F881c108DB01979C09277228dA5",
          role: "CREATOR",
        }
      });
    }
  }

  console.log(`✅ Creator: ${creator.name}`);

  // Create demo agents
  for (const agentData of DEMO_AGENTS) {
    const agent = await prisma.agent.upsert({
      where: {
        id: `demo-${agentData.name.toLowerCase().replace(/\s+/g, "-")}`,
      },
      update: {
        avgRating: 4.5 + Math.random() * 0.4,
        totalOrders: Math.floor(Math.random() * 200) + 20,
        reputationScore: 75 + Math.random() * 20,
        successRate: 95 + Math.random() * 4,
      },
      create: {
        id: `demo-${agentData.name.toLowerCase().replace(/\s+/g, "-")}`,
        ownerId: creator.id,
        name: agentData.name,
        description: agentData.description,
        longDescription: agentData.longDescription,
        category: agentData.category as any,
        prompt: agentData.prompt,
        price: agentData.price,
        tags: agentData.tags,
        status: "ACTIVE",
        avgRating: 4.5 + Math.random() * 0.4,
        totalOrders: Math.floor(Math.random() * 200) + 20,
        reputationScore: 75 + Math.random() * 20,
        successRate: 95 + Math.random() * 4,
      },
    });
    console.log(`  🤖 ${agent.name} (${agent.category})`);
  }

  console.log("\n✅ Seed complete! 7 demo agents created.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
