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

interface CrossrefItem {
  DOI?: string;
  title?: string[];
  abstract?: string;
  URL?: string;
  "container-title"?: string[];
  "is-referenced-by-count"?: number;
  author?: Array<{ given?: string; family?: string; name?: string }>;
  published?: { "date-parts"?: number[][] };
  link?: Array<{ URL?: string; "content-type"?: string }>;
}

interface CrossrefResponse {
  message?: {
    items?: CrossrefItem[];
  };
}

export async function searchCrossref(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://api.crossref.org/works");
    url.searchParams.set("query", params.query);
    url.searchParams.set("rows", String(Math.min(params.limit, 50)));

    const filters: string[] = [];
    if (params.fromYear) filters.push(`from-pub-date:${params.fromYear}`);
    if (params.toYear) filters.push(`until-pub-date:${params.toYear}`);
    if (filters.length > 0) {
      url.searchParams.set("filter", filters.join(","));
    }

    const mailto = readEnv("CROSSREF_MAILTO");
    const headers: Record<string, string> = {};
    if (mailto) {
      url.searchParams.set("mailto", mailto);
      headers["User-Agent"] = `ResearchDiscoveryAssistant/1.0 (mailto:${mailto})`;
    }

    const data = await fetchJson<CrossrefResponse>(url.toString(), { headers });
    const papers: NormalizedPaper[] = (data.message?.items ?? [])
      .filter((item) => Boolean(item.title?.[0]))
      .map((item) => {
        const title = item.title?.[0] ?? "Untitled";
        const pdfLink = item.link?.find(
          (l) => l["content-type"] === "application/pdf"
        )?.URL;
        const cleanAbstract = item.abstract
          ? item.abstract.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
          : null;

        return {
          source: "crossref",
          externalId: item.DOI ?? item.URL ?? title,
          doi: normalizeDoi(item.DOI),
          title,
          abstract: cleanAbstract && cleanAbstract.length > 0 ? cleanAbstract : null,
          authors: (item.author ?? [])
            .map((a) =>
              a.name?.trim() ||
              [a.given, a.family].filter(Boolean).join(" ").trim()
            )
            .filter((name) => name.length > 0),
          publicationYear: parseYear(item.published?.["date-parts"]?.[0]?.[0]),
          venue: item["container-title"]?.[0] ?? null,
          url: item.URL ?? null,
          pdfUrl: pdfLink ?? null,
          citationCount: item["is-referenced-by-count"] ?? null,
          openAccess: Boolean(pdfLink),
        };
      });

    return okResult("crossref", papers);
  } catch (error) {
    return errorResult("crossref", error);
  }
}
