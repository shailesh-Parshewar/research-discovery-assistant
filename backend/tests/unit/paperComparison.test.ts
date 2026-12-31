import { beforeEach, describe, expect, it, vi } from "vitest";

const openRouterMocks = vi.hoisted(() => ({
  isConfigured: vi.fn(),
  createCompletion: vi.fn(),
}));

vi.mock("../../src/config/openrouter", () => ({
  isOpenRouterConfigured: openRouterMocks.isConfigured,
  getOpenRouterConfig: () => ({ defaultModel: "test-model" }),
  getOpenRouterClient: () => ({
    chat: {
      completions: {
        create: openRouterMocks.createCompletion,
      },
    },
  }),
}));

import { comparePapersFromExtracted } from "../../src/services/paperComparison";
import type { ExtractedPaper } from "../../src/services/paperExtractor";

const sampleA: ExtractedPaper = {
  url: "https://arxiv.org/pdf/1706.03762",
  contentType: "pdf",
  title: "Attention Is All You Need",
  text: "We propose the Transformer, relying entirely on self-attention.",
  truncated: false,
};

const sampleB: ExtractedPaper = {
  url: "https://arxiv.org/html/1810.04805",
  contentType: "html",
  title: "BERT",
  text: "We introduce BERT, Bidirectional Encoder Representations from Transformers.",
  truncated: false,
};

describe("paperComparison", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns structured fallback comparison when OpenRouter is not configured", async () => {
    openRouterMocks.isConfigured.mockReturnValue(false);

    const result = await comparePapersFromExtracted(sampleA, sampleB);
    expect(result.usedLlm).toBe(false);
    expect(result.paperA.title).toBe("Attention Is All You Need");
    expect(result.paperB.title).toBe("BERT");
    expect(result.sources.paperA.contentType).toBe("pdf");
    expect(result.sources.paperB.contentType).toBe("html");
    expect(openRouterMocks.createCompletion).not.toHaveBeenCalled();
  });

  it("uses OpenRouter LLM to synthesize structured comparison when configured", async () => {
    openRouterMocks.isConfigured.mockReturnValue(true);
    openRouterMocks.createCompletion.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              summary: "Both papers advance Transformer-based NLP.",
              paperA: {
                title: "Attention Is All You Need",
                keyContributions: ["Introduced Transformer architecture"],
                methodology: "Encoder-decoder self-attention",
                strengths: ["Parallelizable training"],
                limitations: ["Quadratic attention complexity"],
              },
              paperB: {
                title: "BERT",
                keyContributions: ["Masked language model pretraining"],
                methodology: "Bidirectional Transformer encoder",
                strengths: ["Strong transfer learning"],
                limitations: ["Pretraining compute cost"],
              },
              similarities: ["Both rely on self-attention."],
              differences: [
                {
                  aspect: "Objective",
                  paperA: "Sequence-to-sequence translation",
                  paperB: "Masked language modeling",
                },
              ],
              verdict: "BERT builds directly upon the Transformer architecture.",
            }),
          },
        },
      ],
    });

    const result = await comparePapersFromExtracted(
      sampleA,
      sampleB,
      "Architecture differences"
    );

    expect(result.usedLlm).toBe(true);
    expect(result.summary).toContain("Transformer");
    expect(result.differences).toHaveLength(1);
    expect(openRouterMocks.createCompletion).toHaveBeenCalledTimes(1);
  });
});
