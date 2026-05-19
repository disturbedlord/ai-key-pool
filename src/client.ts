import { ProviderManager } from "./providerManager.js";
import {
  AllKeysFailedError,
  AllKeysOfProviderFailedError,
  classifyError,
  isModelError,
} from "./utils.js";
import type {
  ExecutionContext,
  ExecutionResult,
  KeyPoolConfig,
} from "./types.ts";
import { Provider } from "./provider.js";

export class KeyPool {
  private providerManager: ProviderManager;
  private hooks;
  private strategy = "priority";

  // For Strategy "sticky"
  private lastUsedProviderIndex: number = 0;
  private lastUsedModelIndex: number = 0;

  // For Strategy RR
  private lastUsedProviderIndexRR: number = -1;
  private lastUsedModelIndexRR: number = -1;

  constructor(config: KeyPoolConfig) {
    if (config.strategy) this.strategy = config.strategy;

    this.providerManager = new ProviderManager(
      config.providers,
      config.cooldownMs,
    );

    this.hooks = config.hooks || {};
  }

  async execute<T>(
    providerName: string,
    fn: (context: ExecutionContext) => Promise<T>,
  ): Promise<ExecutionResult<T>> {
    const provider = this.providerManager.getProvider(providerName);

    let lastError: any;

    const models = provider.models;

    for (let i = 0; i < models.length; i++) {
      const model =
        this.strategy === "sticky"
          ? models[(this.lastUsedModelIndex + i) % models.length]
          : models[i];

      if (!model) {
        throw new Error("No model found at index " + i);
      }

      if (i > 0) {
        this.hooks.onModelSwitch?.({
          provider: provider.name,
          from: models[i - 1]!,
          to: model!,
        });
      }
      while (provider.keyManager.hasMoreValidKeys()) {
        const key = provider.keyManager.getNextKey();

        try {
          const data = await fn({
            apiKey: key,
            provider: provider.name,
            model,
          });

          this.lastUsedModelIndex =
            (this.lastUsedModelIndex + i) % models.length;

          return {
            provider: provider.name,
            model,
            data,
          };
        } catch (error: any) {
          lastError = error;

          if (isModelError(error, provider.name)) {
            // if Modal error, don't check with other keys
            // since they will always break as the model is wrong
            // ex : misspelled model names (gpt-40-mini)
            break;
          }

          const errorType = classifyError(error);

          this.hooks.onKeyFailure?.({
            provider: provider.name,
            reason: error.message,
          });

          if (errorType === "invalid_key") {
            provider.keyManager.disableKey(key);
            continue;
          }

          if (errorType === "temporary") {
            provider.keyManager.markFailure(key);
            continue;
          }

          break;
        }
      }
    }

    throw new AllKeysOfProviderFailedError(providerName);
  }

  async executeWithFallback<T>(
    providers: string[],
    fn: (context: ExecutionContext) => Promise<T>,
  ): Promise<ExecutionResult<T>> {
    let lastError: any;
    for (let i = 0; i < providers.length; i++) {
      const provider =
        this.strategy === "sticky"
          ? providers[(this.lastUsedProviderIndex + i) % providers.length]
          : this.strategy === "round-robin"
            ? providers[
                (this.lastUsedProviderIndexRR + i + 1) % providers.length
              ]
            : providers[i];

      if (i > 0) {
        this.hooks.onProviderSwitch?.({
          from: providers[i - 1]!,
          to: provider!,
        });
      }

      try {
        const result = await this.execute(provider!, fn);
        this.lastUsedProviderIndex =
          (this.lastUsedProviderIndex + i) % providers.length;

        this.lastUsedProviderIndexRR =
          (this.lastUsedProviderIndexRR + i + 1) % providers.length;

        return result;
      } catch (error) {
        this.lastUsedModelIndex = 0;
        if (error instanceof AllKeysOfProviderFailedError) {
          continue;
        }

        throw error;
      }
    }

    throw new AllKeysFailedError();
  }
}
