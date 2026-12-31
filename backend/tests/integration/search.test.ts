import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  planResearchQueries: vi.fn(),
  searchAllDatabases: vi.fn(),
  searchHistoryCreate: vi.fn(),
  searchHistoryAll: vi.fn(),
  workspaceFirst: vi.fn(),
  workspaceMemberFirst: vi.fn(),
  embedText: vi.fn(),
  searchIndexedPapers: vi.fn(),
  indexAndScorePapers: vi.fn(),
  savePaperDatabaseQueries: vi.fn(),
  getDatabaseQueriesForPaperIds: vi.fn(),
  getDatabaseQueriesForSearchHistoryIds: vi.fn(),
}));

vi.mock("../../src/prisma/db", () => ({
  db: {
    orm: {
      public: {
        User: {
          whereUnique: () => ({ first: vi.fn() }),
          create: vi.fn(),
        },
        Workspace: {
          where: () => ({ first: vi.fn() }),
          whereUnique: () => ({ first: mocks.workspaceFirst }),
        },
        WorkspaceMember: {
          where: () => ({
            first: mocks.workspaceMemberFirst,
            select: () => ({ include: () => ({ all: vi.fn() }) }),
          }),
        },
        SearchHistory: {
          create: mocks.searchHistoryCreate,
          where: () => ({
            orderBy: () => ({
              limit: () => ({ all: mocks.searchHistoryAll }),
            }),
          }),
        },
        PaperDatabaseQuery: {},
      },
    },
    transaction: vi.fn(),
  },
}));

vi.mock("../../src/services/queryPlanner", () => ({
  planResearchQueries: mocks.planResearchQueries,
}));

vi.mock("../../src/services/searchAggregator", () => ({
  searchAllDatabases: mocks.searchAllDatabases,
}));

vi.mock("../../src/services/embeddings", () => ({
  embedText: mocks.embedText,
}));

vi.mock("../../src/services/paperIndex", () => ({
  searchIndexedPapers: mocks.searchIndexedPapers,
  indexAndScorePapers: mocks.indexAndScorePapers,
  savePaperDatabaseQueries: mocks.savePaperDatabaseQueries,
  getDatabaseQueriesForPaperIds: mocks.getDatabaseQueriesForPaperIds,
  getDatabaseQueriesForSearchHistoryIds:
    mocks.getDatabaseQueriesForSearchHistoryIds,
}));

import app from "../../src/app";

function signTestCookie(): string {
  const token = jwt.sign(
    { userId: 5, email: "alice@example.com", username: "alice" },
    process.env["JWT_SECRET"]!
  );
  return `token=${token}`;
}

describe("POST /search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.embedText.mockResolvedValue(null);
    mocks.searchIndexedPapers.mockResolvedValue([]);
    mocks.indexAndScorePapers.mockImplementation(async (papers) => papers);
    mocks.savePaperDatabaseQueries.mockResolvedValue(0);
    mocks.getDatabaseQueriesForPaperIds.mockResolvedValue(new Map());
    mocks.getDatabaseQueriesForSearchHistoryIds.mockResolvedValue(new Map());
    mocks.workspaceFirst.mockResolvedValue(null);
    mocks.workspaceMemberFirst.mockResolvedValue(null);
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await request(app)
      .post("/search")
      .send({ query: "graph neural networks" });

    expect(res.status).toBe(401);
  });

  it("returns 400 when request body fails schema validation", async () => {
    const res = await request(app)
      .post("/search")
      .set("Cookie", [signTestCookie()])
      .send({ query: "   ", fromYear: 2025, toYear: 2020 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Malformed request body" });
  });

  it("plans queries, aggregates papers, and persists SearchHistory", async () => {
    const fakePlan = {
      usedLlm: true,
      intentSummary: "Protein-ligand binding with GNNs",
      discipline: "Bioinformatics",
      extractedFilters: { fromYear: 2022, openAccessOnly: true },
      selected: [
        {
          database: "openalex",
          query: "graph neural networks protein ligand binding",
          reason: "Broad coverage",
        },
      ],
      skipped: [{ database: "eric", reason: "Education only" }],
    };

    const fakeResult = {
      query: "recent open access papers on GNNs for protein ligand binding",
      queryPlan: {
        usedLlm: true,
        intentSummary: fakePlan.intentSummary,
        discipline: fakePlan.discipline,
      },
      totalUnique: 1,
      papers: [
        {
          source: "openalex",
          externalId: "https://openalex.org/W1",
          doi: "10.1093/bioinformatics/btad340",
          title: "GraphscoreDTA",
          abstract: "GNN model",
          authors: ["Kaili Wang"],
          publicationYear: 2023,
          venue: "Bioinformatics",
          url: "https://doi.org/10.1093/bioinformatics/btad340",
          pdfUrl: "https://example.com/paper.pdf",
          citationCount: 106,
          openAccess: true,
        },
      ],
      sources: [
        {
          database: "openalex",
          status: "ok",
          count: 1,
          reproducibleQuery: "graph neural networks protein ligand binding",
        },
        {
          database: "eric",
          status: "skipped",
          count: 0,
          reason: "Education only",
        },
      ],
    };

    mocks.planResearchQueries.mockResolvedValue(fakePlan);
    mocks.searchAllDatabases.mockResolvedValue(fakeResult);
    mocks.searchHistoryCreate.mockResolvedValue({ id: 1 });

    const res = await request(app)
      .post("/search")
      .set("Cookie", [signTestCookie()])
      .send({
        query: "recent open access papers on GNNs for protein ligand binding",
        limit: 5,
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "ok",
      data: { ...fakeResult, cachedCount: 0 },
    });
    expect(mocks.indexAndScorePapers).toHaveBeenCalledWith(fakeResult.papers, {
      query: "recent open access papers on GNNs for protein ligand binding",
      embedding: null,
      searchMode: "semantic",
    });

    expect(mocks.searchAllDatabases).toHaveBeenCalledWith(
      {
        query: "recent open access papers on GNNs for protein ligand binding",
        limit: 5,
        openAccessOnly: true,
        fromYear: 2022,
        toYear: undefined,
      },
      undefined,
      fakePlan
    );

    expect(mocks.searchHistoryCreate).toHaveBeenCalledWith({
      userId: 5,
      queryText: "recent open access papers on GNNs for protein ligand binding",
      filtersJson: {
        limit: 5,
        openAccessOnly: true,
        fromYear: 2022,
        databaseQueries: [
          {
            database: "openalex",
            query: "graph neural networks protein ligand binding",
          },
        ],
      },
      resultCount: 1,
    });
    expect(mocks.savePaperDatabaseQueries).toHaveBeenCalledWith({
      searchHistoryId: 1,
      papers: fakeResult.papers,
    });
  });

  it("returns cached local papers and skips external APIs when local hits meet limit", async () => {
    const cachedPapers = [
      {
        source: "openalex" as const,
        externalId: "https://openalex.org/W1",
        doi: "10.1000/cached-1",
        title: "Cached Paper One",
        abstract: "First cached abstract",
        authors: ["Alice"],
        publicationYear: 2024,
        venue: "NeurIPS",
        url: "https://doi.org/10.1000/cached-1",
        pdfUrl: null,
        citationCount: 12,
        openAccess: true,
        relevanceScore: 0.92,
      },
      {
        source: "arxiv" as const,
        externalId: "2401.00002",
        doi: null,
        title: "Cached Paper Two",
        abstract: "Second cached abstract",
        authors: ["Bob"],
        publicationYear: 2024,
        venue: "arXiv",
        url: "https://arxiv.org/abs/2401.00002",
        pdfUrl: "https://arxiv.org/pdf/2401.00002.pdf",
        citationCount: 5,
        openAccess: true,
        relevanceScore: 0.85,
      },
    ];

    mocks.embedText.mockResolvedValue([0.1, 0.2]);
    mocks.searchIndexedPapers.mockResolvedValue(cachedPapers);
    mocks.searchHistoryCreate.mockResolvedValue({ id: 2 });

    const res = await request(app)
      .post("/search")
      .set("Cookie", [signTestCookie()])
      .send({ query: "graph neural networks", limit: 2 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "ok",
      data: {
        query: "graph neural networks",
        totalUnique: 2,
        cachedCount: 2,
        papers: cachedPapers,
        sources: [],
      },
    });
    expect(mocks.planResearchQueries).not.toHaveBeenCalled();
    expect(mocks.searchAllDatabases).not.toHaveBeenCalled();
    expect(mocks.indexAndScorePapers).not.toHaveBeenCalled();
    expect(mocks.searchHistoryCreate).toHaveBeenCalledWith({
      userId: 5,
      queryText: "graph neural networks",
      filtersJson: { limit: 2 },
      resultCount: 2,
    });
  });

  it("skips LLM query planning in keyword mode and indexes fetched papers", async () => {
    const keywordPaper = {
      source: "openalex" as const,
      externalId: "https://openalex.org/W2",
      doi: "10.1000/keyword-1",
      title: "GraphscoreDTA Keyword Hit",
      abstract: "Keyword match abstract",
      authors: ["Carol"],
      publicationYear: 2023,
      venue: "Bioinformatics",
      url: "https://doi.org/10.1000/keyword-1",
      pdfUrl: null,
      citationCount: 20,
      openAccess: false,
    };

    const fakeKeywordResult = {
      query: "GraphscoreDTA",
      totalUnique: 1,
      papers: [keywordPaper],
      sources: [{ database: "openalex" as const, status: "ok" as const, count: 1 }],
    };

    mocks.searchIndexedPapers.mockResolvedValue([]);
    mocks.searchAllDatabases.mockResolvedValue(fakeKeywordResult);
    mocks.searchHistoryCreate.mockResolvedValue({ id: 3 });

    const res = await request(app)
      .post("/search")
      .set("Cookie", [signTestCookie()])
      .send({ query: "GraphscoreDTA", limit: 5, searchMode: "keyword" });

    expect(res.status).toBe(200);
    expect(mocks.embedText).not.toHaveBeenCalled();
    expect(mocks.planResearchQueries).not.toHaveBeenCalled();
    expect(mocks.searchAllDatabases).toHaveBeenCalledWith(
      {
        query: "GraphscoreDTA",
        limit: 5,
        openAccessOnly: undefined,
        fromYear: undefined,
        toYear: undefined,
      },
      undefined,
      undefined
    );
    expect(mocks.indexAndScorePapers).toHaveBeenCalledWith([keywordPaper], {
      query: "GraphscoreDTA",
      embedding: null,
      searchMode: "keyword",
    });
    expect(mocks.searchHistoryCreate).toHaveBeenCalledWith({
      userId: 5,
      queryText: "GraphscoreDTA",
      filtersJson: { limit: 5, searchMode: "keyword" },
      resultCount: 1,
    });
  });

  it("GET /search/history returns recent queries with databaseQueries and workspaceName", async () => {
    mocks.searchHistoryAll.mockResolvedValueOnce([
      {
        id: 1,
        userId: 5,
        workspaceId: 7,
        queryText: "retrieval augmented generation",
        filtersJson: {
          searchMode: "semantic",
          databaseQueries: [
            { database: "arxiv", query: "all:RAG AND all:LLM" },
          ],
        },
        resultCount: 8,
        createdAt: new Date("2026-12-25T10:00:00.000Z"),
      },
    ]);
    mocks.getDatabaseQueriesForSearchHistoryIds.mockResolvedValueOnce(
      new Map([
        [
          1,
          [
            {
              database: "openalex",
              query: "retrieval augmented generation LLM",
            },
          ],
        ],
      ])
    );
    mocks.workspaceFirst.mockResolvedValueOnce({ id: 7, name: "RAG Lab" });

    const res = await request(app)
      .get("/search/history?limit=10")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]?.queryText).toBe("retrieval augmented generation");
    expect(res.body.data[0]?.workspaceName).toBe("RAG Lab");
    expect(res.body.data[0]?.databaseQueries).toEqual([
      {
        database: "openalex",
        query: "retrieval augmented generation LLM",
      },
      { database: "arxiv", query: "all:RAG AND all:LLM" },
    ]);
  });

  it("rejects search scoped to a workspace the user is not a member of", async () => {
    mocks.workspaceMemberFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .post("/search")
      .set("Cookie", [signTestCookie()])
      .send({ query: "graph neural networks", workspaceId: 99 });

    expect(res.status).toBe(403);
    expect(mocks.searchAllDatabases).not.toHaveBeenCalled();
  });
});
