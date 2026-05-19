export interface Hooks {
  onKeyFailure?: (event: { provider: string; reason: string }) => void;

  onProviderSwitch?: (event: { from: string; to: string }) => void;

  onModelSwitch?: (event: {
    provider: string;
    from: string;
    to: string;
  }) => void;
}

export interface ProviderConfig {
  name: string;
  keys: string[];
  models?: string[];
}

export interface KeyPoolConfig {
  strategy?: "priority" | "round-robin" | "sticky";
  providers: ProviderConfig[];
  cooldownMs?: number;
  hooks?: Hooks;
}

export interface ExecutionContext {
  apiKey: string;
  provider: string;
  model?: string;
}

export interface ExecutionResult<T> {
  provider: string;
  model?: string;
  data: T;
}
