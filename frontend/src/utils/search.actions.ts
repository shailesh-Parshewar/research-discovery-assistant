export type ResearchDatabaseId =
  | "openalex"
  | "semantic_scholar"
  | "crossref"
  | "arxiv"
  | "pubmed"
  | "europe_pmc"
  | "core"
  | "dblp"
  | "doaj"
  | "openaire"
  | "huggingface"
  | "eric"
  | "hal"
  | "zenodo"
  | "plos"
  | "nasa_ads"
  | "springer_nature"
  | "ieee_xplore"
  | "elsevier"
  | "datacite";

export type NormalizedPaper = {
  source: ResearchDatabaseId;
  externalId: string;
  doi: string | null;
  title: string;
  abstract: string | null;
  authors: string[];
  publicationYear: number | null;
  venue: string | null;
  url: string | null;
  pdfUrl: string | null;
  citationCount: number | null;
  openAccess: boolean;
  relevanceScore?: number;
};

export type SearchSourceStatus = {
  database: ResearchDatabaseId;
  status: "ok" | "skipped" | "error";
  count: number;
  reproducibleQuery?: string;
  reason?: string;
};

export type AggregatedSearchResponse = {
  query: string;
  queryPlan?: {
    usedLlm: boolean;
    intentSummary: string;
    discipline: string;
  };
  totalUnique: number;
  cachedCount?: number;
  papers: NormalizedPaper[];
  sources: SearchSourceStatus[];
};

export type SearchPapersParams = {
  query: string;
  databases?: ResearchDatabaseId[];
  limit?: number;
  openAccessOnly?: boolean;
  fromYear?: number;
  toYear?: number;
  searchMode?: "semantic" | "keyword";
};

/**
 * Executes a federated academic search via `POST /api/search`.
 */
export async function searchPapersApi(
  params: SearchPapersParams
): Promise<AggregatedSearchResponse> {
  const res = await fetch("/api/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(params),
  });

  const payload = (await res.json().catch(() => null)) as {
    message?: string;
    data?: AggregatedSearchResponse;
    error?: string;
  } | null;

  if (!res.ok || !payload?.data) {
    throw new Error(
      payload?.error || "Failed to search papers. Please try again."
    );
  }

  return payload.data;
}
