// Example: automatic fallback across OpenAI → Gemini → OpenRouter
// Demonstrates provider switching + key rotation + failure resilience

import OpenAI from "openai";
import { KeyPool } from "ai-key-pool";
import { GoogleGenAI } from "@google/genai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText } from "ai";

// KeyPool handles:
// - provider routing
// - key rotation
// - automatic fallback on failure
const pool = new KeyPool({
  cooldownMs: 30000,
  providers: [
    {
      name: "gemini",
      keys: ["geminiApiKey"],
      models: ["gemini-2.5-flash"],
    },
    {
      name: "openai",
      keys: ["openApiKey1", "openApiKey2"],
      models: ["gpt-4o", "gpt-4o-mini"],
    },
    {
      name: "openrouter",
      keys: ["openRouterApiKey1", "openRouterApiKey2", "openRouterApiKey3"],
      models: ["gpt-4o", "gpt-4o-mini"],
    },
  ],
});

const prompt = "Explain the purpose of life in 2 lines.";

const runOpenAI = (apiKey: string, model: string) => {
  const client = new OpenAI({ apiKey });

  return client.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
  });
};

const runGeminiAI = (apiKey: string, model: string) => {
  const ai = new GoogleGenAI({ apiKey });

  return ai.models.generateContent({
    model,
    contents: prompt,
  });
};

const runOpenrouterAI = (apiKey: string, model: string) => {
  const openrouter = createOpenRouter({ apiKey });

  return generateText({
    model: openrouter(model),
    prompt,
  });
};

const result = await pool.executeWithFallback(
  ["gemini", "openai", "openrouter"], // order of fallback priority

  async ({ apiKey, provider, model }) => {
    if (!model) throw new Error("Model missing");

    switch (provider) {
      case "openai":
        return runOpenAI(apiKey, model);

      case "gemini":
        return runGeminiAI(apiKey, model);

      case "openrouter":
        return runOpenrouterAI(apiKey, model);

      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  },
);

console.log(result);
