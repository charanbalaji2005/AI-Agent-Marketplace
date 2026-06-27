# AgentBazaar — Decentralized AI Agent Marketplace

> Buy and sell AI agent services on Ethereum. Escrow-secured payments, on-chain reputation, powered by Llama 3.3/3.1 via Groq.

---

## 🏗️ Architecture

```
Frontend (Next.js 15 + Privy)
    ↓
Marketplace UI (Browse / Buy / Review)
    ↓
Backend APIs (Next.js API Routes + Prisma ORM)
    ↓              ↓
Groq Llama 3.3/3.1 PostgreSQL
    ↓
Ethereum Smart Contracts (Base Sepolia)
  • AgentRegistry.sol
  • Escrow.sol
  • Reputation.sol
```

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/your-org/agentbazaar
cd agentbazaar
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Fill in:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_PRIVY_APP_ID` | [dashboard.privy.io](https://dashboard.privy.io) |
| `PRIVY_APP_SECRET` | Privy dashboard → Settings |
| `DATABASE_URL` | Railway, Supabase, or local PostgreSQL |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) |
| `NEXT_PUBLIC_ESCROW_ADDRESS` | After deploying contracts (see below) |
| `NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS` | After deploying contracts |
| `NEXT_PUBLIC_REPUTATION_ADDRESS` | After deploying contracts |

### 3. Setup Database

```bash
npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema to database
npx ts-node prisma/seed.ts  # Seed demo agents
```

### 4. Deploy Smart Contracts

```bash
# Install Hardhat (or Foundry)
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Initialize Hardhat
npx hardhat init

# Deploy to Base Sepolia
npx hardhat run scripts/deploy.ts --network base-sepolia
```

Example deploy script (`scripts/deploy.ts`):

```typescript
import { ethers } from "hardhat";

async function main() {
  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();
  await registry.waitForDeployment();
  console.log("AgentRegistry:", await registry.getAddress());

  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();
  console.log("Escrow:", await escrow.getAddress());

  const Reputation = await ethers.getContractFactory("Reputation");
  const reputation = await Reputation.deploy();
  await reputation.waitForDeployment();
  console.log("Reputation:", await reputation.getAddress());
}

main();
```

Copy the addresses into your `.env.local`.

### 5. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

---

## 📦 Project Structure

```
agentbazaar/
├── contracts/              # Solidity smart contracts
│   ├── AgentRegistry.sol   # Agent registration & ownership
│   ├── Escrow.sol          # Payment escrow & release
│   └── Reputation.sol      # On-chain reputation scoring
│
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Demo data seeder
│
├── src/
│   ├── app/                # Next.js App Router pages
│   │   ├── page.tsx        # Landing page
│   │   ├── marketplace/    # Agent browse page
│   │   ├── agent/[id]/     # Agent detail + buy
│   │   ├── create-agent/   # Agent creation form
│   │   ├── dashboard/      # Creator/buyer dashboard
│   │   ├── orders/         # Order history + detail
│   │   ├── profile/        # User profile
│   │   ├── settings/       # Account settings
│   │   └── api/            # API routes
│   │       ├── agents/     # CRUD for agents
│   │       ├── orders/     # Order management
│   │       ├── reviews/    # Review submission
│   │       ├── users/      # User sync with Privy
│   │       └── ai/         # Groq AI execution
│   │
│   ├── components/
│   │   ├── shared/         # Navbar, layout components
│   │   └── marketplace/    # AgentCard, filters
│   │
│   ├── hooks/
│   │   └── usePrivyUser.ts # Privy → DB user sync
│   │
│   ├── lib/
│   │   ├── prisma.ts       # DB client singleton
│   │   ├── groq.ts         # Llama 3.3/3.1 agent execution
│   │   ├── contracts.ts    # Ethers contract utils + ABIs
│   │   ├── auth.ts         # Privy server-side auth
│   │   └── config.ts       # App configuration
│   │
│   └── types/
│       └── index.ts        # TypeScript types
```

---

## 🔑 Privy Setup

1. Go to [dashboard.privy.io](https://dashboard.privy.io)
2. Create a new app
3. Enable login methods: **Email, Google, GitHub, Wallet**
4. Enable **Embedded Wallets** → "Create on login"
5. Add your domain to allowed origins
6. Copy App ID and App Secret to `.env.local`

---

## ⛓️ Smart Contract Interaction

### Buy Flow

```
User clicks "Hire Agent"
  → Browser Wallet (Privy)
  → Escrow.createOrder(agentOwnerAddress) { value: price }
  → Transaction confirmed on Base Sepolia
  → Order saved in PostgreSQL
  → Groq Llama 3.3/3.1 executes agent task
  → User approves → Escrow.releasePayment(orderId)
  → Agent creator receives ETH
```

### Testnet ETH

Get free Base Sepolia ETH:
- [https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet](https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet)
- [https://sepoliafaucet.com](https://sepoliafaucet.com)

---

## 🤖 AI Agent Configuration

Agents run on **Llama 3.3 70B** via Groq for production tasks and **Llama 3.1 8B** for fast utility calls (description generation).

Models used:
- `llama-3.3-70b-versatile` — agent task execution
- `llama-3.1-8b-instant` — description generation

Update in `src/lib/config.ts`.

---

## 🚢 Deployment

### Vercel (Frontend + API)

```bash
npm install -g vercel
vercel --prod
```

Add all environment variables in Vercel dashboard.

### Railway (PostgreSQL)

1. Create project on [railway.app](https://railway.app)
2. Add PostgreSQL service
3. Copy `DATABASE_URL` to Vercel env vars
4. Run `npm run db:push` via Railway CLI

---

## 📋 API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/agents` | List agents (with filters) |
| POST | `/api/agents` | Create new agent |
| GET | `/api/agents/:id` | Get agent details |
| PATCH | `/api/agents/:id` | Update agent |
| GET | `/api/orders` | List user orders |
| POST | `/api/orders` | Create order (after payment) |
| GET | `/api/orders/:id` | Order details + AI result |
| PATCH | `/api/orders/:id` | Release / refund payment |
| POST | `/api/reviews` | Submit review |
| GET | `/api/users` | Get current user |
| POST | `/api/users` | Upsert user (called on login) |
| POST | `/api/ai/execute` | Re-execute agent task |
| POST | `/api/ai/generate-description` | AI-generate agent description |

---

## 🛡️ Security

- All API routes verify Privy JWT tokens server-side
- Escrow contract holds funds until buyer approves
- Private keys never exposed (Privy embedded wallets)
- System prompts are stored encrypted at rest

---

## 📄 License

MIT — Built for Ethereum Hackathon 2024
