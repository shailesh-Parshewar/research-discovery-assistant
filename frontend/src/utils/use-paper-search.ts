"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  searchPapersApi,
  type AggregatedSearchResponse,
  type SearchPapersParams,
} from "./search.actions";

const ACTIVE_SEARCH_PARAMS_KEY = ["paper-search-active-params"] as const;

export function paperSearchResultKey(params: SearchPapersParams | null) {
  return ["paper-search-results", params] as const;
}

/**
 * Shared TanStack Query hook that coordinates the active search parameters
 * and cached search results between the top-bar search input and `/search`.
 */
export function usePaperSearch() {
  const queryClient = useQueryClient();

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
    queryFn: () => searchPapersApi(activeParams!),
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
  };

  const clearSearch = () => {
    queryClient.setQueryData(ACTIVE_SEARCH_PARAMS_KEY, null);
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
