import OpenAI from "openai";

const DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4o-mini";
const DEFAULT_OPENROUTER_APP_NAME = "Research Discovery Assistant";

export interface OpenRouterConfig {
  apiKey: string;
  baseURL: string;
  defaultModel: string;
  siteUrl?: string;
  appName: string;
}

let cachedClient: OpenAI | null = null;
let cachedSignature: string | null = null;

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  if (!value || value.length === 0 || value.startsWith("your-")) {
    return undefined;
  }
  return value;
}

export function isOpenRouterConfigured(): boolean {
  return readEnv("OPENROUTER_API_KEY") !== undefined;
}

/**
 * Loads and validates OpenRouter configuration from environment variables.
 */
export function getOpenRouterConfig(): OpenRouterConfig {
  const apiKey = readEnv("OPENROUTER_API_KEY");
  if (!apiKey) {
    throw new Error(
      "OPENROUTER_API_KEY is missing. Set it in your .env file to use OpenRouter."
    );
  }

  const baseURL =
    readEnv("OPENROUTER_BASE_URL") ?? DEFAULT_OPENROUTER_BASE_URL;
  const defaultModel =
    readEnv("OPENROUTER_MODEL") ?? DEFAULT_OPENROUTER_MODEL;
  const siteUrl = readEnv("OPENROUTER_SITE_URL");
  const appName =
    readEnv("OPENROUTER_APP_NAME") ?? DEFAULT_OPENROUTER_APP_NAME;

  const config: OpenRouterConfig = {
    apiKey,
    baseURL,
    defaultModel,
    appName,
  };

  if (siteUrl) {
    config.siteUrl = siteUrl;
  }

  return config;
}

/**
 * Creates an OpenAI SDK client configured for OpenRouter.
 */
export function createOpenRouterClient(
  config: OpenRouterConfig = getOpenRouterConfig()
): OpenAI {
  const defaultHeaders: Record<string, string> = {
    "X-OpenRouter-Title": config.appName,
  };

  if (config.siteUrl) {
    defaultHeaders["HTTP-Referer"] = config.siteUrl;
  }

  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    defaultHeaders,
  });
}

/**
 * Returns a cached OpenRouter client, rebuilding if configuration changes.
 */
export function getOpenRouterClient(): OpenAI {
  const config = getOpenRouterConfig();
  const signature = `${config.apiKey}:${config.baseURL}:${config.siteUrl ?? ""}:${config.appName}`;

  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = createOpenRouterClient(config);
    cachedSignature = signature;
  }

  return cachedClient;
}
