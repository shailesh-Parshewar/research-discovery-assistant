import type { searchPapersSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { embedText } from "../services/embeddings";
import {
  getDatabaseQueriesForPaperIds,
  getDatabaseQueriesForSearchHistoryIds,
  indexAndScorePapers,
  savePaperDatabaseQueries,
  searchIndexedPapers,
} from "../services/paperIndex";
import { planResearchQueries } from "../services/queryPlanner";
import { searchAllDatabases } from "../services/searchAggregator";
import type {
  AggregatedSearchResponse,
  NormalizedPaper,
  PaperDatabaseQueryRef,
  ResearchDatabaseId,
} from "../services/types";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import {
  createSearchHistory,
  getSearchHistoryForUser,
  getWorkspaceMembership,
  Workspace,
} from "./db.utils";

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

function mergeDatabaseQueryRefs(
  ...lists: Array<PaperDatabaseQueryRef[] | undefined>
): PaperDatabaseQueryRef[] | undefined {
  const seen = new Set<string>();
  const merged: PaperDatabaseQueryRef[] = [];

  for (const list of lists) {
    if (!list) continue;
    for (const item of list) {
      const key = `${item.database}::${item.query.trim().toLowerCase()}::${item.originalQuery ?? ""}::${item.workspaceId ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }

  return merged.length > 0 ? merged : undefined;
}

function mergeSearchPapers(
  localPapers: NormalizedPaper[],
  externalPapers: NormalizedPaper[]
): NormalizedPaper[] {
  const seen = new Map<string, NormalizedPaper>();
  const merged: NormalizedPaper[] = [];

  for (const paper of [...localPapers, ...externalPapers]) {
    const keys = paperDedupKeys(paper);
    const existing = keys.map((k) => seen.get(k)).find(Boolean);
    if (existing) {
      const mergedQueries = mergeDatabaseQueryRefs(
        existing.databaseQueries,
        paper.databaseQueries
      );
      if (mergedQueries) {
        existing.databaseQueries = mergedQueries;
      }
      if (existing.id === undefined && paper.id !== undefined) {
        existing.id = paper.id;
      }
      continue;
    }
    const clone: NormalizedPaper = { ...paper };
    for (const key of keys) {
      seen.set(key, clone);
    }
    merged.push(clone);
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
  databaseQueries?: Array<{ database: string; query: string }> | undefined;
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
  if (params.databaseQueries && params.databaseQueries.length > 0) {
    filters["databaseQueries"] = params.databaseQueries;
  }
  return Object.keys(filters).length > 0 ? filters : null;
}

function summarizeExecutedQueriesFromSources(
  sources: AggregatedSearchResponse["sources"]
): Array<{ database: ResearchDatabaseId; query: string }> {
  const seen = new Set<string>();
  const list: Array<{ database: ResearchDatabaseId; query: string }> = [];
  for (const src of sources) {
    if (src.status !== "ok" || !src.reproducibleQuery?.trim()) continue;
    const key = `${src.database}::${src.reproducibleQuery.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      database: src.database,
      query: src.reproducibleQuery.trim(),
    });
  }
  return list;
}

function synthesizeSourcesFromPapers(
  papers: NormalizedPaper[]
): AggregatedSearchResponse["sources"] {
  const grouped = new Map<
    string,
    { database: ResearchDatabaseId; query: string; count: number }
  >();

  for (const paper of papers) {
    const perPaperSeen = new Set<string>();
    for (const ref of paper.databaseQueries ?? []) {
      const key = `${ref.database}::${ref.query.trim().toLowerCase()}`;
      if (perPaperSeen.has(key)) continue;
      perPaperSeen.add(key);
      const existing = grouped.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        grouped.set(key, {
          database: ref.database,
          query: ref.query,
          count: 1,
        });
      }
    }
  }

  return Array.from(grouped.values()).map((entry) => ({
    database: entry.database,
    status: "ok" as const,
    count: entry.count,
    reproducibleQuery: entry.query,
  }));
}

async function hydratePapersWithSavedQueries(
  papers: NormalizedPaper[],
  workspaceId?: number
): Promise<NormalizedPaper[]> {
  const paperIds = papers
    .map((p) => p.id)
    .filter((id): id is number => typeof id === "number" && id > 0);
  if (paperIds.length === 0) {
    return papers;
  }

  const savedByPaperId = await getDatabaseQueriesForPaperIds(
    paperIds,
    workspaceId
  );

  return papers.map((paper) => {
    const saved =
      typeof paper.id === "number" ? savedByPaperId.get(paper.id) : undefined;
    const mergedQueries = mergeDatabaseQueryRefs(paper.databaseQueries, saved);
    return mergedQueries ? { ...paper, databaseQueries: mergedQueries } : paper;
  });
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
      workspaceId,
    } = req.body;

    if (workspaceId !== undefined) {
      const membership = await getWorkspaceMembership(workspaceId, user.userId);
      if (!membership) {
        return res
          .status(403)
          .json({ error: "You do not have access to this workspace." });
      }
    }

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
      const sliced = await hydratePapersWithSavedQueries(
        cachedPapers.slice(0, effectiveLimit),
        workspaceId
      );
      const cachedSources = synthesizeSourcesFromPapers(sliced);
      const cachedDbQueries = summarizeExecutedQueriesFromSources(cachedSources);
      const result: AggregatedSearchResponse = {
        query,
        totalUnique: sliced.length,
        cachedCount: sliced.length,
        papers: sliced,
        sources: cachedSources,
      };

      await createSearchHistory({
        userId: user.userId,
        ...(workspaceId !== undefined ? { workspaceId } : {}),
        queryText: query,
        filtersJson: buildSearchFilters({
          databases,
          limit,
          openAccessOnly,
          fromYear,
          toYear,
          searchMode,
          databaseQueries: cachedDbQueries,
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

    const executedDbQueries = summarizeExecutedQueriesFromSources(
      externalResult.sources
    );

    const historyRow = await createSearchHistory({
      userId: user.userId,
      ...(workspaceId !== undefined ? { workspaceId } : {}),
      queryText: query,
      filtersJson: buildSearchFilters({
        databases,
        limit,
        openAccessOnly: effectiveOpenAccessOnly,
        fromYear: effectiveFromYear,
        toYear: effectiveToYear,
        searchMode,
        databaseQueries: executedDbQueries,
      }),
      resultCount: mergeSearchPapers(cachedPapers, scoredExternalPapers).length,
    });

    await savePaperDatabaseQueries({
      searchHistoryId: historyRow?.id ?? null,
      papers: scoredExternalPapers,
    });

    const workspaceRecord =
      workspaceId !== undefined
        ? await Workspace.whereUnique({ id: workspaceId }).first()
        : null;

    const annotatedExternal = scoredExternalPapers.map((paper) => {
      if (!paper.databaseQueries || paper.databaseQueries.length === 0) {
        return paper;
      }
      return {
        ...paper,
        databaseQueries: paper.databaseQueries.map((ref) => ({
          ...ref,
          originalQuery: ref.originalQuery ?? query,
          ...(workspaceId !== undefined ? { workspaceId } : {}),
          ...(workspaceRecord?.name ? { workspaceName: workspaceRecord.name } : {}),
        })),
      };
    });

    const mergedPapers = await hydratePapersWithSavedQueries(
      mergeSearchPapers(cachedPapers, annotatedExternal).sort(
        (a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0)
      ),
      workspaceId
    );

    const result: AggregatedSearchResponse = {
      ...externalResult,
      totalUnique: mergedPapers.length,
      cachedCount: cachedPapers.length,
      papers: mergedPapers,
    };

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

    const rawWorkspaceId = req.query["workspaceId"];
    const workspaceId =
      typeof rawWorkspaceId === "string" && rawWorkspaceId.trim()
        ? Number(rawWorkspaceId)
        : undefined;

    if (
      workspaceId !== undefined &&
      (!Number.isInteger(workspaceId) || workspaceId <= 0)
    ) {
      return res.status(400).json({ error: "Invalid workspaceId parameter." });
    }

    if (workspaceId !== undefined) {
      const membership = await getWorkspaceMembership(workspaceId, user.userId);
      if (!membership) {
        return res
          .status(403)
          .json({ error: "You do not have access to this workspace." });
      }
    }

    const history = await getSearchHistoryForUser(
      user.userId,
      limit,
      workspaceId
    );

    const historyIds = history.map((h) => h.id);
    const dbQueriesByHistoryId =
      await getDatabaseQueriesForSearchHistoryIds(historyIds);

    const workspaceIds = Array.from(
      new Set(
        history
          .map((h) => h.workspaceId)
          .filter((id): id is number => typeof id === "number" && id > 0)
      )
    );
    const workspaceNames = new Map<number, string>();
    await Promise.all(
      workspaceIds.map(async (wsId) => {
        try {
          const ws = await Workspace.whereUnique({ id: wsId }).first();
          if (ws?.name) workspaceNames.set(wsId, ws.name);
        } catch {
          // Skip optional workspace name lookup failure
        }
      })
    );

    const enriched = history.map((item) => {
      const filters = item.filtersJson as {
        databaseQueries?: Array<{ database: ResearchDatabaseId; query: string }>;
      } | null;
      const fromFilters = Array.isArray(filters?.databaseQueries)
        ? filters.databaseQueries
        : [];
      const fromTable = dbQueriesByHistoryId.get(item.id) ?? [];

      const seen = new Set<string>();
      const databaseQueries: Array<{
        database: ResearchDatabaseId;
        query: string;
      }> = [];
      for (const entry of [...fromTable, ...fromFilters]) {
        const key = `${entry.database}::${entry.query.trim().toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        databaseQueries.push({
          database: entry.database,
          query: entry.query,
        });
      }

      return {
        ...item,
        workspaceName:
          typeof item.workspaceId === "number"
            ? (workspaceNames.get(item.workspaceId) ?? null)
            : null,
        databaseQueries,
      };
    });

    return res.status(200).json({ message: "ok", data: enriched });
  } catch (error) {
    console.log("Error (getSearchHistory):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
