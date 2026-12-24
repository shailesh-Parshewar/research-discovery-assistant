import * as cheerio from "cheerio";
import { extractText } from "unpdf";

const EXTRACT_TIMEOUT_MS = 45_000;
const MAX_PAPER_CHARS = 40_000;

export type ExtractedPaperContentType = "pdf" | "html" | "text";

export interface ExtractedPaper {
  url: string;
  contentType: ExtractedPaperContentType;
  title?: string;
  text: string;
  truncated: boolean;
}

function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function truncatePaperText(raw: string): { text: string; truncated: boolean } {
  const normalized = normalizeWhitespace(raw);
  if (normalized.length <= MAX_PAPER_CHARS) {
    return { text: normalized, truncated: false };
  }
  return {
    text: normalized.slice(0, MAX_PAPER_CHARS),
    truncated: true,
  };
}

export function extractTextFromHtml(html: string): {
  title?: string;
  text: string;
} {
  const $ = cheerio.load(html);
  const rawTitle =
    $("meta[name='citation_title']").attr("content") ||
    $("meta[property='og:title']").attr("content") ||
    $("title").first().text();
  const title = rawTitle ? normalizeWhitespace(rawTitle) : undefined;

  $("script, style, noscript, svg, nav, footer, header, aside").remove();

  const mainContainer = $("main, article, [role='main']").first();
  const rawText = (mainContainer.length > 0 ? mainContainer : $("body")).text();
  const text = normalizeWhitespace(rawText);

  return title ? { title, text } : { text };
}

export async function extractTextFromPdfBuffer(
  buffer: ArrayBuffer
): Promise<string> {
  const result = await extractText(new Uint8Array(buffer), {
    mergePages: true,
  });
  const text = Array.isArray(result.text)
    ? result.text.join("\n\n")
    : result.text;
  return normalizeWhitespace(text);
}

function isPdfResponse(
  url: string,
  contentTypeHeader: string,
  buffer: ArrayBuffer
): boolean {
  if (contentTypeHeader.toLowerCase().includes("application/pdf")) {
    return true;
  }
  if ((url.toLowerCase().split("?")[0] ?? "").endsWith(".pdf")) {
    return true;
  }
  const headerBytes = new Uint8Array(buffer.slice(0, 5));
  return (
    headerBytes[0] === 0x25 && // %
    headerBytes[1] === 0x50 && // P
    headerBytes[2] === 0x44 && // D
    headerBytes[3] === 0x46 && // F
    headerBytes[4] === 0x2d // -
  );
}

export async function extractPaperFromUrl(
  url: string
): Promise<ExtractedPaper> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid paper URL: ${url}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
  }

  const response = await fetch(parsed.toString(), {
    headers: {
      "User-Agent":
        "ScholarStreamBot/1.0 (+https://github.com/shailesh-Parshewar/research-discovery-assistant)",
      Accept: "application/pdf, text/html, text/plain;q=0.9, */*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(EXTRACT_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch paper (${response.status} ${response.statusText})`
    );
  }

  const contentTypeHeader = response.headers.get("content-type") ?? "";
  const buffer = await response.arrayBuffer();

  if (isPdfResponse(parsed.toString(), contentTypeHeader, buffer)) {
    const rawText = await extractTextFromPdfBuffer(buffer);
    if (!rawText) {
      throw new Error("PDF contained no extractable text");
    }
    const { text, truncated } = truncatePaperText(rawText);
    return { url: parsed.toString(), contentType: "pdf", text, truncated };
  }

  const decoded = new TextDecoder("utf-8").decode(buffer);
  const looksLikeHtml =
    contentTypeHeader.toLowerCase().includes("text/html") ||
    contentTypeHeader.toLowerCase().includes("application/xhtml") ||
    /<html[\s>]/i.test(decoded);

  if (looksLikeHtml) {
    const { title, text: rawText } = extractTextFromHtml(decoded);
    if (!rawText) {
      throw new Error("HTML page contained no extractable text");
    }
    const { text, truncated } = truncatePaperText(rawText);
    return {
      url: parsed.toString(),
      contentType: "html",
      ...(title ? { title } : {}),
      text,
      truncated,
    };
  }

  const { text, truncated } = truncatePaperText(decoded);
  if (!text) {
    throw new Error("Response contained no extractable text");
  }
  return { url: parsed.toString(), contentType: "text", text, truncated };
}
