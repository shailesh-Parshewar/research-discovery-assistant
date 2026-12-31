import { describe, expect, it, vi } from "vitest";
import type { ResearchQueryPlan } from "../../src/services/queryPlanner";
import type { NormalizedPaper } from "../../src/services/types";

const mocks = vi.hoisted(() => ({
  searchOpenAlex: vi.fn(),
  searchArxiv: vi.fn(),
  searchCrossref: vi.fn(),
}));

vi.mock("../../src/services/databases/openalex", () => ({
  searchOpenAlex: mocks.searchOpenAlex,
}));
vi.mock("../../src/services/databases/arxiv", () => ({
  searchArxiv: mocks.searchArxiv,
}));
vi.mock("../../src/services/databases/crossref", () => ({
  searchCrossref: mocks.searchCrossref,
}));

import { searchAllDatabases } from "../../src/services/searchAggregator";

function makePaper(overrides: Partial<NormalizedPaper>): NormalizedPaper {
  return {
    source: "openalex",
    externalId: "id-1",
    doi: null,
    title: "Default Title",
    abstract: null,
    authors: [],
    publicationYear: 2024,
    venue: null,
    url: null,
    pdfUrl: null,
    citationCount: null,
    openAccess: true,
    ...overrides,
  };
}

describe("searchAllDatabases", () => {
  it("deduplicates by DOI, merges missing fields, and isolates source errors", async () => {
    mocks.searchOpenAlex.mockResolvedValue({
      database: "openalex",
      status: "ok",
      papers: [
        makePaper({
          source: "openalex",
          doi: "10.1000/xyz",
          title: "Graph Networks",
          abstract: null,
          citationCount: 42,
        }),
      ],
    });

    mocks.searchArxiv.mockResolvedValue({
      database: "arxiv",
      status: "ok",
      papers: [
        makePaper({
          source: "arxiv",
          doi: "10.1000/xyz",
          title: "Graph Networks",
          abstract: "Recovered abstract from arXiv",
          pdfUrl: "https://arxiv.org/pdf/1234",
          citationCount: null,
        }),
        makePaper({
          source: "arxiv",
          doi: null,
          title: "Closed Paper",
          openAccess: false,
        }),
      ],
    });

    mocks.searchCrossref.mockResolvedValue({
      database: "crossref",
      status: "error",
      papers: [],
      reason: "HTTP 503 Service Unavailable",
    });

    const plan: ResearchQueryPlan = {
      usedLlm: true,
      intentSummary: "Graph networks",
      discipline: "Computer Science",
      extractedFilters: {},
      selected: [
        { database: "openalex", query: "graph networks", reason: "Broad" },
        { database: "arxiv", query: "all:graph AND all:networks", reason: "CS" },
        { database: "crossref", query: "graph networks", reason: "DOIs" },
      ],
      skipped: [{ database: "pubmed", reason: "Non-biomedical query" }],
    };

    const res = await searchAllDatabases(
      { query: "graph networks", limit: 5, openAccessOnly: true },
      undefined,
      plan
    );

    expect(res.totalUnique).toBe(1);
    expect(res.papers[0]).toMatchObject({
      doi: "10.1000/xyz",
      abstract: "Recovered abstract from arXiv",
      pdfUrl: "https://arxiv.org/pdf/1234",
      citationCount: 42,
      databaseQueries: [
        {
          database: "openalex",
          query: "graph networks",
          originalQuery: "graph networks",
        },
        {
          database: "arxiv",
          query: "all:graph AND all:networks",
          originalQuery: "graph networks",
        },
      ],
    });

    expect(res.sources).toEqual([
      {
        database: "openalex",
        status: "ok",
        count: 1,
        reproducibleQuery: "graph networks",
      },
      {
        database: "arxiv",
        status: "ok",
        count: 2,
        reproducibleQuery: "all:graph AND all:networks",
      },
      {
        database: "crossref",
        status: "error",
        count: 0,
        reproducibleQuery: "graph networks",
        reason: "HTTP 503 Service Unavailable",
      },
      {
        database: "pubmed",
        status: "skipped",
        count: 0,
        reason: "Non-biomedical query",
      },
    ]);
  });
});
