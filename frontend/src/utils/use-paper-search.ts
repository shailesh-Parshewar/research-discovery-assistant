"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  searchPapersApi,
  type AggregatedSearchResponse,
  type SearchPapersParams,
} from "./search.actions";

const ACTIVE_SEARCH_PARAMS_KEY = ["paper-search-active-params"] as const;
const SEARCH_STORAGE_KEY = "scholarstream:paper-search-cache";
const SEARCH_WORKSPACE_SCOPE_KEY = "scholarstream:active-search-workspace";

export function getActiveSearchWorkspaceId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SEARCH_WORKSPACE_SCOPE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setActiveSearchWorkspaceId(workspaceId: number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (workspaceId && Number.isInteger(workspaceId) && workspaceId > 0) {
      window.sessionStorage.setItem(
        SEARCH_WORKSPACE_SCOPE_KEY,
        String(workspaceId)
      );
    } else {
      window.sessionStorage.removeItem(SEARCH_WORKSPACE_SCOPE_KEY);
    }
    window.dispatchEvent(
      new CustomEvent("scholarstream:search-workspace-changed", {
        detail: { workspaceId: workspaceId ?? null },
      })
    );
  } catch {
    // Ignore storage quota or serialization errors
  }
}

type PersistedSearchCache = {
  params: SearchPapersParams;
  data?: AggregatedSearchResponse;
};

function readPersistedSearch(): PersistedSearchCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SEARCH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSearchCache;
  } catch {
    return null;
  }
}

function writePersistedSearch(cache: PersistedSearchCache | null) {
  if (typeof window === "undefined") return;
  try {
    if (!cache) {
      window.sessionStorage.removeItem(SEARCH_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(SEARCH_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function paperSearchResultKey(params: SearchPapersParams | null) {
  return ["paper-search-results", params] as const;
}

/**
 * Shared TanStack Query hook that coordinates the active search parameters
 * and cached search results between the top-bar search input and `/search`,
 * persisted in sessionStorage across page refreshes.
 */
export function usePaperSearch() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const existing = queryClient.getQueryData<SearchPapersParams | null>(
      ACTIVE_SEARCH_PARAMS_KEY
    );
    if (existing) return;

    const persisted = readPersistedSearch();
    if (!persisted?.params?.query) return;

    queryClient.setQueryData(ACTIVE_SEARCH_PARAMS_KEY, persisted.params);
    if (persisted.data) {
      queryClient.setQueryData(
        paperSearchResultKey(persisted.params),
        persisted.data
      );
    }
  }, [queryClient]);

  const { data: activeParams = null } = useQuery<SearchPapersParams | null>({
    queryKey: ACTIVE_SEARCH_PARAMS_KEY,
    queryFn: () =>
      queryClient.getQueryData<SearchPapersParams | null>(
        ACTIVE_SEARCH_PARAMS_KEY
      ) ?? null,
    initialData: null,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const resultsQuery = useQuery<AggregatedSearchResponse, Error>({
    queryKey: paperSearchResultKey(activeParams),
    queryFn: async () => {
      const result = await searchPapersApi(activeParams!);
      writePersistedSearch({ params: activeParams!, data: result });
      return result;
    },
    enabled: Boolean(activeParams?.query?.trim()),
    staleTime: 5 * 60 * 1000,
  });

  const submitSearch = (params: SearchPapersParams) => {
    const trimmed = params.query.trim();
    if (!trimmed) return;
    const normalized: SearchPapersParams = {
      ...params,
      query: trimmed,
    };
    queryClient.setQueryData(ACTIVE_SEARCH_PARAMS_KEY, normalized);
    const cached = queryClient.getQueryData<AggregatedSearchResponse>(
      paperSearchResultKey(normalized)
    );
    writePersistedSearch({ params: normalized, ...(cached ? { data: cached } : {}) });
  };

  const clearSearch = () => {
    queryClient.setQueryData(ACTIVE_SEARCH_PARAMS_KEY, null);
    writePersistedSearch(null);
  };

  return {
    activeParams,
    submitSearch,
    clearSearch,
    data: resultsQuery.data,
    error: resultsQuery.error,
    isLoading: resultsQuery.isLoading,
    isFetching: resultsQuery.isFetching,
    refetch: resultsQuery.refetch,
  };
}
