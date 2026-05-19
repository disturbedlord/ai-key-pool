import { GoogleGenAI } from "@google/genai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { KeyPool } from "./dist/index.js";
import { generateText } from "ai";
import OpenAI from "openai";

const pool = new KeyPool({
  strategy: "priority",
  cooldownMs: 100,
  providers: [
    {
      name: "gemini",
      keys: ["geminiApiKey"],
      models: ["gemini-2.5-flash"],
    },
    {
      name: "openai",
      keys: ["key1", "key2"],
      models: ["gpt-4o", "gpt-4o-mini"],
    },
    {
      name: "openrouter",
      keys: ["openRouterApiKey"],
      models: ["gpt-4o", "gpt-4o-mini"],
    },
  ],
  hooks: {
    onKeyFailure: (event) => {},

    onProviderSwitch: (event) => {},

    onModelSwitch: (event) => {},
  },
});

// Example: simple agent loop using KeyPool
// The agent can retry across providers if one fails
const state = {
  task: "Plan a 1-day trip to thailand",
  steps: [] as string[],
};

const promptBuilder = () => `
You are an autonomous assistant.

Task: ${state.task}

So far steps:
${state.steps.join("\n") || "none"}

Instructions:
- Analyze completed steps and determine the SINGLE next logical action needed.
- Do NOT repeat, summarize, or rephrase completed steps.
- Return only one short actionable next step that moves the task forward.

Output format:
Step N: <action>
`;

async function runOpenAI(apiKey: string, model: string, prompt: string) {
  const client = new OpenAI({ apiKey });

  const res = await client.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
  });

  return res.choices[0].message.content;
}

async function runGemini(apiKey: string, model: string, prompt: string) {
  const ai = new GoogleGenAI({ apiKey });

  const res = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  return res.text;
}

async function runOpenRouter(apiKey: string, model: string, prompt: string) {
  const openrouter = createOpenRouter({ apiKey });

  const res = await generateText({
    model: openrouter(model),
    prompt,
  });

  return res.text;
}

async function agentLoop() {
  for (let i = 0; i < 3; i++) {
    const prompt = promptBuilder();

    const step = await pool.executeWithFallback(
      ["gemini", "openai", "openrouter"],
      async ({ apiKey, provider, model }) => {
        if (!model) throw new Error("Model missing");

        switch (provider) {
          case "openai":
            return runOpenAI(apiKey, model, prompt);

          case "gemini":
            return runGemini(apiKey, model, prompt);

          case "openrouter":
            return runOpenRouter(apiKey, model, prompt);

          default:
            throw new Error("Unknown provider");
        }
      },
    );

    state.steps.push(step.data ?? "No response");

    console.log(step.data);
  }

  console.log("\nFinal Plan:\n", state.steps);
}

agentLoop().catch(console.error);
