"use client";

import { useQuery } from "@tanstack/react-query";
import {
  comparePapersByUrl,
  type ComparePapersRequest,
  type PaperComparisonResult,
} from "./paper.actions";

export function paperComparisonQueryKey(params: ComparePapersRequest | null) {
  return [
    "paper-comparison",
    params?.paperAUrl ?? "",
    params?.paperBUrl ?? "",
    params?.focus ?? "",
  ] as const;
}

/**
 * Fetches and caches a paper comparison for the duration of the browser session
 * using only the two paper URLs (and optional focus).
 */
export function usePaperComparison(params: ComparePapersRequest | null) {
  const enabled = Boolean(
    params?.paperAUrl?.trim() && params?.paperBUrl?.trim()
  );

  return useQuery<PaperComparisonResult, Error>({
    queryKey: paperComparisonQueryKey(params),
    queryFn: () => comparePapersByUrl(params!),
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
