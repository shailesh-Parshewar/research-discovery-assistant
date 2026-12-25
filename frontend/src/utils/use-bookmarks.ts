"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addBookmark,
  fetchBookmarks,
  getBookmarkKey,
  removeBookmark,
  type BookmarkItem,
} from "./bookmark.actions";
import type { NormalizedPaper } from "./search.actions";

const BOOKMARKS_KEY = ["user-bookmarks"] as const;

export function useBookmarks() {
  const queryClient = useQueryClient();

  const { data: bookmarks = [], isLoading } = useQuery<BookmarkItem[]>({
    queryKey: BOOKMARKS_KEY,
    queryFn: fetchBookmarks,
    staleTime: 60 * 1000,
  });

  const addMutation = useMutation({
    mutationFn: addBookmark,
    onSuccess: (created) => {
      queryClient.setQueryData<BookmarkItem[]>(BOOKMARKS_KEY, (prev = []) =>
        prev.some((b) => b.key === created.key) ? prev : [created, ...prev]
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeBookmark,
    onSuccess: (_res, key) => {
      queryClient.setQueryData<BookmarkItem[]>(BOOKMARKS_KEY, (prev = []) =>
        prev.filter((b) => b.key !== key)
      );
    },
  });

  const isBookmarked = (paper: NormalizedPaper) => {
    const key = getBookmarkKey(paper);
    return bookmarks.some((b) => b.key === key);
  };

  const toggleBookmark = async (paper: NormalizedPaper) => {
    const key = getBookmarkKey(paper);
    if (bookmarks.some((b) => b.key === key)) {
      await removeMutation.mutateAsync(key);
      return false;
    }
    await addMutation.mutateAsync(paper);
    return true;
  };

  return {
    bookmarks,
    isLoading,
    isBookmarked,
    toggleBookmark,
    isToggling: addMutation.isPending || removeMutation.isPending,
  };
}
