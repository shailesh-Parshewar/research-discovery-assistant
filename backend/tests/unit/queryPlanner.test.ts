import { afterEach, describe, expect, it, vi } from "vitest";

const llmMocks = vi.hoisted(() => ({
  createCompletion: vi.fn(),
  isConfigured: vi.fn(),
}));

vi.mock("../../src/config/openrouter", () => ({
  isOpenRouterConfigured: llmMocks.isConfigured,
  getOpenRouterConfig: () => ({
    apiKey: "test-key",
    baseURL: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    appName: "Research Discovery Assistant",
  }),
  getOpenRouterClient: () => ({
    chat: {
      completions: {
        create: llmMocks.createCompletion,
      },
    },
  }),
}));

import { planResearchQueries } from "../../src/services/queryPlanner";

describe("planResearchQueries", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("falls back to raw query when OpenRouter is not configured", async () => {
    llmMocks.isConfigured.mockReturnValue(false);

    const plan = await planResearchQueries("quantum error correction", [
      "openalex",
      "arxiv",
    ]);

    expect(plan.usedLlm).toBe(false);
    expect(plan.selected).toHaveLength(2);
    expect(plan.selected[0]?.query).toBe("quantum error correction");
    expect(plan.skipped).toEqual([]);
  });

  it("routes relevant databases with reproducible queries and skips irrelevant ones", async () => {
    llmMocks.isConfigured.mockReturnValue(true);
    llmMocks.createCompletion.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              intentSummary: "Compiler loop optimization using ML",
              discipline: "Computer Science",
              extractedFilters: {
                fromYear: 2023,
                toYear: null,
                openAccessOnly: true,
              },
              decisions: [
                {
                  database: "arxiv",
                  relevant: true,
                  reason: "CS compiler and ML preprints",
                  query: 'all:"compiler optimization" AND cat:cs.PL',
                },
                {
                  database: "dblp",
                  relevant: true,
                  reason: "CS conferences and journals",
                  query: "compiler optimization machine learning",
                },
                {
                  database: "pubmed",
                  relevant: false,
                  reason: "Biomedical database; irrelevant to compilers",
                  query: null,
                },
              ],
            }),
          },
        },
      ],
    });

    const plan = await planResearchQueries(
      "open access papers since 2023 on ML for compiler loop optimization",
      ["arxiv", "dblp", "pubmed"]
    );

    expect(plan.usedLlm).toBe(true);
    expect(plan.discipline).toBe("Computer Science");
    expect(plan.extractedFilters).toEqual({
      fromYear: 2023,
      toYear: undefined,
      openAccessOnly: true,
    });
    expect(plan.selected).toEqual([
      {
        database: "arxiv",
        query: 'all:"compiler optimization" AND cat:cs.PL',
        reason: "CS compiler and ML preprints",
      },
      {
        database: "dblp",
        query: "compiler optimization machine learning",
        reason: "CS conferences and journals",
      },
    ]);
    expect(plan.skipped).toEqual([
      {
        database: "pubmed",
        reason: "Biomedical database; irrelevant to compilers",
      },
    ]);
  });
});
