import "dotenv/config";
import { createFalClient } from "@fal-ai/client";

const agent = createFalClient().agent;

async function main() {
  console.log("Starting fal Agent...");

  const response = await agent.run({
    input: "Generate one product photograph of a blue ceramic mug using a low-cost image model.",
  });

  console.log("Status:", response.status);
  console.log("Response:", response.output_text);
  console.log("Artifacts:", response.artifacts);
  console.log("Pending inputs:", response.pending_inputs);
  console.log("Error:", response.error);
}

main().catch(console.error);