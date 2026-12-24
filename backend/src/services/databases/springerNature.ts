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

interface SpringerRecord {
  identifier?: string;
  doi?: string;
  title?: string;
  abstract?: string;
  publicationDate?: string;
  publicationName?: string;
  openaccess?: string;
  creators?: Array<{ creator?: string }>;
  url?: Array<{ format?: string; value?: string }>;
}

interface SpringerResponse {
  records?: SpringerRecord[];
}

export async function searchSpringerNature(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  const apiKey = readEnv("SPRINGER_NATURE_API_KEY");
  if (!apiKey) {
    return skippedResult(
      "springer_nature",
      "SPRINGER_NATURE_API_KEY is not configured"
    );
  }

  try {
    const url = new URL("https://api.springernature.com/openaccess/json");
    url.searchParams.set("q", params.query);
    url.searchParams.set("p", String(Math.min(params.limit, 50)));
    url.searchParams.set("api_key", apiKey);

    const data = await fetchJson<SpringerResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const rec of data.records ?? []) {
      if (!rec.title) continue;

      const year = parseYear(rec.publicationDate);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const pdfUrl =
        rec.url?.find((u) => u.format?.toLowerCase() === "pdf")?.value ?? null;
      const htmlUrl =
        rec.url?.find((u) => u.format?.toLowerCase() === "html")?.value ??
        rec.url?.[0]?.value ??
        null;

      papers.push({
        source: "springer_nature",
        externalId: rec.identifier ?? rec.doi ?? rec.title,
        doi: normalizeDoi(rec.doi),
        title: rec.title,
        abstract: rec.abstract ?? null,
        authors: (rec.creators ?? [])
          .map((c) => c.creator?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: year,
        venue: rec.publicationName ?? null,
        url: htmlUrl,
        pdfUrl,
        citationCount: null,
        openAccess: rec.openaccess === "true",
      });
    }

    return okResult("springer_nature", papers);
  } catch (error) {
    return errorResult("springer_nature", error);
  }
}
