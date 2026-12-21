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

interface DblpHit {
  "@id"?: string;
  info?: {
    title?: string;
    venue?: string | string[];
    year?: string;
    doi?: string;
    url?: string;
    ee?: string;
    authors?: {
      author?:
        | Array<{ text?: string } | string>
        | { text?: string }
        | string;
    };
  };
}

interface DblpResponse {
  result?: {
    hits?: {
      hit?: DblpHit[];
    };
  };
}

function extractDblpAuthors(
  authorField: NonNullable<DblpHit["info"]>["authors"]
): string[] {
  const raw = authorField?.author;
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map((a) => (typeof a === "string" ? a : a.text ?? ""))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export async function searchDblp(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://dblp.org/search/publ/api");
    url.searchParams.set("q", params.query);
    url.searchParams.set("h", String(Math.min(params.limit, 50)));
    url.searchParams.set("format", "json");

    const data = await fetchJson<DblpResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const hit of data.result?.hits?.hit ?? []) {
      const info = hit.info;
      if (!info?.title) continue;

      const year = parseYear(info.year);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const venue = Array.isArray(info.venue)
        ? info.venue.join(", ")
        : info.venue ?? null;

      papers.push({
        source: "dblp",
        externalId: hit["@id"] ?? info.url ?? info.title,
        doi: normalizeDoi(info.doi),
        title: info.title.replace(/\.$/, ""),
        abstract: null,
        authors: extractDblpAuthors(info.authors),
        publicationYear: year,
        venue,
        url: info.ee ?? info.url ?? null,
        pdfUrl: null,
        citationCount: null,
        openAccess: false,
      });
    }

    return okResult("dblp", papers);
  } catch (error) {
    return errorResult("dblp", error);
  }
}
