import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import {
  getOpenRouterClient,
  getOpenRouterConfig,
  isOpenRouterConfigured,
} from "../config/openrouter";
import type { ExtractedPaper } from "./paperExtractor";

const paperSummarySchema = z.object({
  title: z.string(),
  keyContributions: z.array(z.string()).min(1),
  methodology: z.string(),
  strengths: z.array(z.string()),
  limitations: z.array(z.string()),
});

const comparisonDifferenceSchema = z.object({
  aspect: z.string(),
  paperA: z.string(),
  paperB: z.string(),
});

export const paperComparisonOutputSchema = z.object({
  summary: z.string(),
  paperA: paperSummarySchema,
  paperB: paperSummarySchema,
  similarities: z.array(z.string()),
  differences: z.array(comparisonDifferenceSchema),
  verdict: z.string(),
});

export type PaperComparisonOutput = z.infer<typeof paperComparisonOutputSchema>;

export interface PaperComparisonResult extends PaperComparisonOutput {
  usedLlm: boolean;
  sources: {
    paperA: { url: string; contentType: string; truncated: boolean };
    paperB: { url: string; contentType: string; truncated: boolean };
  };
}

function buildFallbackComparison(
  paperA: ExtractedPaper,
  paperB: ExtractedPaper
): PaperComparisonOutput {
  const titleA = paperA.title || paperA.url;
  const titleB = paperB.title || paperB.url;

  return {
    summary: `Extracted full text from "${titleA}" (${paperA.contentType.toUpperCase()}) and "${titleB}" (${paperB.contentType.toUpperCase()}). Configure OPENROUTER_API_KEY for AI-synthesized side-by-side analysis.`,
    paperA: {
      title: titleA,
      keyContributions: [
        `Extracted ${paperA.text.length.toLocaleString()} characters from ${paperA.contentType.toUpperCase()} source.`,
      ],
      methodology: "LLM synthesis unavailable (OpenRouter API key not configured).",
      strengths: ["Full document text extracted successfully."],
      limitations: ["Detailed AI comparison requires OPENROUTER_API_KEY."],
    },
    paperB: {
      title: titleB,
      keyContributions: [
        `Extracted ${paperB.text.length.toLocaleString()} characters from ${paperB.contentType.toUpperCase()} source.`,
      ],
      methodology: "LLM synthesis unavailable (OpenRouter API key not configured).",
      strengths: ["Full document text extracted successfully."],
      limitations: ["Detailed AI comparison requires OPENROUTER_API_KEY."],
    },
    similarities: ["Both papers were fetched and parsed in full."],
    differences: [
      {
        aspect: "Source Format",
        paperA: paperA.contentType.toUpperCase(),
        paperB: paperB.contentType.toUpperCase(),
      },
      {
        aspect: "Extracted Length",
        paperA: `${paperA.text.length.toLocaleString()} characters`,
        paperB: `${paperB.text.length.toLocaleString()} characters`,
      },
    ],
    verdict:
      "Text extraction succeeded for both papers; enable OpenRouter to generate a deep methodological comparison.",
  };
}

const SYSTEM_PROMPT = [
  "You are an expert academic research analyst.",
  "Compare the two provided research papers thoroughly using ONLY the extracted document text.",
  "Identify each paper's title, key contributions, methodology, strengths, and limitations.",
  "Highlight concrete similarities, structured side-by-side differences (by aspect), and a balanced concluding verdict.",
].join(" ");

export async function comparePapersFromExtracted(
  paperA: ExtractedPaper,
  paperB: ExtractedPaper,
  focus?: string
): Promise<PaperComparisonResult> {
  const sources = {
    paperA: {
      url: paperA.url,
      contentType: paperA.contentType,
      truncated: paperA.truncated,
    },
    paperB: {
      url: paperB.url,
      contentType: paperB.contentType,
      truncated: paperB.truncated,
    },
  };

  if (!isOpenRouterConfigured()) {
    return {
      usedLlm: false,
      ...buildFallbackComparison(paperA, paperB),
      sources,
    };
  }

  const client = getOpenRouterClient();
  const config = getOpenRouterConfig();

  const userPrompt = [
    focus ? `Comparison focus: ${focus}\n` : "",
    `=== PAPER A (${paperA.url}) ===`,
    paperA.title ? `Title: ${paperA.title}` : "",
    paperA.text,
    "",
    `=== PAPER B (${paperB.url}) ===`,
    paperB.title ? `Title: ${paperB.title}` : "",
    paperB.text,
  ]
    .filter(Boolean)
    .join("\n");

  const completion = await client.chat.completions.create({
    model: config.defaultModel,
    temperature: 0.2,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(
      paperComparisonOutputSchema,
      "paper_comparison"
    ),
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new Error("Model returned an empty comparison response");
  }

  const parsed = paperComparisonOutputSchema.parse(JSON.parse(raw));
  return {
    usedLlm: true,
    ...parsed,
    sources,
  };
}
