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

interface OpenAireProduct {
  id?: string;
  mainTitle?: string;
  descriptions?: string[];
  publicationDate?: string;
  publisher?: string;
  bestAccessRight?: { label?: string };
  pids?: Array<{ scheme?: string; value?: string }>;
  authors?: Array<{ fullName?: string }>;
  instances?: Array<{
    urls?: string[];
    alternateIdentifiers?: Array<{ scheme?: string; value?: string }>;
  }>;
}

interface OpenAireResponse {
  results?: OpenAireProduct[];
}

export async function searchOpenAire(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL(
      "https://api.openaire.eu/graph/v3/research-products"
    );
    url.searchParams.set("search", params.query);
    url.searchParams.set("type", "publication");
    url.searchParams.set("pageSize", String(Math.min(params.limit, 50)));
    if (params.openAccessOnly) {
      url.searchParams.set("accessRightLabel", "Open Access");
    }
    if (params.fromYear) {
      url.searchParams.set("fromPublicationYear", String(params.fromYear));
    }
    if (params.toYear) {
      url.searchParams.set("toPublicationYear", String(params.toYear));
    }

    const data = await fetchJson<OpenAireResponse>(url.toString());
    const papers: NormalizedPaper[] = (data.results ?? [])
      .filter(
        (item): item is OpenAireProduct & { mainTitle: string } =>
          Boolean(item.mainTitle)
      )
      .map((item) => {
        const doi = item.pids?.find(
          (p) => p.scheme?.toLowerCase() === "doi"
        )?.value;
        const firstUrl = item.instances?.[0]?.urls?.[0] ?? null;

        return {
          source: "openaire",
          externalId: item.id ?? item.mainTitle,
          doi: normalizeDoi(doi),
          title: item.mainTitle,
          abstract: item.descriptions?.[0] ?? null,
          authors: (item.authors ?? [])
            .map((a) => a.fullName?.trim())
            .filter((name): name is string => Boolean(name)),
          publicationYear: parseYear(item.publicationDate),
          venue: item.publisher ?? null,
          url: firstUrl,
          pdfUrl: null,
          citationCount: null,
          openAccess:
            item.bestAccessRight?.label?.toLowerCase() === "open access",
        };
      });

    return okResult("openaire", papers);
  } catch (error) {
    return errorResult("openaire", error);
  }
}
