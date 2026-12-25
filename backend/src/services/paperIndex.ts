import { Pool } from "pg";
import { embedBatch, toPgVectorLiteral } from "./embeddings";
import type { NormalizedPaper } from "./types";

let sharedPool: Pool | null = null;

function getPgPool(): Pool | null {
  const url = process.env["DATABASE_URL"];
  if (!url) return null;
  if (!sharedPool) {
    sharedPool = new Pool({ connectionString: url });
  }
  return sharedPool;
}

export interface LocalIndexSearchParams {
  query: string;
  embedding: number[] | null;
  searchMode: "semantic" | "keyword";
  limit: number;
  openAccessOnly?: boolean | undefined;
  fromYear?: number | undefined;
  toYear?: number | undefined;
}

interface PaperIndexRow {
  id: number;
  doi: string | null;
  title: string;
  abstract: string | null;
  authors: string[];
  publicationYear: number | null;
  venue: string | null;
  pdfUrl: string | null;
  score: number;
}

function buildPaperDocumentText(paper: NormalizedPaper): string {
  return [paper.title, paper.abstract ?? "", paper.venue ?? ""]
    .filter(Boolean)
    .join("\n");
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "by",
  "for",
  "from",
  "in",
  "into",
  "is",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

export function lexicalOverlapScore(
  query: string,
  documentText: string
): number {
  const queryTokens = Array.from(new Set(tokenizeWords(query)));
  if (queryTokens.length === 0) return 0;

  const docTokenSet = new Set(tokenizeWords(documentText));
  let matches = 0;
  for (const token of queryTokens) {
    if (docTokenSet.has(token)) {
      matches += 1;
    }
  }
  return matches / queryTokens.length;
}

function computePaperRelevanceScore(
  paper: NormalizedPaper,
  paperEmbedding: number[] | null | undefined,
  context: {
    query: string;
    embedding: number[] | null;
    searchMode: "semantic" | "keyword";
  }
): number {
  const lexical = lexicalOverlapScore(
    context.query,
    buildPaperDocumentText(paper)
  );
  const rawScore =
    context.searchMode === "semantic" &&
    context.embedding !== null &&
    paperEmbedding != null
      ? 0.75 * cosineSimilarity(context.embedding, paperEmbedding) +
        0.25 * lexical
      : lexical;

  return Math.max(0, Math.min(100, Math.round(rawScore * 100)));
}

function rowToNormalizedPaper(row: PaperIndexRow): NormalizedPaper {
  const clampedScore = Math.max(0, Math.min(100, Math.round(row.score * 100)));
  return {
    source: "openalex",
    externalId: row.doi ? `doi:${row.doi}` : `db:${row.id}`,
    doi: row.doi,
    title: row.title,
    abstract: row.abstract,
    authors: Array.isArray(row.authors) ? row.authors : [],
    publicationYear: row.publicationYear,
    venue: row.venue,
    url: row.doi ? `https://doi.org/${row.doi}` : row.pdfUrl,
    pdfUrl: row.pdfUrl,
    citationCount: null,
    openAccess: Boolean(row.pdfUrl),
    relevanceScore: clampedScore,
  };
}

/**
 * Searches locally indexed `Paper` rows using PostgreSQL `contentFts` (tsvector)
 * and `embedding` (pgvector cosine similarity) before calling external APIs.
 */
export async function searchIndexedPapers(
  params: LocalIndexSearchParams
): Promise<NormalizedPaper[]> {
  const pool = getPgPool();
  if (!pool) {
    return [];
  }

  try {
    const values: unknown[] = [params.query];
    const conditions: string[] = [];

    if (params.fromYear !== undefined) {
      values.push(params.fromYear);
      conditions.push(`"publicationYear" >= $${values.length}`);
    }
    if (params.toYear !== undefined) {
      values.push(params.toYear);
      conditions.push(`"publicationYear" <= $${values.length}`);
    }
    if (params.openAccessOnly) {
      conditions.push(`"pdfUrl" IS NOT NULL`);
    }

    const useVector =
      params.searchMode === "semantic" && params.embedding !== null;

    let sqlText: string;
    if (useVector && params.embedding) {
      values.push(toPgVectorLiteral(params.embedding));
      const vecParam = `$${values.length}::vector(1024)`;
      values.push(params.limit);
      const limitParam = `$${values.length}`;

      const whereExtra =
        conditions.length > 0 ? `AND ${conditions.join(" AND ")}` : "";

      sqlText = `
        SELECT
          "id", "doi", "title", "abstract", "authors", "publicationYear", "venue", "pdfUrl",
          (
            0.75 * COALESCE(1 - ("embedding" <=> ${vecParam}), 0) +
            0.25 * LEAST(1.0, COALESCE(ts_rank("contentFts", plainto_tsquery('english', $1)), 0))
          ) AS "score"
        FROM "public"."Paper"
        WHERE ("embedding" IS NOT NULL OR "contentFts" @@ plainto_tsquery('english', $1))
        ${whereExtra}
        ORDER BY "score" DESC
        LIMIT ${limitParam}
      `;
    } else {
      values.push(params.limit);
      const limitParam = `$${values.length}`;
      const whereExtra =
        conditions.length > 0 ? `AND ${conditions.join(" AND ")}` : "";

      sqlText = `
        SELECT
          "id", "doi", "title", "abstract", "authors", "publicationYear", "venue", "pdfUrl",
          LEAST(1.0, ts_rank("contentFts", plainto_tsquery('english', $1))) AS "score"
        FROM "public"."Paper"
        WHERE "contentFts" @@ plainto_tsquery('english', $1)
        ${whereExtra}
        ORDER BY "score" DESC
        LIMIT ${limitParam}
      `;
    }

    const result = await pool.query<PaperIndexRow>(sqlText, values);

    const minThreshold = useVector ? 0.45 : 0.05;
    return result.rows
      .filter((row: PaperIndexRow) => Number(row.score) >= minThreshold)
      .map(rowToNormalizedPaper);
  } catch (error) {
    console.log("Local paper index search skipped:", error);
    return [];
  }
}

async function upsertPaperRows(
  pool: Pool,
  papers: NormalizedPaper[],
  embeddings: Array<number[] | null>
): Promise<number> {
  let indexedCount = 0;
  for (let i = 0; i < papers.length; i += 1) {
    const paper = papers[i];
    if (!paper || !paper.title.trim()) continue;

    const vec = embeddings[i];
    const vecLiteral = vec ? toPgVectorLiteral(vec) : null;
    const pdfUrl = paper.pdfUrl ?? paper.url ?? null;

    if (paper.doi) {
      await pool.query(
        `
          INSERT INTO "public"."Paper"
            ("doi", "title", "abstract", "authors", "publicationYear", "venue", "pdfUrl", "contentFts", "embedding")
          VALUES
            ($1, $2, $3, $4::text[], $5, $6, $7,
             to_tsvector('english', coalesce($2, '') || ' ' || coalesce($3, '')),
             $8::vector(1024))
          ON CONFLICT ("doi") DO UPDATE SET
            "contentFts" = EXCLUDED."contentFts",
            "embedding" = COALESCE(EXCLUDED."embedding", "public"."Paper"."embedding"),
            "pdfUrl" = COALESCE("public"."Paper"."pdfUrl", EXCLUDED."pdfUrl")
        `,
        [
          paper.doi,
          paper.title,
          paper.abstract,
          paper.authors,
          paper.publicationYear,
          paper.venue,
          pdfUrl,
          vecLiteral,
        ]
      );
    } else {
      await pool.query(
        `
          INSERT INTO "public"."Paper"
            ("title", "abstract", "authors", "publicationYear", "venue", "pdfUrl", "contentFts", "embedding")
          SELECT
            $1, $2, $3::text[], $4, $5, $6,
            to_tsvector('english', coalesce($1, '') || ' ' || coalesce($2, '')),
            $7::vector(1024)
          WHERE NOT EXISTS (
            SELECT 1 FROM "public"."Paper" WHERE "title" = $1
          )
        `,
        [
          paper.title,
          paper.abstract,
          paper.authors,
          paper.publicationYear,
          paper.venue,
          pdfUrl,
          vecLiteral,
        ]
      );
    }
    indexedCount += 1;
  }

  return indexedCount;
}

/**
 * Stores fetched papers in `Paper` and populates `contentFts` and `embedding`
 * (vector(1024)) for future local hybrid searches.
 */
export async function indexPapersInDb(
  papers: NormalizedPaper[]
): Promise<number> {
  const pool = getPgPool();
  if (papers.length === 0 || !pool) {
    return 0;
  }

  try {
    const toIndex = papers.slice(0, 25);
    const embeddings = await embedBatch(toIndex.map(buildPaperDocumentText));
    return await upsertPaperRows(pool, toIndex, embeddings);
  } catch (error) {
    console.log("Paper indexing skipped:", error);
    return 0;
  }
}

/**
 * Indexes fetched external papers into PostgreSQL and attaches a consistent
 * 0-100 `relevanceScore` to every paper for the active search query.
 */
export async function indexAndScorePapers(
  papers: NormalizedPaper[],
  context: {
    query: string;
    embedding: number[] | null;
    searchMode: "semantic" | "keyword";
  }
): Promise<NormalizedPaper[]> {
  if (papers.length === 0) {
    return [];
  }

  const toIndex = papers.slice(0, 25);
  let embeddings: Array<number[] | null> = [];
  try {
    embeddings = await embedBatch(toIndex.map(buildPaperDocumentText));
  } catch (error) {
    console.log("Batch embedding for scoring skipped:", error);
    embeddings = [];
  }

  const pool = getPgPool();
  if (pool) {
    try {
      await upsertPaperRows(pool, toIndex, embeddings);
    } catch (error) {
      console.log("Paper indexing skipped:", error);
    }
  }

  return papers.map((paper, idx) => ({
    ...paper,
    relevanceScore: computePaperRelevanceScore(
      paper,
      idx < toIndex.length ? embeddings[idx] : null,
      context
    ),
  }));
}
