import {
  errorResult,
  fetchJson,
  normalizeDoi,
  okResult,
  parseYear,
  readEnv,
  reconstructAbstract,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface OpenAlexWork {
  id?: string;
  doi?: string | null;
  title?: string | null;
  publication_year?: number | null;
  cited_by_count?: number | null;
  abstract_inverted_index?: Record<string, number[]> | null;
  authorships?: Array<{
    author?: { display_name?: string | null };
  }>;
  primary_location?: {
    pdf_url?: string | null;
    landing_page_url?: string | null;
    source?: { display_name?: string | null } | null;
  } | null;
  open_access?: {
    is_oa?: boolean;
    oa_url?: string | null;
  } | null;
}

interface OpenAlexResponse {
  results?: OpenAlexWork[];
}

export async function searchOpenAlex(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://api.openalex.org/works");
    url.searchParams.set("search", params.query);
    url.searchParams.set("per_page", String(Math.min(params.limit, 50)));
    url.searchParams.set(
      "select",
      "id,doi,title,publication_year,cited_by_count,abstract_inverted_index,authorships,primary_location,open_access"
    );

    const filters: string[] = [];
    if (params.openAccessOnly) filters.push("is_oa:true");
    if (params.fromYear) filters.push(`from_publication_date:${params.fromYear}-01-01`);
    if (params.toYear) filters.push(`to_publication_date:${params.toYear}-12-31`);
    if (filters.length > 0) {
      url.searchParams.set("filter", filters.join(","));
    }

    const apiKey = readEnv("OPENALEX_API_KEY");
    const mailto = readEnv("OPENALEX_EMAIL");
    if (apiKey) url.searchParams.set("api_key", apiKey);
    if (mailto) url.searchParams.set("mailto", mailto);

    const data = await fetchJson<OpenAlexResponse>(url.toString());
    const papers: NormalizedPaper[] = (data.results ?? [])
      .filter((item): item is OpenAlexWork & { title: string } => Boolean(item.title))
      .map((item) => ({
        source: "openalex",
        externalId: item.id ?? item.title,
        doi: normalizeDoi(item.doi),
        title: item.title,
        abstract: reconstructAbstract(item.abstract_inverted_index),
        authors: (item.authorships ?? [])
          .map((a) => a.author?.display_name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: parseYear(item.publication_year),
        venue: item.primary_location?.source?.display_name ?? null,
        url: item.primary_location?.landing_page_url ?? item.id ?? null,
        pdfUrl: item.primary_location?.pdf_url ?? item.open_access?.oa_url ?? null,
        citationCount: item.cited_by_count ?? null,
        openAccess: Boolean(item.open_access?.is_oa),
      }));

    return okResult("openalex", papers);
  } catch (error) {
    return errorResult("openalex", error);
  }
}
