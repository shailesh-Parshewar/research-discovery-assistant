import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  planResearchQueries: vi.fn(),
  searchAllDatabases: vi.fn(),
  searchHistoryCreate: vi.fn(),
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
        },
        WorkspaceMember: {
          where: () => ({
            select: () => ({ include: () => ({ all: vi.fn() }) }),
          }),
        },
        SearchHistory: {
          create: mocks.searchHistoryCreate,
        },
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
    expect(res.body).toEqual({ message: "ok", data: fakeResult });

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
      },
      resultCount: 1,
    });
  });
});
