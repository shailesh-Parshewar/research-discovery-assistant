export const RESEARCH_DATABASES = [
  "openalex",
  "semantic_scholar",
  "crossref",
  "arxiv",
  "pubmed",
  "europe_pmc",
  "core",
  "dblp",
  "doaj",
  "openaire",
  "huggingface",
  "eric",
  "hal",
  "zenodo",
  "plos",
  "nasa_ads",
  "springer_nature",
  "ieee_xplore",
  "elsevier",
  "datacite",
] as const;

export type ResearchDatabaseId = (typeof RESEARCH_DATABASES)[number];

export const DEFAULT_SEARCH_DATABASES: ResearchDatabaseId[] = [
  "openalex",
  "semantic_scholar",
  "crossref",
  "arxiv",
  "europe_pmc",
  "dblp",
];

export interface PaperSearchParams {
  query: string;
  limit: number;
  openAccessOnly?: boolean | undefined;
  fromYear?: number | undefined;
  toYear?: number | undefined;
}

export interface PaperDatabaseQueryRef {
  database: ResearchDatabaseId;
  query: string;
  originalQuery?: string | undefined;
  workspaceId?: number | null | undefined;
  workspaceName?: string | null | undefined;
  createdAt?: string | undefined;
}

export interface NormalizedPaper {
  id?: number | undefined;
  source: ResearchDatabaseId;
  externalId: string;
  doi: string | null;
  title: string;
  abstract: string | null;
  authors: string[];
  publicationYear: number | null;
  venue: string | null;
  url: string | null;
  pdfUrl: string | null;
  citationCount: number | null;
  openAccess: boolean;
  relevanceScore?: number | undefined;
  databaseQueries?: PaperDatabaseQueryRef[] | undefined;
}

export interface DatabaseSearchResult {
  database: ResearchDatabaseId;
  status: "ok" | "skipped" | "error";
  papers: NormalizedPaper[];
  reason?: string | undefined;
}

export interface AggregatedSearchResponse {
  query: string;
  queryPlan?: {
    usedLlm: boolean;
    intentSummary: string;
    discipline: string;
  } | undefined;
  totalUnique: number;
  cachedCount?: number | undefined;
  papers: NormalizedPaper[];
  sources: Array<{
    database: ResearchDatabaseId;
    status: "ok" | "skipped" | "error";
    count: number;
    reproducibleQuery?: string | undefined;
    reason?: string | undefined;
  }>;
}
