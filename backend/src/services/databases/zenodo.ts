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

interface ZenodoHit {
  id?: number;
  doi?: string;
  links?: { html?: string };
  metadata?: {
    title?: string;
    description?: string;
    publication_date?: string;
    access_right?: string;
    journal?: { title?: string };
    creators?: Array<{ name?: string }>;
  };
  files?: Array<{
    type?: string;
    links?: { self?: string };
  }>;
}

interface ZenodoResponse {
  hits?: {
    hits?: ZenodoHit[];
  };
}

export async function searchZenodo(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://zenodo.org/api/records");
    url.searchParams.set("q", params.query);
    url.searchParams.set("type", "publication");
    url.searchParams.set("size", String(Math.min(params.limit, 50)));

    const data = await fetchJson<ZenodoResponse>(url.toString());
    const papers: NormalizedPaper[] = [];

    for (const hit of data.hits?.hits ?? []) {
      const meta = hit.metadata;
      if (!meta?.title) continue;

      const year = parseYear(meta.publication_date);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      const isOpen = meta.access_right === "open";
      if (params.openAccessOnly && !isOpen) continue;

      const pdfFile = hit.files?.find(
        (f) => f.type?.toLowerCase() === "pdf"
      )?.links?.self;
      const cleanDesc = meta.description
        ? meta.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
        : null;

      papers.push({
        source: "zenodo",
        externalId: String(hit.id ?? meta.title),
        doi: normalizeDoi(hit.doi),
        title: meta.title,
        abstract: cleanDesc && cleanDesc.length > 0 ? cleanDesc : null,
        authors: (meta.creators ?? [])
          .map((c) => c.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: year,
        venue: meta.journal?.title ?? "Zenodo",
        url: hit.links?.html ?? null,
        pdfUrl: pdfFile ?? null,
        citationCount: null,
        openAccess: isOpen,
      });
    }

    return okResult("zenodo", papers);
  } catch (error) {
    return errorResult("zenodo", error);
  }
}
