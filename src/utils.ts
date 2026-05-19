export function classifyError(error: any) {
  const status = error?.status || error?.response?.status;

  if ([401, 403].includes(status)) {
    return "invalid_key";
  }

  if ([429, 500, 503].includes(status)) {
    return "temporary";
  }

  const message = error?.message?.toLowerCase() || "";

  if (
    message.includes("invalid api key") ||
    message.includes("authentication") ||
    message.includes("unauthorized")
  ) {
    return "invalid_key";
  }

  return "unknown";
}

export class AllKeysOfProviderFailedError extends Error {
  provider: string;

  constructor(provider: string) {
    super(`All keys failed for provider: ${provider}`);

    this.name = "AllKeysOfProviderFailedError";
    this.provider = provider;
  }
}

export class AllKeysFailedError extends Error {
  constructor() {
    super(`All keys failed across all providers`);

    this.name = "AllKeysFailedError";
  }
}

export function isModelError(error: any, provider: string) {
  const status = error?.response?.status;

  switch (provider) {
    case "gemini":
      return status === 404;

    case "openai":
    case "openrouter":
      return status === 400 || error?.code === "model_not_found";

    default:
      return false;
  }
}
