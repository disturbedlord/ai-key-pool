# ai-key-pool

> A resilient failover system for API keys, models, and LLM providers.

**ai-key-pool** is a TypeScript library that provides automatic **API key rotation, model switching, and multi-provider failover** for LLM APIs like OpenAI, Gemini, and OpenRouter.

It ensures your AI application keeps working even when:

- keys hit rate limits
- models fail or become unavailable
- providers throttle or break
- individual requests fail unpredictably

---

## Why this exists

Production LLM apps don’t fail because of logic.

They fail because of:

- rate limits
- quota exhaustion
- unstable providers
- invalid or deprecated models

Most apps handle this manually (if at all).

**ai-key-pool automates this entire reliability layer.**

---

## Features

- 🔁 Automatic API key rotation per provider
- 🧠 Model fallback on failure
- 🌐 Multi-provider failover (OpenAI, Gemini, OpenRouter, etc.)
- ⏳ Key cooldown for rate limit handling
- 🔌 Smart retry pipeline (key → model → provider)
- 🪝 Lifecycle hooks for observability
- 🧩 Fully TypeScript-first

---

## Installation

```bash
npm install ai-key-pool
```
