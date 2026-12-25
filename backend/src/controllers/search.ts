import type { searchPapersSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { embedText } from "../services/embeddings";
import {
  indexAndScorePapers,
  searchIndexedPapers,
} from "../services/paperIndex";
import { planResearchQueries } from "../services/queryPlanner";
import { searchAllDatabases } from "../services/searchAggregator";
import type {
  AggregatedSearchResponse,
  NormalizedPaper,
} from "../services/types";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import { createSearchHistory, getSearchHistoryForUser } from "./db.utils";

const DEFAULT_LIMIT_PER_DATABASE = 10;

function paperDedupKeys(paper: NormalizedPaper): string[] {
  const keys: string[] = [];
  if (paper.doi) {
    keys.push(`doi:${paper.doi.toLowerCase().trim()}`);
  }
  const normTitle = paper.title.toLowerCase().trim();
  if (normTitle) {
    keys.push(`title:${normTitle}`);
  }
  return keys;
}

function mergeSearchPapers(
  localPapers: NormalizedPaper[],
  externalPapers: NormalizedPaper[]
): NormalizedPaper[] {
  const seen = new Set<string>();
  const merged: NormalizedPaper[] = [];

  for (const paper of [...localPapers, ...externalPapers]) {
    const keys = paperDedupKeys(paper);
    if (keys.some((key) => seen.has(key))) {
      continue;
    }
    for (const key of keys) {
      seen.add(key);
    }
    merged.push(paper);
  }

  return merged;
}

function buildSearchFilters(params: {
  databases?: string[] | undefined;
  limit?: number | undefined;
  openAccessOnly?: boolean | undefined;
  fromYear?: number | undefined;
  toYear?: number | undefined;
  searchMode?: "semantic" | "keyword" | undefined;
}): Record<string, unknown> | null {
  const filters: Record<string, unknown> = {};
  if (params.databases !== undefined) filters["databases"] = params.databases;
  if (params.limit !== undefined) filters["limit"] = params.limit;
  if (params.openAccessOnly !== undefined) {
    filters["openAccessOnly"] = params.openAccessOnly;
  }
  if (params.fromYear !== undefined) filters["fromYear"] = params.fromYear;
  if (params.toYear !== undefined) filters["toYear"] = params.toYear;
  if (params.searchMode !== undefined) filters["searchMode"] = params.searchMode;
  return Object.keys(filters).length > 0 ? filters : null;
}

export const search: AuthenticatedValidatedRequestHandler<
  typeof searchPapersSchema
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const {
      query,
      databases,
      limit,
      openAccessOnly,
      fromYear,
      toYear,
      searchMode,
    } = req.body;

    const effectiveLimit = limit ?? DEFAULT_LIMIT_PER_DATABASE;
    const effectiveMode = searchMode ?? "semantic";

    const queryEmbedding =
      effectiveMode === "keyword" ? null : await embedText(query);

    const cachedPapers = await searchIndexedPapers({
      query,
      embedding: queryEmbedding,
      searchMode: effectiveMode,
      limit: effectiveLimit,
      ...(openAccessOnly !== undefined ? { openAccessOnly } : {}),
      ...(fromYear !== undefined ? { fromYear } : {}),
      ...(toYear !== undefined ? { toYear } : {}),
    });

    if (cachedPapers.length >= effectiveLimit) {
      const sliced = cachedPapers.slice(0, effectiveLimit);
      const result: AggregatedSearchResponse = {
        query,
        totalUnique: sliced.length,
        cachedCount: sliced.length,
        papers: sliced,
        sources: [],
      };

      await createSearchHistory({
        userId: user.userId,
        queryText: query,
        filtersJson: buildSearchFilters({
          databases,
          limit,
          openAccessOnly,
          fromYear,
          toYear,
          searchMode,
        }),
        resultCount: result.totalUnique,
      });

      return res.status(200).json({
        message: "ok",
        data: result,
      });
    }

    const queryPlan =
      effectiveMode === "keyword"
        ? undefined
        : await planResearchQueries(query, databases);

    const effectiveOpenAccessOnly =
      openAccessOnly ?? queryPlan?.extractedFilters.openAccessOnly;
    let effectiveFromYear = fromYear ?? queryPlan?.extractedFilters.fromYear;
    let effectiveToYear = toYear ?? queryPlan?.extractedFilters.toYear;

    if (
      effectiveFromYear !== undefined &&
      effectiveToYear !== undefined &&
      effectiveFromYear > effectiveToYear
    ) {
      effectiveFromYear = fromYear;
      effectiveToYear = toYear;
    }

    const externalResult = await searchAllDatabases(
      {
        query,
        limit: effectiveLimit,
        openAccessOnly: effectiveOpenAccessOnly,
        fromYear: effectiveFromYear,
        toYear: effectiveToYear,
      },
      databases,
      queryPlan
    );

    const scoredExternalPapers = await indexAndScorePapers(
      externalResult.papers,
      {
        query,
        embedding: queryEmbedding,
        searchMode: effectiveMode,
      }
    );

    const mergedPapers = mergeSearchPapers(
      cachedPapers,
      scoredExternalPapers
    ).sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0));
    const result: AggregatedSearchResponse = {
      ...externalResult,
      totalUnique: mergedPapers.length,
      cachedCount: cachedPapers.length,
      papers: mergedPapers,
    };

    await createSearchHistory({
      userId: user.userId,
      queryText: query,
      filtersJson: buildSearchFilters({
        databases,
        limit,
        openAccessOnly: effectiveOpenAccessOnly,
        fromYear: effectiveFromYear,
        toYear: effectiveToYear,
        searchMode,
      }),
      resultCount: result.totalUnique,
    });

    return res.status(200).json({
      message: "ok",
      data: result,
    });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const getSearchHistory: AuthenticatedRequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;
    const rawLimit = Number(req.query["limit"]);
    const limit =
      Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100
        ? rawLimit
        : 25;

    const history = await getSearchHistoryForUser(user.userId, limit);
    return res.status(200).json({ message: "ok", data: history });
  } catch (error) {
    console.log("Error (getSearchHistory):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
