const { ethers } = require("hardhat");

async function main() {
  console.log("Starting deployment...");

  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();
  await registry.waitForDeployment();
  console.log("AgentRegistry address:", await registry.getAddress());

  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();
  console.log("Escrow address:", await escrow.getAddress());

  const Reputation = await ethers.getContractFactory("Reputation");
  const reputation = await Reputation.deploy();
  await reputation.waitForDeployment();
  console.log("Reputation address:", await reputation.getAddress());

  console.log("Deployment finished successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
