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

interface ElsevierEntry {
  "dc:identifier"?: string;
  "prism:doi"?: string;
  "dc:title"?: string;
  "dc:creator"?: string;
  "prism:coverDate"?: string;
  "prism:publicationName"?: string;
  "citedby-count"?: string;
  openaccess?: string;
  link?: Array<{ "@ref"?: string; "@href"?: string }>;
}

interface ElsevierResponse {
  "search-results"?: {
    entry?: ElsevierEntry[];
  };
}

export async function searchElsevier(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const apiKey = readEnv("ELSEVIER_API_KEY");
  if (!apiKey) {
    return skippedResult("elsevier", "ELSEVIER_API_KEY is not configured");
  }

  try {
    let scopusQuery = `TITLE-ABS-KEY(${params.query})`;
    if (params.openAccessOnly) {
      scopusQuery += " AND OPENACCESS(1)";
    }

    const url = new URL("https://api.elsevier.com/content/search/scopus");
    url.searchParams.set("query", scopusQuery);
    url.searchParams.set("count", String(Math.min(params.limit, 25)));
    if (params.fromYear || params.toYear) {
      url.searchParams.set(
        "date",
        `${params.fromYear ?? 1900}-${params.toYear ?? 2100}`
      );
    }

    const headers: Record<string, string> = {
      "X-ELS-APIKey": apiKey,
      Accept: "application/json",
    };
    const instToken = readEnv("ELSEVIER_INST_TOKEN");
    if (instToken) {
      headers["X-ELS-Insttoken"] = instToken;
    }

    const data = await fetchJson<ElsevierResponse>(url.toString(), { headers });
    const papers: NormalizedPaper[] = (data["search-results"]?.entry ?? [])
      .filter((entry) => Boolean(entry["dc:title"]))
      .map((entry) => {
        const scopusPage =
          entry.link?.find((l) => l["@ref"] === "scopus")?.["@href"] ?? null;
        const citations = entry["citedby-count"]
          ? Number.parseInt(entry["citedby-count"], 10)
          : null;

        return {
          source: "elsevier",
          externalId:
            entry["dc:identifier"] ?? entry["prism:doi"] ?? entry["dc:title"]!,
          doi: normalizeDoi(entry["prism:doi"]),
          title: entry["dc:title"]!,
          abstract: null,
          authors: entry["dc:creator"] ? [entry["dc:creator"].trim()] : [],
          publicationYear: parseYear(entry["prism:coverDate"]),
          venue: entry["prism:publicationName"] ?? null,
          url: scopusPage,
          pdfUrl: null,
          citationCount: Number.isNaN(citations) ? null : citations,
          openAccess: entry.openaccess === "1",
        };
      });

    return okResult("elsevier", papers);
  } catch (error) {
    return errorResult("elsevier", error);
  }
}
