import {
  errorResult,
  fetchJson,
  normalizeDoi,
  okResult,
  parseYear,
  readEnv,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface SemanticScholarPaper {
  paperId?: string;
  title?: string;
  abstract?: string | null;
  year?: number | null;
  venue?: string | null;
  url?: string | null;
  citationCount?: number | null;
  isOpenAccess?: boolean | null;
  openAccessPdf?: { url?: string | null } | null;
  externalIds?: { DOI?: string | null } | null;
  authors?: Array<{ name?: string | null }>;
}

interface SemanticScholarResponse {
  data?: SemanticScholarPaper[];
}

export async function searchSemanticScholar(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL(
      "https://api.semanticscholar.org/graph/v1/paper/search"
    );
    url.searchParams.set("query", params.query);
    url.searchParams.set("limit", String(Math.min(params.limit, 100)));
    url.searchParams.set(
      "fields",
      "paperId,title,abstract,year,venue,url,citationCount,isOpenAccess,openAccessPdf,externalIds,authors"
    );

    if (params.fromYear || params.toYear) {
      url.searchParams.set(
        "year",
        `${params.fromYear ?? ""}-${params.toYear ?? ""}`
      );
    }
    if (params.openAccessOnly) {
      url.searchParams.set("openAccessPdf", "");
    }

    const headers: Record<string, string> = {};
    const apiKey = readEnv("SEMANTIC_SCHOLAR_API_KEY");
    if (apiKey) {
      headers["x-api-key"] = apiKey;
    }

    const data = await fetchJson<SemanticScholarResponse>(url.toString(), {
      headers,
    });

    const papers: NormalizedPaper[] = (data.data ?? [])
      .filter(
        (item): item is SemanticScholarPaper & { title: string } =>
          Boolean(item.title)
      )
      .map((item) => ({
        source: "semantic_scholar",
        externalId: item.paperId ?? item.title,
        doi: normalizeDoi(item.externalIds?.DOI),
        title: item.title,
        abstract: item.abstract ?? null,
        authors: (item.authors ?? [])
          .map((a) => a.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: parseYear(item.year),
        venue: item.venue && item.venue.length > 0 ? item.venue : null,
        url: item.url ?? null,
        pdfUrl: item.openAccessPdf?.url ?? null,
        citationCount: item.citationCount ?? null,
        openAccess: Boolean(item.isOpenAccess || item.openAccessPdf?.url),
      }));

    return okResult("semantic_scholar", papers);
  } catch (error) {
    return errorResult("semantic_scholar", error);
  }
}
