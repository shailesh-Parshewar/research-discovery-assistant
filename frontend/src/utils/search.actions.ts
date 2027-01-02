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

export type PaperDatabaseQueryRef = {
  database: ResearchDatabaseId;
  query: string;
  originalQuery?: string;
  workspaceId?: number | null;
  workspaceName?: string | null;
  createdAt?: string;
};

export type NormalizedPaper = {
  id?: number;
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
  databaseQueries?: PaperDatabaseQueryRef[];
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
  workspaceId?: number;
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

export type SearchHistoryDatabaseQuery = {
  database: ResearchDatabaseId;
  query: string;
};

export type SearchHistoryItem = {
  id: number;
  workspaceId?: number | null;
  workspaceName?: string | null;
  queryText: string;
  filtersJson?: {
    databases?: ResearchDatabaseId[];
    limit?: number;
    openAccessOnly?: boolean;
    fromYear?: number;
    toYear?: number;
    searchMode?: "semantic" | "keyword";
    databaseQueries?: SearchHistoryDatabaseQuery[];
  } | null;
  databaseQueries?: SearchHistoryDatabaseQuery[];
  resultCount: number;
  createdAt: string;
};

/**
 * Fetches recent search queries for the authenticated user via `GET /api/search/history`.
 */
export async function fetchSearchHistoryApi(
  limit = 25
): Promise<SearchHistoryItem[]> {
  const res = await fetch(`/api/search/history?limit=${limit}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to load search history.");
  }

  const payload = (await res.json().catch(() => null)) as {
    data?: SearchHistoryItem[];
  } | null;

  return Array.isArray(payload?.data) ? payload.data : [];
}

/**
 * Deletes a personal (non-workspace) search history entry via `DELETE /api/search/history/:id`.
 */
export async function deleteSearchHistoryApi(
  id: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(`/api/search/history/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (res.ok) {
      return { ok: true };
    }

    const payload = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;

    return {
      ok: false,
      error:
        payload?.error || "Could not remove this search query. Please try again.",
    };
  } catch {
    return {
      ok: false,
      error: "Unable to reach the server. Please try again.",
    };
  }
}
