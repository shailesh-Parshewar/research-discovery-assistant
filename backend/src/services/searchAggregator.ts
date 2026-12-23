import { searchArxiv } from "./databases/arxiv";
import { searchCore } from "./databases/core";
import { searchCrossref } from "./databases/crossref";
import { searchDataCite } from "./databases/datacite";
import { searchDblp } from "./databases/dblp";
import { searchDoaj } from "./databases/doaj";
import { searchElsevier } from "./databases/elsevier";
import { searchEric } from "./databases/eric";
import { searchEuropePmc } from "./databases/europePmc";
import { searchHal } from "./databases/hal";
import { searchHuggingFacePapers } from "./databases/huggingface";
import { searchIeeeXplore } from "./databases/ieeeXplore";
import { searchNasaAds } from "./databases/nasaAds";
import { searchOpenAire } from "./databases/openaire";
import { searchOpenAlex } from "./databases/openalex";
import { searchPlos } from "./databases/plos";
import { searchPubMed } from "./databases/pubmed";
import { searchSemanticScholar } from "./databases/semanticScholar";
import { searchSpringerNature } from "./databases/springerNature";
import { searchZenodo } from "./databases/zenodo";
import {
  DEFAULT_SEARCH_DATABASES,
  type AggregatedSearchResponse,
  type DatabaseSearchResult,
  type NormalizedPaper,
  type PaperSearchParams,
  type ResearchDatabaseId,
} from "./types";

type DatabaseSearcher = (
  params: PaperSearchParams
) => Promise<DatabaseSearchResult>;

const DATABASE_SEARCHERS: Record<ResearchDatabaseId, DatabaseSearcher> = {
  openalex: searchOpenAlex,
  semantic_scholar: searchSemanticScholar,
  crossref: searchCrossref,
  arxiv: searchArxiv,
  pubmed: searchPubMed,
  europe_pmc: searchEuropePmc,
  core: searchCore,
  dblp: searchDblp,
  doaj: searchDoaj,
  openaire: searchOpenAire,
  huggingface: searchHuggingFacePapers,
  eric: searchEric,
  hal: searchHal,
  zenodo: searchZenodo,
  plos: searchPlos,
  nasa_ads: searchNasaAds,
  springer_nature: searchSpringerNature,
  ieee_xplore: searchIeeeXplore,
  elsevier: searchElsevier,
  datacite: searchDataCite,
};

function dedupeKey(paper: NormalizedPaper): string {
  if (paper.doi) {
    return `doi:${paper.doi}`;
  }
  const normalizedTitle = paper.title
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return `title:${normalizedTitle}`;
}

function mergePaper(
  existing: NormalizedPaper,
  incoming: NormalizedPaper
): NormalizedPaper {
  return {
    ...existing,
    doi: existing.doi ?? incoming.doi,
    abstract: existing.abstract ?? incoming.abstract,
    authors: existing.authors.length > 0 ? existing.authors : incoming.authors,
    publicationYear: existing.publicationYear ?? incoming.publicationYear,
    venue: existing.venue ?? incoming.venue,
    url: existing.url ?? incoming.url,
    pdfUrl: existing.pdfUrl ?? incoming.pdfUrl,
    citationCount: existing.citationCount ?? incoming.citationCount,
    openAccess: existing.openAccess || incoming.openAccess,
  };
}

/**
 * Fans out a paper search query across selected research databases and deduplicates results.
 */
export async function searchAllDatabases(
  params: PaperSearchParams,
  databases?: ResearchDatabaseId[]
): Promise<AggregatedSearchResponse> {
  const selectedDatabases =
    databases && databases.length > 0
      ? Array.from(new Set(databases))
      : DEFAULT_SEARCH_DATABASES;

  const settled = await Promise.all(
    selectedDatabases.map((dbId) => DATABASE_SEARCHERS[dbId](params))
  );

  const deduped = new Map<string, NormalizedPaper>();
  for (const result of settled) {
    if (result.status !== "ok") continue;
    for (const paper of result.papers) {
      if (params.openAccessOnly && !paper.openAccess) continue;
      const key = dedupeKey(paper);
      const prev = deduped.get(key);
      deduped.set(key, prev ? mergePaper(prev, paper) : paper);
    }
  }

  const papers = Array.from(deduped.values());

  return {
    query: params.query,
    totalUnique: papers.length,
    papers,
    sources: settled.map((s) => ({
      database: s.database,
      status: s.status,
      count: s.papers.length,
      ...(s.reason !== undefined ? { reason: s.reason } : {}),
    })),
  };
}
