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
import type { ResearchQueryPlan } from "./queryPlanner";
import {
  DEFAULT_SEARCH_DATABASES,
  type AggregatedSearchResponse,
  type DatabaseSearchResult,
  type NormalizedPaper,
  type PaperDatabaseQueryRef,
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

function mergeDatabaseQueries(
  existing?: PaperDatabaseQueryRef[],
  incoming?: PaperDatabaseQueryRef[]
): PaperDatabaseQueryRef[] | undefined {
  const combined = [...(existing ?? []), ...(incoming ?? [])];
  if (combined.length === 0) return undefined;

  const seen = new Set<string>();
  const result: PaperDatabaseQueryRef[] = [];
  for (const item of combined) {
    const key = `${item.database}::${item.query.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

function mergePaper(
  existing: NormalizedPaper,
  incoming: NormalizedPaper
): NormalizedPaper {
  const mergedQueries = mergeDatabaseQueries(
    existing.databaseQueries,
    incoming.databaseQueries
  );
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
    ...(mergedQueries ? { databaseQueries: mergedQueries } : {}),
  };
}

/**
 * Fans out a paper search query across selected research databases and deduplicates results.
 * When a queryPlan is provided, uses per-database reproducible queries and records skipped databases.
 */
export async function searchAllDatabases(
  params: PaperSearchParams,
  databases?: ResearchDatabaseId[],
  queryPlan?: ResearchQueryPlan
): Promise<AggregatedSearchResponse> {
  const targets = queryPlan
    ? queryPlan.selected.map((item) => ({
        database: item.database,
        query: item.query,
      }))
    : (databases && databases.length > 0
        ? Array.from(new Set(databases))
        : DEFAULT_SEARCH_DATABASES
      ).map((database) => ({
        database,
        query: params.query,
      }));

  const queryByDatabase = new Map(targets.map((t) => [t.database, t.query]));

  const settled = await Promise.all(
    targets.map((target) =>
      DATABASE_SEARCHERS[target.database]({
        ...params,
        query: target.query,
      })
    )
  );

  const deduped = new Map<string, NormalizedPaper>();
  for (const result of settled) {
    if (result.status !== "ok") continue;
    const executedQuery = queryByDatabase.get(result.database) ?? params.query;
    for (const paper of result.papers) {
      if (params.openAccessOnly && !paper.openAccess) continue;
      const paperWithQuery: NormalizedPaper = {
        ...paper,
        databaseQueries: mergeDatabaseQueries(paper.databaseQueries, [
          {
            database: result.database,
            query: executedQuery,
            originalQuery: params.query,
          },
        ]),
      };
      const key = dedupeKey(paperWithQuery);
      const prev = deduped.get(key);
      deduped.set(
        key,
        prev ? mergePaper(prev, paperWithQuery) : paperWithQuery
      );
    }
  }

  const papers = Array.from(deduped.values());

  const executedSources: AggregatedSearchResponse["sources"] = settled.map(
    (s) => ({
      database: s.database,
      status: s.status,
      count: s.papers.length,
      reproducibleQuery: queryByDatabase.get(s.database),
      ...(s.reason !== undefined ? { reason: s.reason } : {}),
    })
  );

  const skippedSources: AggregatedSearchResponse["sources"] = (
    queryPlan?.skipped ?? []
  ).map((s) => ({
    database: s.database,
    status: "skipped",
    count: 0,
    reason: s.reason,
  }));

  return {
    query: params.query,
    ...(queryPlan
      ? {
          queryPlan: {
            usedLlm: queryPlan.usedLlm,
            intentSummary: queryPlan.intentSummary,
            discipline: queryPlan.discipline,
          },
        }
      : {}),
    totalUnique: papers.length,
    papers,
    sources: [...executedSources, ...skippedSources],
  };
}
