import {
  errorResult,
  fetchJson,
  normalizeDoi,
  okResult,
  parseYear,
  readEnv,
  skippedResult,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface IeeeArticle {
  article_number?: string;
  title?: string;
  abstract?: string;
  publication_year?: number;
  publication_title?: string;
  doi?: string;
  html_url?: string;
  pdf_url?: string;
  citing_paper_count?: number;
  access_type?: string;
  authors?: {
    authors?: Array<{ full_name?: string }>;
  };
}

interface IeeeResponse {
  articles?: IeeeArticle[];
}

export async function searchIeeeXplore(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const apiKey = readEnv("IEEE_XPLORE_API_KEY");
  if (!apiKey) {
    return skippedResult(
      "ieee_xplore",
      "IEEE_XPLORE_API_KEY is not configured"
    );
  }

  try {
    const url = new URL(
      "https://ieeexploreapi.ieee.org/api/v1/search/articles"
    );
    url.searchParams.set("querytext", params.query);
    url.searchParams.set("max_records", String(Math.min(params.limit, 50)));
    url.searchParams.set("apikey", apiKey);
    if (params.fromYear) url.searchParams.set("start_year", String(params.fromYear));
    if (params.toYear) url.searchParams.set("end_year", String(params.toYear));
    if (params.openAccessOnly) url.searchParams.set("open_access", "True");

    const data = await fetchJson<IeeeResponse>(url.toString());
    const papers: NormalizedPaper[] = (data.articles ?? [])
      .filter((art): art is IeeeArticle & { title: string } => Boolean(art.title))
      .map((art) => ({
        source: "ieee_xplore",
        externalId: art.article_number ?? art.doi ?? art.title,
        doi: normalizeDoi(art.doi),
        title: art.title,
        abstract: art.abstract ?? null,
        authors: (art.authors?.authors ?? [])
          .map((a) => a.full_name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: parseYear(art.publication_year),
        venue: art.publication_title ?? null,
        url: art.html_url ?? null,
        pdfUrl: art.pdf_url ?? null,
        citationCount: art.citing_paper_count ?? null,
        openAccess: art.access_type?.toUpperCase() === "OPEN_ACCESS",
      }));

    return okResult("ieee_xplore", papers);
  } catch (error) {
    return errorResult("ieee_xplore", error);
  }
}
