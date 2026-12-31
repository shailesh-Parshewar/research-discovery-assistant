"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  comparePapersByUrl,
  type ComparePapersRequest,
  type PaperComparisonResult,
} from "./paper.actions";

const COMPARISON_STORAGE_KEY = "scholarstream:paper-comparison-cache";

type PersistedComparisonMap = Record<string, PaperComparisonResult>;

function storageEntryKey(params: ComparePapersRequest): string {
  return `${params.paperAUrl.trim()}::${params.paperBUrl.trim()}::${params.focus?.trim() ?? ""}`;
}

function readPersistedComparison(
  params: ComparePapersRequest | null
): PaperComparisonResult | undefined {
  if (typeof window === "undefined" || !params) return undefined;
  try {
    const raw = window.sessionStorage.getItem(COMPARISON_STORAGE_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as PersistedComparisonMap;
    return map[storageEntryKey(params)];
  } catch {
    return undefined;
  }
}

function writePersistedComparison(
  params: ComparePapersRequest,
  result: PaperComparisonResult
) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(COMPARISON_STORAGE_KEY);
    const map: PersistedComparisonMap = raw
      ? (JSON.parse(raw) as PersistedComparisonMap)
      : {};
    map[storageEntryKey(params)] = result;
    window.sessionStorage.setItem(COMPARISON_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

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
 * (including across page refreshes via sessionStorage) using only the two paper URLs.
 */
export function usePaperComparison(params: ComparePapersRequest | null) {
  const queryClient = useQueryClient();
  const enabled = Boolean(
    params?.paperAUrl?.trim() && params?.paperBUrl?.trim()
  );

  useEffect(() => {
    if (!enabled || !params) return;
    const key = paperComparisonQueryKey(params);
    const existing = queryClient.getQueryData<PaperComparisonResult>(key);
    if (existing) return;

    const persisted = readPersistedComparison(params);
    if (persisted) {
      queryClient.setQueryData(key, persisted);
    }
  }, [enabled, params, queryClient]);

  return useQuery<PaperComparisonResult, Error>({
    queryKey: paperComparisonQueryKey(params),
    queryFn: async () => {
      const persisted = readPersistedComparison(params);
      if (persisted) return persisted;
      const result = await comparePapersByUrl(params!);
      writePersistedComparison(params!, result);
      return result;
    },
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
