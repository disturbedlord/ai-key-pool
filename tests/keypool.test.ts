import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { KeyPool } from "../src/index.js";
import { AllKeysFailedError } from "../src/utils.js";

describe("KeyPool", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const rateLimitError = {
    response: {
      status: 429,
    },
  };

  const modelError = {
    response: {
      status: 400,
    },
  };

  const createPool = () =>
    new KeyPool({
      cooldownMs: 1000,
      providers: [
        {
          name: "openai",
          keys: ["key1", "key2"],
          models: ["gpt-4o", "gpt-4o-mini"],
        },
        {
          name: "gemini",
          keys: ["gemini1"],
          models: ["gemini-2.5-flash"],
        },
      ],
    });

  it("uses first available key", async () => {
    const pool = createPool();

    const result = await pool.executeWithFallback(
      ["openai"],
      async ({ apiKey }) => apiKey,
    );

    expect(result.data).toBe("key1");
    expect(result.provider).toBe("openai");
    expect(result.model).toBe("gpt-4o");
  });

  it("rotates to next key when current key fails", async () => {
    const pool = createPool();

    const result = await pool.executeWithFallback(
      ["openai"],
      async ({ apiKey }) => {
        if (apiKey === "key1") {
          throw rateLimitError;
        }
        return apiKey;
      },
    );

    expect(result.data).toBe("key2");
    expect(result.provider).toBe("openai");
    expect(result.model).toBe("gpt-4o");
  });

  it("switches provider when all keys in provider fail", async () => {
    const pool = createPool();

    const result = await pool.executeWithFallback(
      ["openai", "gemini"],
      async ({ provider }) => {
        if (provider === "openai") {
          throw rateLimitError;
        }
        return provider;
      },
    );

    expect(result.data).toBe("gemini");
    expect(result.provider).toBe("gemini");
    expect(result.model).toBe("gemini-2.5-flash");
  });

  it("switches model when model fails", async () => {
    const pool = createPool();

    const result = await pool.executeWithFallback(
      ["openai"],
      async ({ model }) => {
        if (model === "gpt-4o") {
          throw modelError;
        }
        return model;
      },
    );

    expect(result.data).toBe("gpt-4o-mini");
    expect(result.provider).toBe("openai");
    expect(result.model).toBe("gpt-4o-mini");
  });

  it("puts failed key on cooldown", async () => {
    const pool = createPool();

    await pool.executeWithFallback(["openai"], async ({ apiKey }) => {
      if (apiKey === "key1") {
        throw rateLimitError;
      }
      return apiKey;
    });

    const result = await pool.executeWithFallback(
      ["openai"],
      async ({ apiKey }) => apiKey,
    );

    expect(result.data).toBe("key2");
    expect(result.model).toBe("gpt-4o");
    expect(result.provider).toBe("openai");
  });

  it("reuses key after cooldown expires", async () => {
    const pool = createPool();

    await pool.executeWithFallback(["openai"], async ({ apiKey }) => {
      if (apiKey === "key1") {
        throw rateLimitError;
      }
      return apiKey;
    });

    vi.advanceTimersByTime(1001);

    const result = await pool.executeWithFallback(
      ["openai"],
      async ({ apiKey }) => apiKey,
    );

    expect(result.data).toBe("key1");
    expect(result.model).toBe("gpt-4o");
    expect(result.provider).toBe("openai");
  });

  it("calls hooks correctly", async () => {
    const onKeyFailure = vi.fn();
    const onProviderSwitch = vi.fn();
    const onModelSwitch = vi.fn();

    const pool = new KeyPool({
      cooldownMs: 1000,
      providers: [
        {
          name: "openai",
          keys: ["key1"],
          models: ["gpt-4o", "gpt-4o-mini"],
        },
        {
          name: "gemini",
          keys: ["gemini1"],
          models: ["gemini-2.5-flash"],
        },
      ],
      hooks: {
        onKeyFailure,
        onProviderSwitch,
        onModelSwitch,
      },
    });

    await pool.executeWithFallback(
      ["openai", "gemini"],
      async ({ provider, model }) => {
        if (provider === "openai" && model === "gpt-4o") {
          throw new Error("fail");
        }
        if (provider === "openai" && model === "gpt-4o-mini") {
          throw new Error("fail again");
        }
        return "success";
      },
    );

    expect(onKeyFailure).toHaveBeenCalled();
    expect(onModelSwitch).toHaveBeenCalled();
    expect(onProviderSwitch).toHaveBeenCalled();
  });

  it("throws AllKeysFailedError when all keys fail", async () => {
    const pool = createPool();

    await expect(
      pool.executeWithFallback(["openai", "gemini"], async () => {
        throw rateLimitError;
      }),
    ).rejects.toThrow(AllKeysFailedError);
  });

  it("handles concurrent requests safely", async () => {
    const pool = createPool();

    const results = await Promise.all([
      pool.executeWithFallback(["openai"], async ({ apiKey }) => apiKey),
      pool.executeWithFallback(["openai"], async ({ apiKey }) => apiKey),
      pool.executeWithFallback(["openai"], async ({ apiKey }) => apiKey),
    ]);

    expect(results.length).toBe(3);
  });
});
