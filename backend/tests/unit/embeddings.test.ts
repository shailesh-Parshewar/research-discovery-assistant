import { beforeEach, describe, expect, it, vi } from "vitest";

const openRouterMocks = vi.hoisted(() => ({
  isConfigured: vi.fn(),
  createEmbeddings: vi.fn(),
}));

vi.mock("../../src/config/openrouter", () => ({
  isOpenRouterConfigured: openRouterMocks.isConfigured,
  getOpenRouterClient: () => ({
    embeddings: {
      create: openRouterMocks.createEmbeddings,
    },
  }),
}));

import {
  EMBEDDING_DIMENSIONS,
  embedBatch,
  embedText,
  normalizeVectorDimensions,
  toPgVectorLiteral,
} from "../../src/services/embeddings";

describe("embeddings service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("normalizes vector dimensions and formats pgvector literals", () => {
    expect(normalizeVectorDimensions([1, 2], 4)).toEqual([1, 2, 0, 0]);
    expect(normalizeVectorDimensions([1, 2, 3, 4, 5], 3)).toEqual([1, 2, 3]);
    const vec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0.5);
    expect(toPgVectorLiteral(vec)).toMatch(/^\[0\.5,0\.5/);
  });

  it("returns nulls when OpenRouter is not configured", async () => {
    openRouterMocks.isConfigured.mockReturnValue(false);
    expect(await embedText("transformers")).toBeNull();
    expect(await embedBatch(["a", "b"])).toEqual([null, null]);
    expect(openRouterMocks.createEmbeddings).not.toHaveBeenCalled();
  });

  it("calls OpenRouter embeddings API and returns 1024-dim vectors", async () => {
    openRouterMocks.isConfigured.mockReturnValue(true);
    openRouterMocks.createEmbeddings.mockResolvedValue({
      data: [{ embedding: [0.1, 0.2, 0.3] }],
    });

    const result = await embedText("attention is all you need");
    expect(result).toHaveLength(EMBEDDING_DIMENSIONS);
    expect(result?.slice(0, 3)).toEqual([0.1, 0.2, 0.3]);
    expect(openRouterMocks.createEmbeddings).toHaveBeenCalledWith(
      expect.objectContaining({
        input: ["attention is all you need"],
        dimensions: EMBEDDING_DIMENSIONS,
      })
    );
  });
});
