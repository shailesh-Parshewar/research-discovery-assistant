import type {
  DatabaseSearchResult,
  NormalizedPaper,
  ResearchDatabaseId,
} from "./types";

const DEFAULT_TIMEOUT_MS = 10_000;

export function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  if (!value || value.length === 0) {
    return undefined;
  }
  // Treat unmodified .env.example placeholder strings as unconfigured
  if (value.startsWith("your-") || value === "you@example.com") {
    return undefined;
  }
  return value;
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as T;
}

export async function fetchText(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<string> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  return await response.text();
}

export function okResult(
  database: ResearchDatabaseId,
  papers: NormalizedPaper[]
): DatabaseSearchResult {
  return { database, status: "ok", papers };
}

export function skippedResult(
  database: ResearchDatabaseId,
  reason: string
): DatabaseSearchResult {
  return { database, status: "skipped", papers: [], reason };
}

export function errorResult(
  database: ResearchDatabaseId,
  error: unknown
): DatabaseSearchResult {
  const reason = error instanceof Error ? error.message : "Unknown error";
  return { database, status: "error", papers: [], reason };
}

export function normalizeDoi(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .trim();
  return cleaned.length > 0 ? cleaned.toLowerCase() : null;
}

export function parseYear(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value > 1000 && value < 3000 ? value : null;
  }
  if (typeof value === "string") {
    const match = /\b(1\d{3}|20\d{2})\b/.exec(value);
    if (match?.[1]) {
      return Number.parseInt(match[1], 10);
    }
  }
  return null;
}

export function reconstructAbstract(
  invertedIndex: Record<string, number[]> | null | undefined
): string | null {
  if (!invertedIndex) return null;
  const pairs: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      pairs.push([pos, word]);
    }
  }
  if (pairs.length === 0) return null;
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map(([, word]) => word).join(" ");
}

export function decodeXmlEntities(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");
}

export function extractXmlTag(block: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = regex.exec(block);
  if (!match?.[1]) return null;
  const cleaned = decodeXmlEntities(match[1]).replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function extractXmlTags(block: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "gi");
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(block)) !== null) {
    if (match[1]) {
      const cleaned = decodeXmlEntities(match[1]).replace(/\s+/g, " ").trim();
      if (cleaned) results.push(cleaned);
    }
  }
  return results;
}
