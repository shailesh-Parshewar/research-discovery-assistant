import type { NormalizedPaper } from "./search.actions";

const ACTIVE_PAPER_VIEW_KEY = "scholarstream:active-paper-view";

export type PaperViewSource = "search" | "collections" | "workspace";

export type ActivePaperViewState = {
  paper: NormalizedPaper;
  sourcePage?: PaperViewSource;
  query?: string;
};

export function saveActivePaperForView(
  paper: NormalizedPaper,
  context?: { sourcePage?: PaperViewSource; query?: string }
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: ActivePaperViewState = {
      paper,
      ...(context?.sourcePage ? { sourcePage: context.sourcePage } : {}),
      ...(context?.query?.trim() ? { query: context.query.trim() } : {}),
    };
    window.sessionStorage.setItem(
      ACTIVE_PAPER_VIEW_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function readActivePaperForView(): ActivePaperViewState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_PAPER_VIEW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActivePaperViewState | NormalizedPaper;
    if ("paper" in parsed && parsed.paper) {
      return parsed;
    }
    return { paper: parsed as NormalizedPaper };
  } catch {
    return null;
  }
}

export async function lookupPaperApi(params: {
  id?: number | null;
  doi?: string | null;
}): Promise<NormalizedPaper | null> {
  const search = new URLSearchParams();
  if (typeof params.id === "number" && params.id > 0) {
    search.set("id", String(params.id));
  } else if (params.doi?.trim()) {
    search.set("doi", params.doi.trim());
  } else {
    return null;
  }

  try {
    const res = await fetch(`/api/papers/lookup?${search.toString()}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const payload = (await res.json().catch(() => null)) as {
      data?: NormalizedPaper;
    } | null;
    return payload?.data ?? null;
  } catch {
    return null;
  }
}

export type PaperRelevanceExplanation = {
  summary: string;
  keyPoints: string[];
  probedSource: string;
  usedLlm: boolean;
  cached?: boolean;
};

export async function fetchPaperRelevanceApi(params: {
  query: string;
  doi?: string | null;
  title: string;
  abstract?: string | null;
  venue?: string | null;
  url?: string | null;
  pdfUrl?: string | null;
}): Promise<PaperRelevanceExplanation> {
  const res = await fetch("/api/papers/relevance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(params),
  });

  const payload = (await res.json().catch(() => null)) as {
    data?: PaperRelevanceExplanation;
    error?: string;
  } | null;

  if (!res.ok || !payload?.data) {
    throw new Error(
      payload?.error || "Unable to analyze paper relevance right now."
    );
  }

  return payload.data;
}
