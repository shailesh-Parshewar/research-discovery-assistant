import type { NormalizedPaper } from "./search.actions";

const ACTIVE_PAPER_VIEW_KEY = "scholarstream:active-paper-view";

export function saveActivePaperForView(paper: NormalizedPaper): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ACTIVE_PAPER_VIEW_KEY, JSON.stringify(paper));
  } catch {
    // Ignore storage quota errors
  }
}

export function readActivePaperForView(): NormalizedPaper | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_PAPER_VIEW_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as NormalizedPaper;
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
