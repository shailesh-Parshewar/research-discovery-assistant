import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import {
  getOpenRouterClient,
  getOpenRouterConfig,
  isOpenRouterConfigured,
} from "../config/openrouter";
import { extractPaperFromUrl } from "./paperExtractor";

export const paperRelevanceOutputSchema = z.object({
  summary: z.string(),
  keyPoints: z.array(z.string()).min(1).max(5),
});

export type PaperRelevanceOutput = z.infer<typeof paperRelevanceOutputSchema>;

export interface PaperRelevanceExplanation extends PaperRelevanceOutput {
  probedSource: string;
  usedLlm: boolean;
}

const MAX_EXPLANATION_CONTEXT_CHARS = 12_000;

function buildFallbackRelevance(params: {
  query: string;
  title: string;
  abstract?: string | null | undefined;
  probedText?: string | null | undefined;
  probedSource: string;
}): PaperRelevanceExplanation {
  const sourceDesc =
    params.probedSource === "metadata"
      ? "title and abstract"
      : `${params.probedSource.toUpperCase()} full text`;
  const snippet = (params.probedText || params.abstract || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);

  return {
    summary: `"${params.title}" was matched against your query "${params.query}" based on its ${sourceDesc}.`,
    keyPoints: snippet
      ? [
          `Query focus: "${params.query}"`,
          `Matched excerpt: ${snippet}${snippet.length >= 280 ? "..." : ""}`,
        ]
      : [
          `Query focus: "${params.query}"`,
          "Configure OPENROUTER_API_KEY for AI-synthesized relevance reasoning.",
        ],
    probedSource: params.probedSource,
    usedLlm: false,
  };
}

/**
 * Probes deeper into a paper's full text (when accessible) and generates
 * a concise explanation of why the paper is relevant to the user's query.
 */
export async function explainPaperRelevance(params: {
  query: string;
  title: string;
  abstract?: string | null | undefined;
  venue?: string | null | undefined;
  url?: string | null | undefined;
  pdfUrl?: string | null | undefined;
}): Promise<PaperRelevanceExplanation> {
  let probedSource = "metadata";
  let probedText = "";

  const targetUrl = params.url ?? params.pdfUrl;
  if (targetUrl) {
    try {
      const extracted = await extractPaperFromUrl(targetUrl);
      if (extracted.text.trim()) {
        probedSource = extracted.contentType;
        probedText = extracted.text.slice(0, MAX_EXPLANATION_CONTEXT_CHARS);
      }
    } catch {
      // Fall back to metadata when full-text extraction is blocked or times out
    }
  }

  if (!isOpenRouterConfigured()) {
    return buildFallbackRelevance({
      query: params.query,
      title: params.title,
      abstract: params.abstract,
      probedText,
      probedSource,
    });
  }

  try {
    const client = getOpenRouterClient();
    const { defaultModel } = getOpenRouterConfig();

    const paperContext = [
      `Title: ${params.title}`,
      params.venue ? `Venue: ${params.venue}` : "",
      params.abstract ? `Abstract: ${params.abstract}` : "",
      probedText ? `Extracted Paper Excerpt (${probedSource}):\n${probedText}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const response = await client.chat.completions.create({
      model: defaultModel,
      temperature: 0.2,
      response_format: zodResponseFormat(
        paperRelevanceOutputSchema,
        "paper_relevance"
      ),
      messages: [
        {
          role: "system",
          content:
            "You are a research assistant explaining why an academic paper is relevant to a user's search query. Return a concise 2-3 sentence summary and 3-4 specific bullet points grounded in the paper's text/abstract.",
        },
        {
          role: "user",
          content: `Search query: "${params.query}"\n\n${paperContext}`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("Empty relevance response from LLM");
    }

    const parsed = paperRelevanceOutputSchema.parse(JSON.parse(content));
    return {
      ...parsed,
      probedSource,
      usedLlm: true,
    };
  } catch (error) {
    console.log("LLM relevance explanation fallback:", error);
    return buildFallbackRelevance({
      query: params.query,
      title: params.title,
      abstract: params.abstract,
      probedText,
      probedSource,
    });
  }
}
