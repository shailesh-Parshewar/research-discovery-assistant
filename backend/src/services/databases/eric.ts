import {
  errorResult,
  fetchJson,
  okResult,
  parseYear,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface EricDoc {
  id?: string;
  title?: string;
  description?: string;
  author?: string[];
  publicationdateyear?: number;
  source?: string;
  url?: string;
  e_fulltextauth?: number;
}

interface EricResponse {
  response?: {
    docs?: EricDoc[];
  };
}

export async function searchEric(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://api.ies.ed.gov/eric/");
    url.searchParams.set("search", params.query);
    url.searchParams.set("rows", String(Math.min(params.limit, 50)));
    url.searchParams.set("format", "json");

    const data = await fetchJson<EricResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const doc of data.response?.docs ?? []) {
      if (!doc.title || !doc.id) continue;

      const year = parseYear(doc.publicationdateyear);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const hasFullText = doc.e_fulltextauth === 1;
      if (params.openAccessOnly && !hasFullText) continue;

      papers.push({
        source: "eric",
        externalId: doc.id,
        doi: null,
        title: doc.title,
        abstract: doc.description ?? null,
        authors: (doc.author ?? []).map((a) => a.trim()).filter(Boolean),
        publicationYear: year,
        venue: doc.source ?? "ERIC",
        url: doc.url ?? `https://eric.ed.gov/?id=${doc.id}`,
        pdfUrl: hasFullText
          ? `https://files.eric.ed.gov/fulltext/${doc.id}.pdf`
          : null,
        citationCount: null,
        openAccess: hasFullText,
      });
    }

    return okResult("eric", papers);
  } catch (error) {
    return errorResult("eric", error);
  }
}
