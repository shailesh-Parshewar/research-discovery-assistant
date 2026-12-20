import {
  errorResult,
  extractXmlTag,
  extractXmlTags,
  fetchText,
  normalizeDoi,
  okResult,
  parseYear,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

function formatArxivQuery(rawQuery: string): string {
  const hasFieldPrefix = /\b(?:ti|au|abs|co|jr|cat|rn|id|all):/i.test(rawQuery);
  return hasFieldPrefix ? rawQuery : `all:${rawQuery}`;
}

export async function searchArxiv(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://export.arxiv.org/api/query");
    url.searchParams.set("search_query", formatArxivQuery(params.query));
    url.searchParams.set("start", "0");
    url.searchParams.set("max_results", String(Math.min(params.limit, 50)));

    const xml = await fetchText(url.toString());
    const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];

    const papers: NormalizedPaper[] = [];
    for (const entry of entries) {
      const id = extractXmlTag(entry, "id");
      const title = extractXmlTag(entry, "title");
      if (!title) continue;

      const published = extractXmlTag(entry, "published");
      const year = parseYear(published);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const pdfMatch = /<link[^>]*title="pdf"[^>]*href="([^"]+)"/i.exec(entry);
      const authorBlocks = entry.match(/<author>[\s\S]*?<\/author>/gi) ?? [];
      const authors = authorBlocks
        .flatMap((block) => extractXmlTags(block, "name"))
        .filter((name) => name.length > 0);

      papers.push({
        source: "arxiv",
        externalId: id ?? title,
        doi: normalizeDoi(extractXmlTag(entry, "arxiv:doi")),
        title,
        abstract: extractXmlTag(entry, "summary"),
        authors,
        publicationYear: year,
        venue: "arXiv",
        url: id,
        pdfUrl: pdfMatch?.[1] ?? (id ? id.replace("/abs/", "/pdf/") : null),
        citationCount: null,
        openAccess: true,
      });
    }

    return okResult("arxiv", papers);
  } catch (error) {
    return errorResult("arxiv", error);
  }
}
