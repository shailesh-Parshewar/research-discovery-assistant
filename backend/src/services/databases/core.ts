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

interface CoreWork {
  id?: string | number;
  doi?: string | null;
  title?: string | null;
  abstract?: string | null;
  yearPublished?: number | null;
  downloadUrl?: string | null;
  sourceFulltextUrls?: string[] | null;
  journals?: Array<{ title?: string | null }>;
  authors?: Array<{ name?: string | null }>;
}

interface CoreResponse {
  results?: CoreWork[];
}

export async function searchCore(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const apiKey = readEnv("CORE_API_KEY");
  if (!apiKey) {
    return skippedResult("core", "CORE_API_KEY is not configured");
  }

  try {
    const url = new URL("https://api.core.ac.uk/v3/search/works");
    url.searchParams.set("q", params.query);
    url.searchParams.set("limit", String(Math.min(params.limit, 50)));

    const data = await fetchJson<CoreResponse>(url.toString(), {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    const papers: NormalizedPaper[] = (data.results ?? [])
      .filter((item): item is CoreWork & { title: string } => Boolean(item.title))
      .map((item) => {
        const pdfUrl =
          item.downloadUrl ?? item.sourceFulltextUrls?.[0] ?? null;
        return {
          source: "core",
          externalId: String(item.id ?? item.title),
          doi: normalizeDoi(item.doi),
          title: item.title,
          abstract: item.abstract ?? null,
          authors: (item.authors ?? [])
            .map((a) => a.name?.trim())
            .filter((name): name is string => Boolean(name)),
          publicationYear: parseYear(item.yearPublished),
          venue: item.journals?.[0]?.title ?? null,
          url: item.id ? `https://core.ac.uk/works/${item.id}` : pdfUrl,
          pdfUrl,
          citationCount: null,
          openAccess: true,
        };
      });

    return okResult("core", papers);
  } catch (error) {
    return errorResult("core", error);
  }
}
