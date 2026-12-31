import { cookies } from "next/headers";
import type { BookmarkItem } from "./bookmark.actions";
import type { NotificationItem } from "./notification.actions";
import type { SearchHistoryItem } from "./search.actions";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:5000";

async function fetchAuthedArray<T>(path: string): Promise<T[]> {
  try {
    const cookieStore = await cookies();
    const res = await fetch(`${backendUrl}${path}`, {
      headers: {
        cookie: cookieStore.toString(),
      },
      cache: "no-store",
    });

    if (!res.ok) return [];
    const payload = (await res.json().catch(() => null)) as {
      data?: T[];
    } | null;
    return Array.isArray(payload?.data) ? payload.data : [];
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return [];
    }
    console.log(`dev-error (${path}):`, error);
    return [];
  }
}

export async function getDashboardData(): Promise<{
  bookmarks: BookmarkItem[];
  searchHistory: SearchHistoryItem[];
  notifications: NotificationItem[];
}> {
  const [bookmarks, searchHistory, notifications] = await Promise.all([
    fetchAuthedArray<BookmarkItem>("/bookmarks"),
    fetchAuthedArray<SearchHistoryItem>("/search/history?limit=25"),
    fetchAuthedArray<NotificationItem>("/notifications"),
  ]);

  return { bookmarks, searchHistory, notifications };
}
