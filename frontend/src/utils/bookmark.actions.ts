import type { NormalizedPaper } from "./search.actions";

export type BookmarkItem = {
  key: string;
  title: string;
  url: string | null;
  pdfUrl: string | null;
  doi: string | null;
  authors: string[];
  publicationYear: number | null;
  venue: string | null;
  source: string;
  createdAt: string;
};

const STORAGE_KEY = "scholarstream:bookmarks";

export function getBookmarkKey(paper: Pick<NormalizedPaper, "source" | "externalId" | "url" | "title">): string {
  if (paper.source && paper.externalId) {
    return `${paper.source}:${paper.externalId}`;
  }
  return paper.url || paper.title;
}

function readLocalBookmarks(): BookmarkItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BookmarkItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBookmarks(items: BookmarkItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchBookmarks(): Promise<BookmarkItem[]> {
  try {
    const res = await fetch("/api/bookmarks", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (res.ok) {
      const payload = (await res.json()) as { data?: BookmarkItem[] };
      if (Array.isArray(payload.data)) {
        writeLocalBookmarks(payload.data);
        return payload.data;
      }
    }
  } catch {
    // Fall back to local session bookmarks
  }
  return readLocalBookmarks();
}

export async function addBookmark(paper: NormalizedPaper): Promise<BookmarkItem> {
  const item: BookmarkItem = {
    key: getBookmarkKey(paper),
    title: paper.title,
    url: paper.url,
    pdfUrl: paper.pdfUrl,
    doi: paper.doi,
    authors: paper.authors,
    publicationYear: paper.publicationYear,
    venue: paper.venue,
    source: paper.source,
    createdAt: new Date().toISOString(),
  };

  const current = readLocalBookmarks();
  if (!current.some((b) => b.key === item.key)) {
    writeLocalBookmarks([item, ...current]);
  }

  try {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(item),
    });
  } catch {
    // Local fallback already persisted
  }

  return item;
}

export async function removeBookmark(key: string): Promise<void> {
  const current = readLocalBookmarks();
  writeLocalBookmarks(current.filter((b) => b.key !== key));

  try {
    await fetch(`/api/bookmarks/${encodeURIComponent(key)}`, {
      method: "DELETE",
      credentials: "include",
    });
  } catch {
    // Local fallback already updated
  }
}
