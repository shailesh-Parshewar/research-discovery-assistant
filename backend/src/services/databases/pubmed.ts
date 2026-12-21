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

interface PubMedEsearchResponse {
  esearchresult?: {
    idlist?: string[];
  };
}

interface PubMedSummaryDoc {
  uid?: string;
  title?: string;
  pubdate?: string;
  fulljournalname?: string;
  source?: string;
  authors?: Array<{ name?: string }>;
  articleids?: Array<{ idtype?: string; value?: string }>;
}

interface PubMedEsummaryResponse {
  result?: Record<string, PubMedSummaryDoc | string[]>;
}

export async function searchPubMed(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const apiKey = readEnv("NCBI_API_KEY");
    const email = readEnv("NCBI_EMAIL");

    const esearchUrl = new URL(
      "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
    );
    esearchUrl.searchParams.set("db", "pubmed");
    esearchUrl.searchParams.set("retmode", "json");
    esearchUrl.searchParams.set("retmax", String(Math.min(params.limit, 50)));
    esearchUrl.searchParams.set("term", params.query);
    if (params.fromYear) {
      esearchUrl.searchParams.set("mindate", String(params.fromYear));
      esearchUrl.searchParams.set("datetype", "pdat");
    }
    if (params.toYear) {
      esearchUrl.searchParams.set("maxdate", String(params.toYear));
      esearchUrl.searchParams.set("datetype", "pdat");
    }
    if (apiKey) esearchUrl.searchParams.set("api_key", apiKey);
    if (email) esearchUrl.searchParams.set("email", email);

    const searchData = await fetchJson<PubMedEsearchResponse>(
      esearchUrl.toString()
    );
    const ids = searchData.esearchresult?.idlist ?? [];
    if (ids.length === 0) {
      return okResult("pubmed", []);
    }

    const summaryUrl = new URL(
      "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"
    );
    summaryUrl.searchParams.set("db", "pubmed");
    summaryUrl.searchParams.set("retmode", "json");
    summaryUrl.searchParams.set("id", ids.join(","));
    if (apiKey) summaryUrl.searchParams.set("api_key", apiKey);
    if (email) summaryUrl.searchParams.set("email", email);

    const summaryData = await fetchJson<PubMedEsummaryResponse>(
      summaryUrl.toString()
    );
    const resultObj = summaryData.result ?? {};

    const papers: NormalizedPaper[] = [];
    for (const pmid of ids) {
      const entry = resultObj[pmid];
      if (!entry || Array.isArray(entry) || !entry.title) continue;

      const doi = entry.articleids?.find((a) => a.idtype === "doi")?.value;
      const pmcid = entry.articleids?.find((a) => a.idtype === "pmc")?.value;

      papers.push({
        source: "pubmed",
        externalId: pmid,
        doi: normalizeDoi(doi),
        title: entry.title,
        abstract: null,
        authors: (entry.authors ?? [])
          .map((a) => a.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: parseYear(entry.pubdate),
        venue: entry.fulljournalname ?? entry.source ?? null,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        pdfUrl: pmcid
          ? `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/pdf/`
          : null,
        citationCount: null,
        openAccess: Boolean(pmcid),
      });
    }

    return okResult("pubmed", papers);
  } catch (error) {
    return errorResult("pubmed", error);
  }
}
