import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pgMocks = vi.hoisted(() => ({
  query: vi.fn(),
}));

const embedMocks = vi.hoisted(() => ({
  embedBatch: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool: class MockPool {
    query = pgMocks.query;
  },
}));

vi.mock("../../src/services/embeddings", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/services/embeddings")>();
  return {
    ...actual,
    embedBatch: embedMocks.embedBatch,
  };
});

import {
  cosineSimilarity,
  getDatabaseQueriesForPaperIds,
  indexAndScorePapers,
  indexPapersInDb,
  savePaperDatabaseQueries,
  searchIndexedPapers,
} from "../../src/services/paperIndex";

describe("paperIndex", () => {
  const originalDbUrl = process.env["DATABASE_URL"];

  beforeEach(() => {
    vi.clearAllMocks();
    process.env["DATABASE_URL"] = "postgresql://user:pass@localhost:5432/test";
  });

  afterEach(() => {
    process.env["DATABASE_URL"] = originalDbUrl;
  });

  it("searchIndexedPapers queries pgvector + contentFts and maps relevanceScore", async () => {
    pgMocks.query.mockResolvedValue({
      rows: [
        {
          id: 1,
          doi: "10.1000/rag",
          title: "RAG Survey",
          abstract: "Survey of RAG",
          authors: ["Alice"],
          publicationYear: 2024,
          venue: "arXiv",
          pdfUrl: "https://arxiv.org/pdf/2312.10997",
          score: 0.88,
        },
        {
          id: 2,
          doi: null,
          title: "Irrelevant",
          abstract: null,
          authors: [],
          publicationYear: 2015,
          venue: null,
          pdfUrl: null,
          score: 0.12,
        },
      ],
    });

    const results = await searchIndexedPapers({
      query: "rag",
      embedding: [0.1, 0.2],
      searchMode: "semantic",
      limit: 10,
      openAccessOnly: true,
      fromYear: 2020,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.title).toBe("RAG Survey");
    expect(results[0]?.relevanceScore).toBe(88);
    expect(pgMocks.query).toHaveBeenCalledTimes(1);
  });

  it("indexPapersInDb computes embeddings and upserts into Paper", async () => {
    embedMocks.embedBatch.mockResolvedValue([[0.25, 0.75]]);
    pgMocks.query.mockResolvedValue({ rows: [{ id: 10 }], rowCount: 1 });

    const count = await indexPapersInDb([
      {
        source: "arxiv",
        externalId: "2312.10997",
        doi: "10.48550/arXiv.2312.10997",
        title: "RAG Survey",
        abstract: "Overview of RAG.",
        authors: ["Yunfan Gao"],
        publicationYear: 2024,
        venue: "arXiv",
        url: "https://arxiv.org/abs/2312.10997",
        pdfUrl: "https://arxiv.org/pdf/2312.10997",
        citationCount: 100,
        openAccess: true,
      },
    ]);

    expect(count).toBe(1);
    expect(embedMocks.embedBatch).toHaveBeenCalledTimes(1);
    expect(pgMocks.query).toHaveBeenCalledTimes(1);
  });

  it("indexAndScorePapers attaches semantic relevanceScore and indexes papers", async () => {
    embedMocks.embedBatch.mockResolvedValue([[1, 0], [0, 1]]);
    pgMocks.query
      .mockResolvedValueOnce({ rows: [{ id: 11 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [{ id: 12 }], rowCount: 1 });

    const scored = await indexAndScorePapers(
      [
        {
          source: "openalex",
          externalId: "W1",
          doi: "10.1000/ant-1",
          title: "Social structure in common ant species",
          abstract: "Study of ant colony social structure.",
          authors: ["Alice"],
          publicationYear: 2024,
          venue: "Ecology",
          url: "https://doi.org/10.1000/ant-1",
          pdfUrl: null,
          citationCount: 5,
          openAccess: false,
        },
        {
          source: "openalex",
          externalId: "W2",
          doi: "10.1000/other-2",
          title: "Unrelated astrophysics paper",
          abstract: "Galaxy formation.",
          authors: ["Bob"],
          publicationYear: 2024,
          venue: "ApJ",
          url: "https://doi.org/10.1000/other-2",
          pdfUrl: null,
          citationCount: 2,
          openAccess: false,
        },
      ],
      {
        query: "social structure in common ant species",
        embedding: [1, 0],
        searchMode: "semantic",
      }
    );

    expect(scored[0]?.id).toBe(11);
    expect(scored[1]?.id).toBe(12);
    expect(scored[0]?.relevanceScore).toBe(100);
    expect(scored[1]?.relevanceScore).toBe(0);
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
  });

  it("savePaperDatabaseQueries and getDatabaseQueriesForPaperIds persist and hydrate query provenance", async () => {
    pgMocks.query.mockResolvedValueOnce({ rowCount: 2 });
    const inserted = await savePaperDatabaseQueries({
      searchHistoryId: 42,
      papers: [
        {
          id: 11,
          source: "openalex",
          externalId: "W1",
          doi: "10.1000/a",
          title: "Paper A",
          abstract: null,
          authors: [],
          publicationYear: 2024,
          venue: null,
          url: null,
          pdfUrl: null,
          citationCount: null,
          openAccess: false,
          databaseQueries: [
            { database: "openalex", query: "graph neural networks" },
            { database: "arxiv", query: "all:gnn" },
          ],
        },
      ],
    });
    expect(inserted).toBe(2);

    pgMocks.query.mockResolvedValueOnce({
      rows: [
        {
          paperId: 11,
          database: "arxiv",
          queryText: "all:gnn",
          createdAt: new Date("2026-12-31T10:00:00.000Z"),
          originalQuery: "GNNs for drug discovery",
          workspaceId: 3,
          workspaceName: "BioAI Lab",
        },
      ],
    });
    const map = await getDatabaseQueriesForPaperIds([11], 3);
    expect(map.get(11)).toEqual([
      {
        database: "arxiv",
        query: "all:gnn",
        originalQuery: "GNNs for drug discovery",
        workspaceId: 3,
        workspaceName: "BioAI Lab",
        createdAt: "2026-12-31T10:00:00.000Z",
      },
    ]);
  });
});
