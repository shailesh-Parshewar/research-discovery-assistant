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

interface NasaAdsDoc {
  bibcode?: string;
  title?: string[];
  abstract?: string;
  author?: string[];
  year?: string;
  pub?: string;
  doi?: string[];
  citation_count?: number;
}

interface NasaAdsResponse {
  response?: {
    docs?: NasaAdsDoc[];
  };
}

export async function searchNasaAds(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const token = readEnv("NASA_ADS_API_TOKEN");
  if (!token) {
    return skippedResult("nasa_ads", "NASA_ADS_API_TOKEN is not configured");
  }

  try {
    let query = params.query;
    if (params.fromYear || params.toYear) {
      query = `${query} year:${params.fromYear ?? 1900}-${params.toYear ?? 2100}`;
    }

    const url = new URL("https://api.adsabs.harvard.edu/v1/search/query");
    url.searchParams.set("q", query);
    url.searchParams.set(
      "fl",
      "bibcode,title,abstract,author,year,pub,doi,citation_count"
    );
    url.searchParams.set("rows", String(Math.min(params.limit, 50)));

    const data = await fetchJson<NasaAdsResponse>(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
    });

    const papers: NormalizedPaper[] = (data.response?.docs ?? [])
      .filter((doc) => Boolean(doc.title?.[0]))
      .map((doc) => ({
        source: "nasa_ads",
        externalId: doc.bibcode ?? doc.title?.[0] ?? "unknown",
        doi: normalizeDoi(doc.doi?.[0]),
        title: doc.title?.[0] ?? "Untitled",
        abstract: doc.abstract ?? null,
        authors: (doc.author ?? []).map((a) => a.trim()).filter(Boolean),
        publicationYear: parseYear(doc.year),
        venue: doc.pub ?? null,
        url: doc.bibcode
          ? `https://ui.adsabs.harvard.edu/abs/${encodeURIComponent(doc.bibcode)}/abstract`
          : null,
        pdfUrl: null,
        citationCount: doc.citation_count ?? null,
        openAccess: false,
      }));

    return okResult("nasa_ads", papers);
  } catch (error) {
    return errorResult("nasa_ads", error);
  }
}
