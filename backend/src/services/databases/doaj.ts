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

interface DoajResult {
  id?: string;
  bibjson?: {
    title?: string;
    abstract?: string;
    year?: string;
    author?: Array<{ name?: string }>;
    journal?: { title?: string };
    identifier?: Array<{ type?: string; id?: string }>;
    link?: Array<{ type?: string; url?: string }>;
  };
}

interface DoajResponse {
  results?: DoajResult[];
}

export async function searchDoaj(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const encodedQuery = encodeURIComponent(params.query);
    const url = new URL(
      `https://doaj.org/api/v3/search/articles/${encodedQuery}`
    );
    url.searchParams.set("pageSize", String(Math.min(params.limit, 50)));

    const apiKey = readEnv("DOAJ_API_KEY");
    const headers: Record<string, string> = {};
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const data = await fetchJson<DoajResponse>(url.toString(), { headers });
    const papers: NormalizedPaper[] = [];

    for (const item of data.results ?? []) {
      const bib = item.bibjson;
      if (!bib?.title) continue;

      const year = parseYear(bib.year);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const doi = bib.identifier?.find(
        (id) => id.type?.toLowerCase() === "doi"
      )?.id;
      const fullTextUrl = bib.link?.find(
        (l) => l.type?.toLowerCase() === "fulltext"
      )?.url;

      papers.push({
        source: "doaj",
        externalId: item.id ?? bib.title,
        doi: normalizeDoi(doi),
        title: bib.title,
        abstract: bib.abstract ?? null,
        authors: (bib.author ?? [])
          .map((a) => a.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: year,
        venue: bib.journal?.title ?? null,
        url: fullTextUrl ?? null,
        pdfUrl: fullTextUrl ?? null,
        citationCount: null,
        openAccess: true,
      });
    }

    return okResult("doaj", papers);
  } catch (error) {
    return errorResult("doaj", error);
  }
}
