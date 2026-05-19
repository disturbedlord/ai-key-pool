import OpenAI from "openai";
import { KeyPool } from "ai-key-pool";

// Create a key pool instance
// - manages multiple API keys
// - handles cooldown + fallback automatically
const pool = new KeyPool({
  cooldownMs: 30000, // wait time in ms before reusing a failed/rate-limited key
  providers: [
    {
      name: "openai",
      keys: ["YOUR_KEY_1", "YOUR_KEY_2"], // multiple keys for rotation/fallback
      models: ["gpt-4o", "gpt-4o-mini"], // models that can be used for this provider
    },
  ],
});

// Wrapper for OpenAI request using a specific key + model
const runOpenAI = (apiKey: string, model: string) => {
  const client = new OpenAI({
    apiKey,
  });

  // normal OpenAI chat completion call using OpenAI SDK
  return client.chat.completions.create({
    model,
    messages: [
      {
        role: "user",
        content: "Explain ai-key-pool library from npm",
      },
    ],
  });
};

async function main() {
  // Execute with automatic:
  // - key rotation
  // - fallback on failure/rate limit
  const result = await pool.executeWithFallback(
    ["openai"], // providers to try in order
    async ({ apiKey, provider, model }) => {
      switch (provider) {
        case "openai":
          // ensure model exists before calling API
          if (!model) throw new Error("Model is required");

          // run your own SDK implementation
          return runOpenAI(apiKey, model);

        default:
          // safety fallback if unknown provider is passed
          throw new Error(`Unknown provider: ${provider}`);
      }
    },
  );

  console.log(result);
}

// run the example
main().catch(console.error);
