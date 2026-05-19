export class KeyManager {
  private keys: string[];
  private cooldowns = new Map<string, number>();
  private disabledKeys = new Set<string>();
  private currentIndex = 0;
  private cooldownMs: number;

  constructor(keys: string[], cooldownMs = 60000) {
    this.keys = keys;
    this.cooldownMs = cooldownMs;
  }

  getNextKey(): string {
    const now = Date.now();

    for (let i = 0; i < this.keys.length; i++) {
      const index = (this.currentIndex + i) % this.keys.length;

      const key = this.keys[index];

      if (key && this.disabledKeys.has(key)) {
        continue;
      }

      const cooldownUntil = (key && this.cooldowns.get(key)) || 0;

      if (cooldownUntil <= now) {
        this.currentIndex = (index + 1) % this.keys.length;

        return key!;
      }
    }

    throw new Error("No available keys");
  }

  hasMoreValidKeys() {
    const now = Date.now();
    // Revert cooldown keys
    this.cooldowns.forEach((val, key) => {
      if (val < now) {
        // cooldown complete, remove these keys
        this.cooldowns.delete(key);
      }
    });

    if (this.keys.length > this.cooldowns.size + this.disabledKeys.size) {
      return true;
    }
    return false;
  }

  markFailure(key: string) {
    this.cooldowns.set(key, Date.now() + this.cooldownMs);
  }

  disableKey(key: string) {
    this.disabledKeys.add(key);
  }
}
