import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildComparisonUrl } from "@/app/(home)/search/comparison-dock";
import type { NormalizedPaper } from "@/utils/search.actions";
import { usePaperComparison } from "@/utils/use-paper-comparison";

function createWrapper(sharedClient?: QueryClient) {
  const client =
    sharedClient ??
    new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const samplePaperA: NormalizedPaper = {
  source: "arxiv",
  externalId: "2401.00001",
  doi: null,
  title: "Paper A",
  abstract: null,
  authors: ["Alice"],
  publicationYear: 2024,
  venue: "arXiv",
  url: "https://arxiv.org/abs/2401.00001",
  pdfUrl: "https://arxiv.org/pdf/2401.00001",
  citationCount: 10,
  openAccess: true,
};

const samplePaperB: NormalizedPaper = {
  source: "arxiv",
  externalId: "2402.00001",
  doi: null,
  title: "Paper B",
  abstract: null,
  authors: ["Bob"],
  publicationYear: 2024,
  venue: "arXiv",
  url: null,
  pdfUrl: "https://arxiv.org/pdf/2402.00001",
  citationCount: 5,
  openAccess: true,
};

describe("buildComparisonUrl", () => {
  it("encodes only paperA and paperB links in query parameters", () => {
    const url = buildComparisonUrl(samplePaperA, samplePaperB);
    expect(url).toBe(
      "/paper-comparison?paperA=https%3A%2F%2Farxiv.org%2Fabs%2F2401.00001&paperB=https%3A%2F%2Farxiv.org%2Fpdf%2F2402.00001"
    );
  });
});

describe("usePaperComparison", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not fetch when URLs are missing and caches results for the session", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "ok",
          data: {
            usedLlm: true,
            summary: "Both papers are recent.",
            paperA: {
              title: "Paper A",
              keyContributions: ["C1"],
              methodology: "M1",
              strengths: ["S1"],
              limitations: ["L1"],
            },
            paperB: {
              title: "Paper B",
              keyContributions: ["C2"],
              methodology: "M2",
              strengths: ["S2"],
              limitations: ["L2"],
            },
            similarities: ["Recent"],
            differences: [{ aspect: "Topic", paperA: "A", paperB: "B" }],
            verdict: "Distinct.",
            sources: {
              paperA: {
                url: "https://arxiv.org/abs/2401.00001",
                contentType: "html",
                truncated: false,
              },
              paperB: {
                url: "https://arxiv.org/pdf/2402.00001",
                contentType: "html",
                truncated: false,
              },
            },
          },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const sharedClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { result: idleResult } = renderHook(() => usePaperComparison(null), {
      wrapper: createWrapper(sharedClient),
    });
    expect(idleResult.current.data).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();

    const params = {
      paperAUrl: "https://arxiv.org/abs/2401.00001",
      paperBUrl: "https://arxiv.org/pdf/2402.00001",
    };

    const first = renderHook(() => usePaperComparison(params), {
      wrapper: createWrapper(sharedClient),
    });

    await waitFor(() => {
      expect(first.result.current.data?.summary).toBe("Both papers are recent.");
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Re-mounting with the same URLs reads from session cache without re-fetching
    const second = renderHook(() => usePaperComparison(params), {
      wrapper: createWrapper(sharedClient),
    });
    expect(second.result.current.data?.summary).toBe("Both papers are recent.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
