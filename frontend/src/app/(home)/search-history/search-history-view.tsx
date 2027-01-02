"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import {
  deleteSearchHistoryApi,
  fetchSearchHistoryApi,
  type ResearchDatabaseId,
  type SearchHistoryItem,
} from "@/utils/search.actions";
import { usePaperSearch } from "@/utils/use-paper-search";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  LuArrowRight,
  LuClock,
  LuCopy,
  LuDatabase,
  LuHistory,
  LuLock,
  LuSearch,
  LuSparkles,
  LuTrash2,
  LuX,
} from "react-icons/lu";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SearchHistoryView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { submitSearch } = usePaperSearch();
  const [filterText, setFilterText] = useState("");
  const [selectedItem, setSelectedItem] = useState<SearchHistoryItem | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const historyQuery = useQuery<SearchHistoryItem[], Error>({
    queryKey: ["search-history"],
    queryFn: () => fetchSearchHistoryApi(50),
    staleTime: 30 * 1000,
  });

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedItem(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem]);

  const filteredItems = useMemo(() => {
    const items = historyQuery.data ?? [];
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.queryText.toLowerCase().includes(q));
  }, [historyQuery.data, filterText]);

  const handleRunSearch = (
    item: SearchHistoryItem,
    onlyDatabase?: ResearchDatabaseId
  ) => {
    const filters = item.filtersJson ?? {};
    const databases = onlyDatabase
      ? [onlyDatabase]
      : filters.databases && filters.databases.length > 0
        ? filters.databases
        : undefined;

    submitSearch({
      query: item.queryText,
      ...(item.workspaceId ? { workspaceId: item.workspaceId } : {}),
      ...(filters.searchMode ? { searchMode: filters.searchMode } : {}),
      ...(filters.openAccessOnly ? { openAccessOnly: true } : {}),
      ...(filters.fromYear ? { fromYear: filters.fromYear } : {}),
      ...(filters.toYear ? { toYear: filters.toYear } : {}),
      ...(databases ? { databases } : {}),
      ...(filters.limit ? { limit: filters.limit } : {}),
    });

    setSelectedItem(null);
    router.push(
      onlyDatabase
        ? `/search?database=${encodeURIComponent(onlyDatabase)}`
        : "/search"
    );
  };

  const isWorkspaceQuery = (item: SearchHistoryItem) =>
    Boolean(item.workspaceId || item.workspaceName);

  const handleDeleteQuery = async (
    e: React.MouseEvent,
    item: SearchHistoryItem
  ) => {
    e.stopPropagation();
    if (isWorkspaceQuery(item) || deletingId === item.id) return;

    setDeletingId(item.id);
    const result = await deleteSearchHistoryApi(item.id);
    setDeletingId(null);

    if (!result.ok) {
      toaster.create({
        type: "error",
        title: "Could not remove query",
        description: result.error,
      });
      return;
    }

    if (selectedItem?.id === item.id) {
      setSelectedItem(null);
    }
    void queryClient.invalidateQueries({ queryKey: ["search-history"] });
    toaster.create({
      type: "success",
      title: "Query removed",
      description: `"${item.queryText}" was deleted from your personal history.`,
    });
  };

  const handleCopyDbQuery = async (
    e: React.MouseEvent,
    database: string,
    query: string
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(query);
      toaster.create({
        type: "success",
        title: `${database} query copied`,
        description: "Paste directly into that database's search.",
      });
    } catch {
      toaster.create({
        type: "error",
        title: "Could not copy query",
      });
    }
  };

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
      <Stack gap={8}>
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "end" }}
          direction={{ base: "column", sm: "row" }}
          gap={4}
        >
          <Stack gap={1.5}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              letterSpacing="wider"
              textTransform="uppercase"
              color="fg.muted"
            >
              PREVIOUS RESEARCH QUERIES.
            </Text>
            <Heading
              size="3xl"
              fontWeight="bold"
              color="fg.default"
              display="flex"
              alignItems="baseline"
            >
              Search History
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="xl">
              Click any past query to inspect its executed database queries and
              view papers matched from a specific database.
            </Text>
          </Stack>

          <Link href="/search">
            <Button variant="solid" size="md">
              <LuSearch size={15} />
              New Search
            </Button>
          </Link>
        </Flex>

        {historyQuery.isError ? (
          <ErrorBanner
            title="Could not load search history"
            message={historyQuery.error.message}
          />
        ) : null}

        <Flex
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
        >
          <HStack gap={2}>
            <Heading size="md" color="fg.default">
              Recent Queries
            </Heading>
            <Badge
              bg="bg.subtle"
              color="fg.muted"
              borderWidth="1px"
              borderColor="border"
              borderRadius="control"
              px={2}
              py={0.5}
              fontSize="xs"
            >
              {filteredItems.length}
            </Badge>
          </HStack>

          <Box w={{ base: "full", sm: "280px" }} position="relative">
            <Input
              size="sm"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter past queries..."
              pl={8}
            />
            <Box
              position="absolute"
              left={2.5}
              top="50%"
              transform="translateY(-50%)"
              color="fg.subtle"
              pointerEvents="none"
            >
              <LuSearch size={14} />
            </Box>
          </Box>
        </Flex>

        {historyQuery.isLoading ? (
          <Stack gap={3}>
            {[1, 2, 3, 4].map((idx) => (
              <Box
                key={idx}
                layerStyle="surface"
                bg="bg.panel"
                p={4}
                borderWidth="1px"
                borderColor="border"
              >
                <Skeleton height="18px" width="55%" mb={2} />
                <Skeleton height="12px" width="30%" />
              </Box>
            ))}
          </Stack>
        ) : filteredItems.length === 0 ? (
          <Flex
            layerStyle="surface"
            bg="bg.panel"
            p={10}
            direction="column"
            align="center"
            textAlign="center"
            gap={3}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Flex
              boxSize={12}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
            >
              <LuHistory size={22} />
            </Flex>
            <Heading size="md" color="fg.default">
              {(historyQuery.data ?? []).length === 0
                ? "No search history yet"
                : "No queries match your filter"}
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="md">
              Run a query in Search &amp; Discovery and it will automatically
              appear here for quick reuse.
            </Text>
            <Link href="/search">
              <Button size="sm" variant="solid" mt={1}>
                Explore Search &amp; Discovery
              </Button>
            </Link>
          </Flex>
        ) : (
          <Stack gap={3}>
            {filteredItems.map((item) => {
              const mode = item.filtersJson?.searchMode ?? "semantic";
              const dbCount = item.databaseQueries?.length ?? 0;

              return (
                <Flex
                  key={item.id}
                  layerStyle="surface"
                  bg="bg.panel"
                  p={4}
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor="border"
                  cursor="pointer"
                  justify="space-between"
                  align={{ base: "start", sm: "center" }}
                  direction={{ base: "column", sm: "row" }}
                  gap={3}
                  _hover={{
                    borderColor: "border.hover",
                    boxShadow: "elevated",
                  }}
                  transition="border-color 150ms ease, box-shadow 150ms ease"
                  onClick={() => setSelectedItem(item)}
                >
                  <Stack gap={1.5} flex={1}>
                    <HStack gap={2} flexWrap="wrap">
                      <Text
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        {item.queryText}
                      </Text>
                      <Badge
                        bg={mode === "semantic" ? "accent.subtle" : "bg.subtle"}
                        color={mode === "semantic" ? "accent" : "fg.muted"}
                        borderRadius="control"
                        px={2}
                        py={0.5}
                        fontSize="2xs"
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                      >
                        {mode === "semantic" ? <LuSparkles size={10} /> : null}
                        {mode === "semantic" ? "Semantic" : "Keyword"}
                      </Badge>
                      {item.workspaceName ? (
                        <Badge
                          bg="info.subtle"
                          color="info"
                          borderWidth="1px"
                          borderColor="border"
                          borderRadius="control"
                          px={2}
                          py={0.5}
                          fontSize="2xs"
                        >
                          {item.workspaceName}
                        </Badge>
                      ) : null}
                    </HStack>

                    <HStack
                      gap={3}
                      fontSize="xs"
                      color="fg.subtle"
                      flexWrap="wrap"
                    >
                      <HStack gap={1}>
                        <LuClock size={12} />
                        <Text>{formatDate(item.createdAt)}</Text>
                      </HStack>
                      <Text>
                        {item.resultCount} result
                        {item.resultCount === 1 ? "" : "s"}
                      </Text>
                      {dbCount > 0 ? (
                        <HStack gap={1}>
                          <LuDatabase size={12} />
                          <Text>
                            {dbCount} database quer{dbCount === 1 ? "y" : "ies"}
                          </Text>
                        </HStack>
                      ) : null}
                      {item.filtersJson?.openAccessOnly ? (
                        <Text>· Open access</Text>
                      ) : null}
                      {item.filtersJson?.fromYear ? (
                        <Text>· From {item.filtersJson.fromYear}</Text>
                      ) : null}
                    </HStack>
                  </Stack>

                  <HStack gap={2} flexShrink={0}>
                    {!isWorkspaceQuery(item) ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        color="fg.muted"
                        _hover={{ color: "danger", bg: "bg.error" }}
                        aria-label={`Remove "${item.queryText}"`}
                        loading={deletingId === item.id}
                        onClick={(e) => void handleDeleteQuery(e, item)}
                      >
                        <LuTrash2 size={13} />
                      </Button>
                    ) : (
                      <Box
                        color="fg.subtle"
                        px={1.5}
                        title="Workspace-linked query — protected from deletion"
                        aria-label="Protected workspace query"
                      >
                        <LuLock size={13} />
                      </Box>
                    )}
                    <Button size="xs" variant="outline">
                      View Queries <LuDatabase size={13} />
                    </Button>
                  </HStack>
                </Flex>
              );
            })}
          </Stack>
        )}
      </Stack>

      {/* Database Queries Modal */}
      {selectedItem ? (
        <Flex
          position="fixed"
          inset={0}
          zIndex={60}
          bg="blackAlpha.600"
          align="center"
          justify="center"
          p={4}
          onClick={() => setSelectedItem(null)}
        >
          <Box
            layerStyle="surface"
            bg="bg.panel"
            w="full"
            maxW="2xl"
            maxH="85dvh"
            overflowY="auto"
            p={6}
            borderWidth="1px"
            borderColor="border"
            boxShadow="elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <Stack gap={5}>
              <Flex justify="space-between" align="start" gap={3}>
                <HStack gap={3} align="start">
                  <Flex
                    boxSize={10}
                    borderRadius="control"
                    align="center"
                    justify="center"
                    bg="accent.subtle"
                    color="accent"
                    flexShrink={0}
                  >
                    <LuDatabase size={18} />
                  </Flex>
                  <Box>
                    <Heading size="md" color="fg.default">
                      Database Queries Executed
                    </Heading>
                    <Text fontSize="xs" color="fg.muted" mt={0.5}>
                      For search:{" "}
                      <Text as="span" fontWeight="semibold" color="fg.default">
                        &ldquo;{selectedItem.queryText}&rdquo;
                      </Text>
                    </Text>
                    <HStack gap={2} mt={1.5} flexWrap="wrap">
                      <Text fontSize="2xs" color="fg.subtle">
                        {formatDate(selectedItem.createdAt)} ·{" "}
                        {selectedItem.resultCount} result
                        {selectedItem.resultCount === 1 ? "" : "s"}
                      </Text>
                      {selectedItem.workspaceName ? (
                        <Badge
                          bg="info.subtle"
                          color="info"
                          borderWidth="1px"
                          borderColor="border"
                          borderRadius="control"
                          px={1.5}
                          py={0.5}
                          fontSize="2xs"
                        >
                          {selectedItem.workspaceName}
                        </Badge>
                      ) : null}
                    </HStack>
                  </Box>
                </HStack>

                <Button
                  size="xs"
                  variant="ghost"
                  aria-label="Close modal"
                  onClick={() => setSelectedItem(null)}
                >
                  <LuX size={16} />
                </Button>
              </Flex>

              {selectedItem.databaseQueries &&
              selectedItem.databaseQueries.length > 0 ? (
                <Stack gap={2.5}>
                  <Text fontSize="xs" color="fg.muted">
                    Click any database query below to view only papers matched
                    by that database in Search &amp; Discovery.
                  </Text>
                  {selectedItem.databaseQueries.map((entry, idx) => (
                    <Box
                      key={`${entry.database}-${idx}`}
                      p={3.5}
                      borderRadius="control"
                      bg="bg.canvas"
                      borderWidth="1px"
                      borderStyle="solid"
                      borderColor="border"
                      cursor="pointer"
                      _hover={{
                        borderColor: "border.hover",
                        bg: "bg.subtle",
                      }}
                      transition="all 150ms ease"
                      onClick={() =>
                        handleRunSearch(selectedItem, entry.database)
                      }
                    >
                      <Flex
                        justify="space-between"
                        align={{ base: "start", sm: "center" }}
                        direction={{ base: "column", sm: "row" }}
                        gap={2}
                        mb={2}
                      >
                        <HStack gap={2} flexWrap="wrap">
                          <Badge
                            bg="info.subtle"
                            color="info"
                            borderWidth="1px"
                            borderColor="border"
                            borderRadius="control"
                            px={2}
                            py={0.5}
                            fontSize="2xs"
                            fontWeight="semibold"
                          >
                            {entry.database}
                          </Badge>
                          <Text fontSize="2xs" color="accent" fontWeight="medium">
                            View results <Box as="span">&rarr;</Box>
                          </Text>
                        </HStack>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={(e) =>
                            void handleCopyDbQuery(
                              e,
                              entry.database,
                              entry.query
                            )
                          }
                        >
                          <LuCopy size={12} />
                          Copy
                        </Button>
                      </Flex>

                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        color="fg.default"
                        whiteSpace="pre-wrap"
                        wordBreak="break-word"
                      >
                        {entry.query}
                      </Text>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box
                  p={5}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  textAlign="center"
                >
                  <Text fontSize="xs" color="fg.muted">
                    No database-specific queries were recorded for this search
                    run.
                  </Text>
                </Box>
              )}

              <Flex
                justify="space-between"
                align="center"
                pt={3}
                borderTopWidth="1px"
                borderColor="border.subtle"
                flexWrap="wrap"
                gap={2}
              >
                <HStack gap={2}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedItem(null)}
                  >
                    Close
                  </Button>
                  {!isWorkspaceQuery(selectedItem) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      color="danger"
                      borderColor="border.error"
                      _hover={{ bg: "bg.error" }}
                      loading={deletingId === selectedItem.id}
                      onClick={(e) => void handleDeleteQuery(e, selectedItem)}
                    >
                      <LuTrash2 size={14} />
                      Remove
                    </Button>
                  ) : null}
                </HStack>
                <Button
                  size="sm"
                  variant="solid"
                  onClick={() => handleRunSearch(selectedItem)}
                >
                  Run Full Search <LuArrowRight size={14} />
                </Button>
              </Flex>
            </Stack>
          </Box>
        </Flex>
      ) : null}
    </Box>
  );
}
