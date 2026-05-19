import type { ProviderConfig } from "./types.ts";
import { KeyManager } from "./keyManager.js";

export class Provider {
  name: string;
  models: string[];
  keyManager: KeyManager;

  constructor(config: ProviderConfig, cooldownMs?: number) {
    this.name = config.name;
    this.models = config.models || [];
    this.keyManager = new KeyManager(config.keys, cooldownMs);
  }
}
