import { Provider } from "./provider.js";
import type { ProviderConfig } from "./types.ts";

export class ProviderManager {
  private providers = new Map<string, Provider>();

  constructor(providers: ProviderConfig[], cooldownMs?: number) {
    for (const provider of providers) {
      this.providers.set(provider.name, new Provider(provider, cooldownMs));
    }
  }

  getProvider(name: string) {
    const provider = this.providers.get(name);

    if (!provider) {
      throw new Error(`Provider not found: ${name}`);
    }

    return provider;
  }
}
