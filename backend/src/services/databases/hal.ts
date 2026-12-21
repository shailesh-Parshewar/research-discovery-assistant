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

interface HalDoc {
  docid?: string | number;
  halId_s?: string;
  title_s?: string[];
  abstract_s?: string[];
  authFullName_s?: string[];
  publicationDateY_i?: number;
  journalTitle_s?: string;
  doiId_s?: string;
  uri_s?: string;
  fileMain_s?: string;
}

interface HalResponse {
  response?: {
    docs?: HalDoc[];
  };
}

export async function searchHal(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://api.archives-ouvertes.fr/search/");
    url.searchParams.set("q", params.query);
    url.searchParams.set("rows", String(Math.min(params.limit, 50)));
    url.searchParams.set("wt", "json");
    url.searchParams.set(
      "fl",
      "docid,halId_s,title_s,abstract_s,authFullName_s,publicationDateY_i,journalTitle_s,doiId_s,uri_s,fileMain_s"
    );

    if (params.fromYear || params.toYear) {
      url.searchParams.append(
        "fq",
        `publicationDateY_i:[${params.fromYear ?? "*"} TO ${params.toYear ?? "*"}]`
      );
    }

    const data = await fetchJson<HalResponse>(url.toString());
    const papers: NormalizedPaper[] = (data.response?.docs ?? [])
      .filter((doc) => Boolean(doc.title_s?.[0]))
      .map((doc) => ({
        source: "hal",
        externalId: doc.halId_s ?? String(doc.docid ?? doc.title_s?.[0]),
        doi: normalizeDoi(doc.doiId_s),
        title: doc.title_s?.[0] ?? "Untitled",
        abstract: doc.abstract_s?.[0] ?? null,
        authors: (doc.authFullName_s ?? []).map((a) => a.trim()).filter(Boolean),
        publicationYear: parseYear(doc.publicationDateY_i),
        venue: doc.journalTitle_s ?? "HAL",
        url: doc.uri_s ?? null,
        pdfUrl: doc.fileMain_s ?? null,
        citationCount: null,
        openAccess: Boolean(doc.fileMain_s),
      }));

    return okResult("hal", papers);
  } catch (error) {
    return errorResult("hal", error);
  }
}
