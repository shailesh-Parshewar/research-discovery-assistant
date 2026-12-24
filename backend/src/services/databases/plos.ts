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

interface PlosDoc {
  id?: string;
  title_display?: string;
  abstract?: string[];
  author_display?: string[];
  publication_date?: string;
  journal?: string;
}

interface PlosResponse {
  response?: {
    docs?: PlosDoc[];
  };
}

export async function searchPlos(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const apiKey = readEnv("PLOS_API_KEY");
  if (!apiKey) {
    return skippedResult("plos", "PLOS_API_KEY is not configured");
  }

  try {
    const url = new URL("https://api.plos.org/search");
    url.searchParams.set("q", params.query);
    url.searchParams.set("wt", "json");
    url.searchParams.set("rows", String(Math.min(params.limit, 50)));
    url.searchParams.set("api_key", apiKey);

    const data = await fetchJson<PlosResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const doc of data.response?.docs ?? []) {
      if (!doc.title_display || !doc.id) continue;

      const year = parseYear(doc.publication_date);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const doi = normalizeDoi(doc.id);
      papers.push({
        source: "plos",
        externalId: doc.id,
        doi,
        title: doc.title_display,
        abstract: doc.abstract?.[0]?.trim() || null,
        authors: (doc.author_display ?? []).map((a) => a.trim()).filter(Boolean),
        publicationYear: year,
        venue: doc.journal ?? "PLOS",
        url: doi ? `https://doi.org/${doi}` : null,
        pdfUrl: doi
          ? `https://journals.plos.org/plosone/article/file?id=${encodeURIComponent(doi)}&type=printable`
          : null,
        citationCount: null,
        openAccess: true,
      });
    }

    return okResult("plos", papers);
  } catch (error) {
    return errorResult("plos", error);
  }
}
