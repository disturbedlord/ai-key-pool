import OpenAI from "openai";
import { KeyPool } from "ai-key-pool";

const pool = new KeyPool({
  cooldownMs: 30000,
  providers: [
    {
      name: "openai",
      keys: ["key1", "key2"],
      models: ["gpt-4o"],
    },
  ],
});

const result = await pool.executeWithFallback(
  ["openai"],
  async ({ apiKey, model }) => {
    // OpenAI SDK Implementation
    const client = new OpenAI({ apiKey });

    return client.chat.completions.create({
      model: model!,
      messages: [{ role: "user", content: "Hello!" }],
    });
  },
);

console.log(result);
