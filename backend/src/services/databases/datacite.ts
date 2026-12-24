import {
  errorResult,
  fetchJson,
  normalizeDoi,
  okResult,
  parseYear,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface DataCiteItem {
  id?: string;
  attributes?: {
    doi?: string;
    titles?: Array<{ title?: string }>;
    descriptions?: Array<{ description?: string }>;
    creators?: Array<{ name?: string }>;
    publicationYear?: number;
    publisher?: string;
    url?: string;
  };
}

interface DataCiteResponse {
  data?: DataCiteItem[];
}

export async function searchDataCite(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://api.datacite.org/dois");
    url.searchParams.set("query", params.query);
    url.searchParams.set("page[size]", String(Math.min(params.limit, 50)));

    const data = await fetchJson<DataCiteResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const item of data.data ?? []) {
      const attrs = item.attributes;
      const title = attrs?.titles?.[0]?.title;
      if (!title) continue;

      const year = parseYear(attrs?.publicationYear);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      papers.push({
        source: "datacite",
        externalId: item.id ?? title,
        doi: normalizeDoi(attrs?.doi ?? item.id),
        title,
        abstract: attrs?.descriptions?.[0]?.description ?? null,
        authors: (attrs?.creators ?? [])
          .map((c) => c.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: year,
        venue: attrs?.publisher ?? null,
        url: attrs?.url ?? null,
        pdfUrl: null,
        citationCount: null,
        openAccess: false,
      });
    }

    return okResult("datacite", papers);
  } catch (error) {
    return errorResult("datacite", error);
  }
}
