"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import {
  fetchSearchHistoryApi,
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
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  LuArrowRight,
  LuClock,
  LuCopy,
  LuHistory,
  LuSearch,
  LuSparkles,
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
  const { submitSearch } = usePaperSearch();
  const [filterText, setFilterText] = useState("");

  const historyQuery = useQuery<SearchHistoryItem[], Error>({
    queryKey: ["search-history"],
    queryFn: () => fetchSearchHistoryApi(50),
    staleTime: 30 * 1000,
  });

  const filteredItems = useMemo(() => {
    const items = historyQuery.data ?? [];
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.queryText.toLowerCase().includes(q));
  }, [historyQuery.data, filterText]);

  const handleOpenQuery = (item: SearchHistoryItem) => {
    const filters = item.filtersJson ?? {};
    submitSearch({
      query: item.queryText,
      ...(item.workspaceId ? { workspaceId: item.workspaceId } : {}),
      ...(filters.searchMode ? { searchMode: filters.searchMode } : {}),
      ...(filters.openAccessOnly ? { openAccessOnly: true } : {}),
      ...(filters.fromYear ? { fromYear: filters.fromYear } : {}),
      ...(filters.toYear ? { toYear: filters.toYear } : {}),
      ...(filters.databases && filters.databases.length > 0
        ? { databases: filters.databases }
        : {}),
      ...(filters.limit ? { limit: filters.limit } : {}),
    });
    router.push("/search");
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
              Revisit any past research query. Clicking a query opens it
              directly in Search &amp; Discovery with its saved filters.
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
                  onClick={() => handleOpenQuery(item)}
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
                      {item.filtersJson?.openAccessOnly ? (
                        <Text>· Open access</Text>
                      ) : null}
                      {item.filtersJson?.fromYear ? (
                        <Text>· From {item.filtersJson.fromYear}</Text>
                      ) : null}
                    </HStack>

                    {item.databaseQueries && item.databaseQueries.length > 0 ? (
                      <Stack gap={1.5} pt={1.5}>
                        {item.databaseQueries.map((entry, idx) => (
                          <Flex
                            key={`${entry.database}-${idx}`}
                            align="center"
                            gap={2}
                            p={2}
                            borderRadius="control"
                            bg="bg.canvas"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            justify="space-between"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <HStack gap={2} minW={0} flex={1}>
                              <Badge
                                bg="info.subtle"
                                color="info"
                                borderRadius="control"
                                px={1.5}
                                py={0.5}
                                fontSize="2xs"
                                flexShrink={0}
                              >
                                {entry.database}
                              </Badge>
                              <Text
                                fontSize="2xs"
                                fontFamily="mono"
                                color="fg.muted"
                                truncate
                              >
                                {entry.query}
                              </Text>
                            </HStack>
                            <Button
                              size="xs"
                              variant="ghost"
                              flexShrink={0}
                              onClick={(e) =>
                                void handleCopyDbQuery(
                                  e,
                                  entry.database,
                                  entry.query
                                )
                              }
                            >
                              <LuCopy size={12} />
                            </Button>
                          </Flex>
                        ))}
                      </Stack>
                    ) : null}
                  </Stack>

                  <Button size="xs" variant="outline" flexShrink={0}>
                    Run Search <LuArrowRight size={13} />
                  </Button>
                </Flex>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
