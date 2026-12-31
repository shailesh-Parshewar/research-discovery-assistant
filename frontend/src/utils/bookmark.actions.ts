export type BookmarkPaperInput = {
  externalId: string;
  title: string;
  url?: string | null;
  pdfUrl?: string | null;
  doi?: string | null;
  authors?: string[];
  publicationYear?: number | null;
  venue?: string | null;
  abstract?: string | null;
};

export type BookmarkItem = BookmarkPaperInput & {
  id?: number;
  createdAt?: string;
};

/**
 * Fetches the user's bookmarked papers from `GET /api/bookmarks`.
 */
export async function fetchBookmarks(): Promise<BookmarkItem[]> {
  try {
    const res = await fetch("/api/bookmarks", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = (await res.json().catch(() => null)) as {
      data?: BookmarkItem[];
    } | null;
    return Array.isArray(payload?.data) ? payload.data : [];
  } catch {
    return [];
  }
}

/**
 * Toggles a paper bookmark via `POST /api/bookmarks` or `DELETE /api/bookmarks`.
 */
export async function toggleBookmarkApi(
  paper: BookmarkPaperInput,
  currentlyBookmarked: boolean
): Promise<{ ok: boolean }> {
  try {
    const res = await fetch("/api/bookmarks", {
      method: currentlyBookmarked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(paper),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
