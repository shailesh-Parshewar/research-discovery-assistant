import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { searchPapersApi } from "@/utils/search.actions";
import { usePaperSearch } from "@/utils/use-paper-search";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("searchPapersApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts search params and returns AggregatedSearchResponse", async () => {
    const payload = {
      query: "rag",
      totalUnique: 1,
      papers: [
        {
          source: "arxiv" as const,
          externalId: "2005.11401",
          doi: null,
          title: "RAG Paper",
          abstract: "Retrieval augmented generation.",
          authors: ["Patrick Lewis"],
          publicationYear: 2020,
          venue: "NeurIPS",
          url: "https://arxiv.org/abs/2005.11401",
          pdfUrl: "https://arxiv.org/pdf/2005.11401",
          citationCount: 12000,
          openAccess: true,
        },
      ],
      sources: [{ database: "arxiv" as const, status: "ok" as const, count: 1 }],
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "ok", data: payload }), {
        status: 200,
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await searchPapersApi({
      query: "rag",
      openAccessOnly: true,
      searchMode: "keyword",
    });
    expect(res.totalUnique).toBe(1);
    expect(res.papers[0]?.title).toBe("RAG Paper");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/search",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          query: "rag",
          openAccessOnly: true,
          searchMode: "keyword",
        }),
      })
    );
  });

  it("preserves cachedCount and relevanceScore from local index responses", async () => {
    const payload = {
      query: "gnn",
      totalUnique: 1,
      cachedCount: 1,
      papers: [
        {
          source: "openalex" as const,
          externalId: "W9",
          doi: "10.1000/gnn",
          title: "Graph Neural Networks",
          abstract: null,
          authors: ["Alice"],
          publicationYear: 2024,
          venue: "ICML",
          url: "https://doi.org/10.1000/gnn",
          pdfUrl: null,
          citationCount: 15,
          openAccess: true,
          relevanceScore: 0.91,
        },
      ],
      sources: [],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "ok", data: payload }), {
          status: 200,
        })
      )
    );

    const res = await searchPapersApi({ query: "gnn", searchMode: "semantic" });
    expect(res.cachedCount).toBe(1);
    expect(res.papers[0]?.relevanceScore).toBe(0.91);
  });

  it("throws server error message on non-OK response", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ error: "Query is required" }), {
            status: 400,
          })
        )
    );

    await expect(searchPapersApi({ query: "" })).rejects.toThrow(
      "Query is required"
    );
  });
});

describe("usePaperSearch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts idle, fetches when submitSearch is called, and resets on clearSearch", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "ok",
          data: {
            query: "transformers",
            totalUnique: 1,
            papers: [
              {
                source: "openalex",
                externalId: "W1",
                doi: null,
                title: "Attention Is All You Need",
                abstract: null,
                authors: ["Vaswani"],
                publicationYear: 2017,
                venue: "NeurIPS",
                url: "https://arxiv.org/abs/1706.03762",
                pdfUrl: null,
                citationCount: 90000,
                openAccess: true,
              },
            ],
            sources: [{ database: "openalex", status: "ok", count: 1 }],
          },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => usePaperSearch(), {
      wrapper: createWrapper(),
    });

    expect(result.current.activeParams).toBeNull();
    expect(result.current.data).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => {
      result.current.submitSearch({ query: "   transformers   " });
    });

    await waitFor(() => {
      expect(result.current.data?.totalUnique).toBe(1);
    });

    expect(result.current.activeParams).toEqual({ query: "transformers" });
    expect(result.current.data?.papers[0]?.title).toBe(
      "Attention Is All You Need"
    );

    act(() => {
      result.current.clearSearch();
    });

    await waitFor(() => {
      expect(result.current.activeParams).toBeNull();
    });
  });
});
