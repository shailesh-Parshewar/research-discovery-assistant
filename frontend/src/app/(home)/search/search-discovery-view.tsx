"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import { fetchBookmarks, toggleBookmarkApi } from "@/utils/bookmark.actions";
import { saveActivePaperForView } from "@/utils/paper-view";
import type { NormalizedPaper, ResearchDatabaseId } from "@/utils/search.actions";
import {
  getActiveSearchWorkspaceId,
  setActiveSearchWorkspaceId,
  usePaperSearch,
} from "@/utils/use-paper-search";
import type { UserWorkspaceMembership } from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  NativeSelect,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuBookmark,
  LuBookOpen,
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuCopy,
  LuDatabase,
  LuFilter,
  LuFolderPlus,
  LuSearch,
  LuSparkles,
  LuX,
} from "react-icons/lu";
import { AddToWorkspaceModal } from "./add-to-workspace-modal";
import { ComparisonDock } from "./comparison-dock";

type SortMode = "relevant" | "newest" | "cited";
type SearchMode = "semantic" | "keyword";

const DEFAULT_DATABASES: ResearchDatabaseId[] = [
  "openalex",
  "semantic_scholar",
  "crossref",
  "arxiv",
  "europe_pmc",
  "dblp",
];

function getPaperKey(paper: NormalizedPaper): string {
  return `${paper.source}:${paper.externalId}`;
}

export function SearchDiscoveryView({
  workspaces = [],
  initialDatabase = null,
  initialWorkspaceId = null,
}: {
  workspaces?: UserWorkspaceMembership[];
  initialDatabase?: ResearchDatabaseId | null;
  initialWorkspaceId?: number | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeParams, submitSearch, data, error, isLoading, isFetching } =
    usePaperSearch();

  const [searchMode, setSearchMode] = useState<SearchMode>(
    activeParams?.searchMode ?? "semantic"
  );
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [selectedPapers, setSelectedPapers] = useState<NormalizedPaper[]>([]);
  const [modalPaper, setModalPaper] = useState<NormalizedPaper | null>(null);
  const [fromYear, setFromYear] = useState<string>("");
  const [toYear, setToYear] = useState<string>("");
  const [selectedSources, setSelectedSources] = useState<ResearchDatabaseId[]>(
    () =>
      initialDatabase
        ? [initialDatabase]
        : activeParams?.databases && activeParams.databases.length > 0
          ? activeParams.databases
          : []
  );
  const [sortBy, setSortBy] = useState<SortMode>("relevant");
  const [showDbQueries, setShowDbQueries] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<number | null>(
    () =>
      initialWorkspaceId ??
      activeParams?.workspaceId ??
      getActiveSearchWorkspaceId()
  );

  useEffect(() => {
    if (initialWorkspaceId !== null) {
      setSelectedWorkspaceId(initialWorkspaceId);
      setActiveSearchWorkspaceId(initialWorkspaceId);
    }
  }, [initialWorkspaceId]);

  const handleWorkspaceScopeChange = (value: string) => {
    const nextId = value ? Number(value) : null;
    const resolved =
      nextId !== null && Number.isInteger(nextId) && nextId > 0
        ? nextId
        : null;
    setSelectedWorkspaceId(resolved);
    setActiveSearchWorkspaceId(resolved);
  };

  const selectedWorkspaceName = useMemo(
    () =>
      workspaces.find((m) => m.workSpace.id === selectedWorkspaceId)?.workSpace
        .name ?? null,
    [workspaces, selectedWorkspaceId]
  );

  const activeDatabasesKey = activeParams?.databases?.join(",") ?? "";
  useEffect(() => {
    if (initialDatabase) {
      setSelectedSources([initialDatabase]);
      return;
    }
    if (activeParams?.databases && activeParams.databases.length > 0) {
      setSelectedSources(activeParams.databases);
    } else {
      setSelectedSources([]);
    }
  }, [initialDatabase, activeDatabasesKey]);

  useEffect(() => {
    let active = true;
    fetchBookmarks().then((items) => {
      if (active && items.length > 0) {
        setBookmarkedIds(items.map((item) => item.externalId));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const availableSources = useMemo(() => {
    const counts = new Map<ResearchDatabaseId, number>();
    const dbSet = new Set<ResearchDatabaseId>(DEFAULT_DATABASES);
    for (const src of data?.sources ?? []) {
      if (src.status === "ok") {
        counts.set(src.database, src.count);
        dbSet.add(src.database);
      }
    }
    for (const db of selectedSources) {
      dbSet.add(db);
    }
    return Array.from(dbSet).map((database) => ({
      database,
      count: counts.get(database) ?? null,
    }));
  }, [data, selectedSources]);

  const filteredPapers = useMemo(() => {
    const raw = data?.papers ?? [];
    const minYear = fromYear ? Number(fromYear) : null;
    const maxYear = toYear ? Number(toYear) : null;

    const filtered = raw.filter((paper) => {
      if (openAccessOnly && !paper.openAccess) return false;
      if (bookmarkedOnly && !bookmarkedIds.includes(paper.externalId)) {
        return false;
      }
      if (
        minYear &&
        !Number.isNaN(minYear) &&
        paper.publicationYear !== null &&
        paper.publicationYear < minYear
      ) {
        return false;
      }
      if (
        maxYear &&
        !Number.isNaN(maxYear) &&
        paper.publicationYear !== null &&
        paper.publicationYear > maxYear
      ) {
        return false;
      }
      if (selectedSources.length > 0) {
        const matchesSource =
          selectedSources.includes(paper.source) ||
          Boolean(
            paper.databaseQueries?.some((q) =>
              selectedSources.includes(q.database)
            )
          );
        if (!matchesSource) return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...filtered].sort(
        (a, b) => (b.publicationYear ?? 0) - (a.publicationYear ?? 0)
      );
    }
    if (sortBy === "cited") {
      return [...filtered].sort(
        (a, b) => (b.citationCount ?? 0) - (a.citationCount ?? 0)
      );
    }
    return filtered;
  }, [
    data,
    openAccessOnly,
    bookmarkedOnly,
    bookmarkedIds,
    fromYear,
    toYear,
    selectedSources,
    sortBy,
  ]);

  useEffect(() => {
    if (activeParams?.searchMode) {
      setSearchMode(activeParams.searchMode);
    }
  }, [activeParams?.searchMode]);

  const buildSearchPayload = (query: string, mode: SearchMode) => {
    const parsedFrom = fromYear ? Number(fromYear) : undefined;
    const parsedTo = toYear ? Number(toYear) : undefined;

    return {
      query,
      searchMode: mode,
      ...(selectedWorkspaceId ? { workspaceId: selectedWorkspaceId } : {}),
      ...(openAccessOnly ? { openAccessOnly: true } : {}),
      ...(parsedFrom && !Number.isNaN(parsedFrom)
        ? { fromYear: parsedFrom }
        : {}),
      ...(parsedTo && !Number.isNaN(parsedTo) ? { toYear: parsedTo } : {}),
      ...(selectedSources.length > 0 ? { databases: selectedSources } : {}),
    };
  };

  const handleApplyServerFilters = () => {
    const query = activeParams?.query?.trim();
    if (!query) return;

    submitSearch(buildSearchPayload(query, searchMode));
  };

  const handleSearchModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    const query = activeParams?.query?.trim();
    if (!query || mode === (activeParams?.searchMode ?? "semantic")) return;
    submitSearch(buildSearchPayload(query, mode));
  };

  const handleResetFilters = () => {
    setSearchMode("semantic");
    setOpenAccessOnly(false);
    setBookmarkedOnly(false);
    setFromYear("");
    setToYear("");
    setSelectedSources([]);
    setSortBy("relevant");
  };

  const handleToggleBookmark = async (paper: NormalizedPaper) => {
    const isBookmarked = bookmarkedIds.includes(paper.externalId);
    setBookmarkedIds((prev) =>
      isBookmarked
        ? prev.filter((id) => id !== paper.externalId)
        : [...prev, paper.externalId]
    );

    const res = await toggleBookmarkApi(
      {
        externalId: paper.externalId,
        title: paper.title,
        url: paper.url,
        pdfUrl: paper.pdfUrl,
        doi: paper.doi,
        authors: paper.authors,
        publicationYear: paper.publicationYear,
        venue: paper.venue,
        abstract: paper.abstract,
      },
      isBookmarked
    );

    if (!res.ok) {
      setBookmarkedIds((prev) =>
        isBookmarked
          ? [...prev, paper.externalId]
          : prev.filter((id) => id !== paper.externalId)
      );
      toaster.create({
        type: "error",
        title: "Could not update collection",
        description: "Please try again.",
      });
      return;
    }

    void queryClient.invalidateQueries({ queryKey: ["collections-count"] });
    toaster.create({
      type: "success",
      title: isBookmarked ? "Removed from collections" : "Saved to collections",
      description: paper.title,
    });
  };

  const toggleSource = (db: ResearchDatabaseId) => {
    setSelectedSources((prev) =>
      prev.includes(db) ? prev.filter((item) => item !== db) : [...prev, db]
    );
  };

  const toggleSelectPaper = (paper: NormalizedPaper) => {
    const key = getPaperKey(paper);
    setSelectedPapers((prev) => {
      const exists = prev.some((p) => getPaperKey(p) === key);
      if (exists) {
        return prev.filter((p) => getPaperKey(p) !== key);
      }
      if (prev.length >= 2) return prev;
      return [...prev, paper];
    });
  };

  const focusTopSearch = () => {
    const currentQuery = activeParams?.query ?? "";
    window.dispatchEvent(
      new CustomEvent("scholarstream:edit-search-query", {
        detail: { query: currentQuery },
      })
    );
    const el = document.getElementById(
      "global-paper-search"
    ) as HTMLInputElement | null;
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleCopyDbQuery = async (database: string, query: string) => {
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

  const handleQuickPrompt = (sampleQuery: string) => {
    submitSearch({
      query: sampleQuery,
      ...(selectedWorkspaceId ? { workspaceId: selectedWorkspaceId } : {}),
    });
  };

  return (
    <Stack gap={6}>
      {/* Research Query Banner */}
      <Flex
        layerStyle="surface"
        p={5}
        align={{ base: "start", md: "center" }}
        justify="space-between"
        direction={{ base: "column", md: "row" }}
        gap={4}
        borderWidth="1px"
        borderStyle="solid"
        borderColor="border"
      >
        <HStack gap={4} align="start">
          <Flex
            boxSize={11}
            borderRadius="control"
            align="center"
            justify="center"
            bg="accent.subtle"
            color="accent"
            flexShrink={0}
          >
            <LuSparkles size={20} />
          </Flex>
          <Box>
            <HStack gap={2} mb={1}>
              <Text
                fontSize="xs"
                fontWeight="semibold"
                letterSpacing="wider"
                color="fg.subtle"
              >
                YOUR RESEARCH EXPLORATION
              </Text>
              <Badge
                bg="accent.subtle"
                color="accent"
                borderWidth="1px"
                borderColor="accent.muted"
                borderRadius="control"
                px={2}
                py={0.5}
                fontSize="2xs"
              >
                AI-powered
              </Badge>
            </HStack>
            <Heading size="md" color="fg.default">
              {activeParams?.query ||
                "Ask a research question in the search bar above"}
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={1}>
              {data?.queryPlan
                ? `${data.queryPlan.intentSummary} · ${data.queryPlan.discipline}`
                : "Search across OpenAlex, Semantic Scholar, arXiv, Crossref, Europe PMC, and DBLP."}
            </Text>
          </Box>
        </HStack>

        <HStack gap={2} flexShrink={0} flexWrap="wrap">
          {workspaces.length > 0 ? (
            <Box minW="175px">
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  aria-label="Search workspace scope"
                  value={selectedWorkspaceId ? String(selectedWorkspaceId) : ""}
                  onChange={(e) => handleWorkspaceScopeChange(e.target.value)}
                  style={{ appearance: "none", WebkitAppearance: "none" }}
                >
                  <option value="">Personal search</option>
                  {workspaces.map((membership) => (
                    <option
                      key={membership.workSpace.id}
                      value={String(membership.workSpace.id)}
                    >
                      {membership.workSpace.name}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          ) : null}
          <Link href="/search-history">
            <Button size="sm" variant="ghost">
              History
            </Button>
          </Link>
          <Button size="sm" variant="outline" onClick={focusTopSearch}>
            Edit query <LuArrowRight size={14} />
          </Button>
        </HStack>
      </Flex>

      {selectedWorkspaceName ? (
        <Text fontSize="xs" color="fg.muted" mt={-3}>
          Searches are linked to workspace{" "}
          <Text as="span" fontWeight="semibold" color="info">
            {selectedWorkspaceName}
          </Text>{" "}
          and protected from deletion in Search History. Switch back to{" "}
          <Text as="span" fontWeight="medium" color="fg.default">
            Personal search
          </Text>{" "}
          above to turn this off.
        </Text>
      ) : null}

      {/* Database Queries Used Panel */}
      {data && data.sources.length > 0 ? (
        <Box
          layerStyle="surface"
          bg="bg.panel"
          px={5}
          py={3.5}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
        >
          <Flex
            justify="space-between"
            align={{ base: "start", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap={2}
          >
            <HStack gap={2.5} flexWrap="wrap">
              <Box color="accent">
                <LuDatabase size={15} />
              </Box>
              <Text fontSize="sm" fontWeight="semibold" color="fg.default">
                Database queries used
              </Text>
              <Badge
                bg="bg.subtle"
                color="fg.muted"
                borderWidth="1px"
                borderColor="border"
                borderRadius="control"
                px={2}
                py={0.5}
                fontSize="2xs"
              >
                {data.sources.filter((s) => s.status === "ok").length} ok
                {data.sources.some((s) => s.status === "skipped")
                  ? ` · ${data.sources.filter((s) => s.status === "skipped").length} skipped`
                  : ""}
                {data.sources.some((s) => s.status === "error")
                  ? ` · ${data.sources.filter((s) => s.status === "error").length} error`
                  : ""}
              </Badge>
              {data.cachedCount &&
              data.cachedCount > 0 &&
              data.cachedCount === data.totalUnique ? (
                <Text fontSize="2xs" color="fg.subtle">
                  from saved index provenance
                </Text>
              ) : null}
            </HStack>

            <Button
              size="xs"
              variant="ghost"
              onClick={() => setShowDbQueries((prev) => !prev)}
            >
              {showDbQueries ? "Hide queries" : "View queries"}
              {showDbQueries ? (
                <LuChevronUp size={14} />
              ) : (
                <LuChevronDown size={14} />
              )}
            </Button>
          </Flex>

          {showDbQueries ? (
            <Stack
              gap={2.5}
              mt={3.5}
              pt={3.5}
              borderTopWidth="1px"
              borderColor="border.subtle"
            >
              {data.sources.map((src, idx) => (
                <Box
                  key={`${src.database}-${idx}`}
                  p={3}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex
                    justify="space-between"
                    align={{ base: "start", sm: "center" }}
                    direction={{ base: "column", sm: "row" }}
                    gap={2}
                    mb={src.reproducibleQuery ? 2 : 0}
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
                        {src.database}
                      </Badge>
                      <Badge
                        bg={
                          src.status === "ok"
                            ? "accent.subtle"
                            : "bg.subtle"
                        }
                        color={
                          src.status === "ok" ? "accent" : "fg.muted"
                        }
                        borderRadius="control"
                        px={2}
                        py={0.5}
                        fontSize="2xs"
                      >
                        {src.status}
                        {src.status === "ok"
                          ? ` · ${src.count} result${src.count === 1 ? "" : "s"}`
                          : ""}
                      </Badge>
                    </HStack>

                    {src.reproducibleQuery ? (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          void handleCopyDbQuery(
                            src.database,
                            src.reproducibleQuery!
                          )
                        }
                      >
                        <LuCopy size={12} />
                        Copy query
                      </Button>
                    ) : null}
                  </Flex>

                  {src.reproducibleQuery ? (
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      color="fg.default"
                      whiteSpace="pre-wrap"
                      wordBreak="break-word"
                    >
                      {src.reproducibleQuery}
                    </Text>
                  ) : src.reason ? (
                    <Text fontSize="xs" color="fg.subtle" mt={1}>
                      {src.reason}
                    </Text>
                  ) : null}
                </Box>
              ))}
            </Stack>
          ) : null}
        </Box>
      ) : null}

      {/* Main Discovery Grid */}
      <Grid templateColumns={{ base: "1fr", lg: "280px 1fr" }} gap={6}>
        {/* Left Refine Results Sidebar */}
        <GridItem>
          <Box
            layerStyle="surface"
            p={5}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
            position={{ base: "static", lg: "sticky" }}
            top={{ lg: 4 }}
          >
            <Stack gap={5}>
              <Flex
                justify="space-between"
                align="center"
                borderBottomWidth="1px"
                borderColor="border.subtle"
                pb={3}
              >
                <HStack gap={2}>
                  <LuFilter size={16} />
                  <Heading size="sm" color="fg.default">
                    Refine results
                  </Heading>
                </HStack>
                <Button size="xs" variant="ghost" onClick={handleResetFilters}>
                  Reset
                </Button>
              </Flex>

              {/* Search Mode */}
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.default"
                  mb={2}
                >
                  Search mode
                </Text>
                <Flex
                  bg="bg.subtle"
                  p={1}
                  borderRadius="control"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={1}
                >
                  {(["semantic", "keyword"] as const).map((mode) => {
                    const isSelected = searchMode === mode;
                    return (
                      <Box asChild key={mode} flex={1}>
                        <button
                          type="button"
                          onClick={() => handleSearchModeChange(mode)}
                          aria-pressed={isSelected}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            padding: "6px 10px",
                            borderRadius: "5px",
                            fontSize: "12px",
                            fontWeight: isSelected ? 600 : 500,
                            cursor: "pointer",
                            border: "none",
                            transition: "all 150ms ease",
                            backgroundColor: isSelected
                              ? "var(--chakra-colors-bg-panel)"
                              : "transparent",
                            color: isSelected
                              ? "var(--chakra-colors-fg-default)"
                              : "var(--chakra-colors-fg-muted)",
                            boxShadow: isSelected
                              ? "0 1px 3px rgba(26, 45, 65, 0.08)"
                              : "none",
                          }}
                        >
                          {mode === "semantic" ? (
                            <LuSparkles size={12} />
                          ) : null}
                          {mode === "semantic" ? "Semantic" : "Keyword"}
                        </button>
                      </Box>
                    );
                  })}
                </Flex>
                <Text fontSize="2xs" color="fg.subtle" mt={1.5}>
                  {searchMode === "semantic"
                    ? "Find ideas, not just exact words."
                    : "Find exact terms in research papers."}
                </Text>
              </Box>

              {/* Open Access & Bookmarks */}
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.default"
                  mb={2}
                >
                  Availability
                </Text>
                <Stack gap={2}>
                  <Box
                    as="label"
                    display="flex"
                    alignItems="center"
                    gap={2.5}
                    cursor="pointer"
                  >
                    <input
                      type="checkbox"
                      checked={openAccessOnly}
                      onChange={(e) => setOpenAccessOnly(e.target.checked)}
                    />
                    <Text fontSize="sm" color="fg.muted">
                      Open access only
                    </Text>
                  </Box>
                  <Box
                    as="label"
                    display="flex"
                    alignItems="center"
                    gap={2.5}
                    cursor="pointer"
                  >
                    <input
                      type="checkbox"
                      checked={bookmarkedOnly}
                      onChange={(e) => setBookmarkedOnly(e.target.checked)}
                    />
                    <Text fontSize="sm" color="fg.muted">
                      Bookmarked ({bookmarkedIds.length})
                    </Text>
                  </Box>
                </Stack>
              </Box>

              {/* Publication Year */}
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.default"
                  mb={2}
                >
                  Publication year
                </Text>
                <HStack gap={2} mb={2}>
                  <Input
                    type="number"
                    min={1950}
                    max={2026}
                    placeholder="From (e.g. 2020)"
                    value={fromYear}
                    onChange={(e) => setFromYear(e.target.value)}
                    size="sm"
                  />
                  <Text fontSize="xs" color="fg.subtle">
                    –
                  </Text>
                  <Input
                    type="number"
                    min={1950}
                    max={2026}
                    placeholder="To (2026)"
                    value={toYear}
                    onChange={(e) => setToYear(e.target.value)}
                    size="sm"
                  />
                </HStack>
                <input
                  type="range"
                  min={2010}
                  max={2026}
                  value={fromYear ? Number(fromYear) : 2010}
                  onChange={(e) => setFromYear(e.target.value)}
                  aria-label="Earliest publication year"
                  style={{ width: "100%" }}
                />
              </Box>

              {/* Sources */}
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.default"
                  mb={2}
                >
                  Databases
                </Text>
                <Stack gap={2}>
                  {availableSources.map((src) => (
                    <Flex
                      key={src.database}
                      as="label"
                      justify="space-between"
                      align="center"
                      cursor="pointer"
                    >
                      <HStack gap={2}>
                        <input
                          type="checkbox"
                          checked={selectedSources.includes(src.database)}
                          onChange={() => toggleSource(src.database)}
                        />
                        <Text fontSize="xs" color="fg.muted">
                          {src.database}
                        </Text>
                      </HStack>
                      {src.count !== null ? (
                        <Text fontSize="xs" color="fg.subtle">
                          {src.count}
                        </Text>
                      ) : null}
                    </Flex>
                  ))}
                </Stack>
              </Box>

              {activeParams?.query ? (
                <Button
                  size="sm"
                  variant="solid"
                  w="full"
                  onClick={handleApplyServerFilters}
                  loading={isFetching}
                >
                  Apply Filters to Search
                </Button>
              ) : null}

              <HStack
                gap={2}
                pt={3}
                borderTopWidth="1px"
                borderColor="border.subtle"
                color="fg.subtle"
                align="start"
              >
                <Box color="accent" mt={0.5} flexShrink={0}>
                  <LuSparkles size={14} />
                </Box>
                <Text fontSize="xs" lineHeight="short">
                  A better question is the start of a better discovery.
                </Text>
              </HStack>
            </Stack>
          </Box>
        </GridItem>

        {/* Right Results Column */}
        <GridItem minW={0}>
          <Stack gap={4}>
            {/* Results Toolbar */}
            <Flex
              justify="space-between"
              align={{ base: "start", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={3}
            >
              <Box>
                <HStack gap={2}>
                  <Heading size="md" color="fg.default">
                    Recommended papers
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
                    {filteredPapers.length}
                  </Badge>
                  {data?.cachedCount && data.cachedCount > 0 ? (
                    <Badge
                      bg="accent.subtle"
                      color="accent"
                      borderRadius="control"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                    >
                      {data.sources.length === 0
                        ? "Instant local index"
                        : `${data.cachedCount} from local index`}
                    </Badge>
                  ) : null}
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  {isFetching
                    ? "Searching academic databases..."
                    : "Ranked by relevance to your research"}
                </Text>
              </Box>

              <HStack gap={2}>
                <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
                  Sort by:
                </Text>
                <NativeSelect.Root size="sm" w="160px">
                  <NativeSelect.Field
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    aria-label="Sort papers"
                  >
                    <option value="relevant">Most relevant</option>
                    <option value="newest">Newest first</option>
                    <option value="cited">Most cited</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </HStack>
            </Flex>

            {/* Active Filter Chips */}
            {activeParams?.query ? (
              <HStack gap={2} flexWrap="wrap">
                <Badge
                  bg="bg.panel"
                  color="fg.default"
                  borderWidth="1px"
                  borderColor="border"
                  borderRadius="control"
                  px={2.5}
                  py={1}
                  fontSize="xs"
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                >
                  {activeParams.query}
                  <Box
                    as="button"
                    aria-label="Clear active search"
                    onClick={focusTopSearch}
                    cursor="pointer"
                    color="fg.subtle"
                  >
                    <LuX size={12} />
                  </Box>
                </Badge>
                {openAccessOnly ? (
                  <Badge
                    bg="accent.subtle"
                    color="accent"
                    borderRadius="control"
                    px={2.5}
                    py={1}
                    fontSize="xs"
                  >
                    Open access only
                  </Badge>
                ) : null}
              </HStack>
            ) : null}

            {/* Error State */}
            {error ? (
              <ErrorBanner title="Search failed" message={error.message} />
            ) : null}

            {/* Loading Skeletons */}
            {isLoading || isFetching ? (
              <Stack gap={4}>
                {[1, 2, 3].map((item) => (
                  <Box
                    key={item}
                    layerStyle="surface"
                    p={5}
                    borderWidth="1px"
                    borderColor="border"
                  >
                    <Skeleton height="16px" width="35%" mb={3} />
                    <Skeleton height="22px" width="85%" mb={2} />
                    <Skeleton height="14px" width="50%" mb={3} />
                    <Skeleton height="48px" width="100%" />
                  </Box>
                ))}
              </Stack>
            ) : !activeParams?.query ? (
              /* Initial Empty State */
              <Flex
                layerStyle="surface"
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
                  <LuSearch size={22} />
                </Flex>
                <Heading size="md" color="fg.default">
                  Start your research discovery
                </Heading>
                <Text fontSize="sm" color="fg.muted" maxW="md">
                  Type a research question or topic in the top search bar and
                  press Enter, or try a sample query below.
                </Text>
                <HStack gap={2} flexWrap="wrap" justify="center" mt={1}>
                  {[
                    "Retrieval-augmented generation for LLMs",
                    "Quantum error correction fault tolerance",
                  ].map((sample) => (
                    <Button
                      key={sample}
                      size="xs"
                      variant="outline"
                      onClick={() => handleQuickPrompt(sample)}
                    >
                      {sample}
                    </Button>
                  ))}
                </HStack>
              </Flex>
            ) : filteredPapers.length === 0 ? (
              <Flex
                layerStyle="surface"
                p={10}
                direction="column"
                align="center"
                textAlign="center"
                gap={3}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Heading size="md" color="fg.default">
                  No papers found
                </Heading>
                <Text fontSize="sm" color="fg.muted">
                  Try adjusting your sidebar filters or searching with broader
                  terms.
                </Text>
                <Button size="sm" variant="outline" onClick={handleResetFilters}>
                  Clear all filters
                </Button>
              </Flex>
            ) : (
              /* Paper Results List */
              <Stack gap={4}>
                {filteredPapers.map((paper) => {
                  const targetUrl = paper.url ?? paper.pdfUrl;
                  const paperKey = getPaperKey(paper);
                  const isSelected = selectedPapers.some(
                    (p) => getPaperKey(p) === paperKey
                  );
                  const selectionDisabled =
                    !targetUrl || (selectedPapers.length >= 2 && !isSelected);
                  const paperHref = paper.doi
                    ? `/paper?doi=${encodeURIComponent(paper.doi)}`
                    : "/paper";

                  return (
                    <Box
                      key={paperKey}
                      layerStyle="surface"
                      p={5}
                      cursor="pointer"
                      borderWidth="1px"
                      borderStyle="solid"
                      borderColor={isSelected ? "border.hover" : "border"}
                      _hover={{
                        borderColor: "border.hover",
                        boxShadow: "elevated",
                      }}
                      transition="border-color 150ms ease, box-shadow 150ms ease"
                      onClick={() => {
                        saveActivePaperForView(paper, {
                          sourcePage: "search",
                          query: activeParams?.query,
                        });
                        router.push(paperHref);
                      }}
                    >
                      <Flex
                        justify="space-between"
                        align="center"
                        gap={2}
                        mb={2}
                        flexWrap="wrap"
                      >
                        <HStack
                          gap={2}
                          flexWrap="wrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Box asChild>
                            <button
                              type="button"
                              aria-label={`Select ${paper.title} for comparison`}
                              aria-pressed={isSelected}
                              disabled={selectionDisabled}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSelectPaper(paper);
                              }}
                              title={
                                !targetUrl
                                  ? "No URL available for comparison"
                                  : selectionDisabled
                                    ? "Maximum 2 papers can be compared"
                                    : isSelected
                                      ? "Remove from comparison"
                                      : "Select paper for comparison"
                              }
                              style={{
                                width: "20px",
                                height: "20px",
                                borderRadius: "5px",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                cursor: selectionDisabled
                                  ? "not-allowed"
                                  : "pointer",
                                opacity: selectionDisabled ? 0.45 : 1,
                                border: isSelected
                                  ? "1.5px solid #548C72"
                                  : "1.5px solid #9AA9BA",
                                backgroundColor: isSelected
                                  ? "#548C72"
                                  : "transparent",
                                color: "#FFFFFF",
                                transition: "all 150ms ease",
                              }}
                            >
                              {isSelected ? <LuCheck size={13} /> : null}
                            </button>
                          </Box>
                          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                            {paper.venue || paper.source}
                          </Text>
                          {paper.publicationYear ? (
                            <Text fontSize="xs" color="fg.subtle">
                              · {paper.publicationYear}
                            </Text>
                          ) : null}
                          {paper.openAccess ? (
                            <Badge
                              bg="accent.subtle"
                              color="accent"
                              borderRadius="control"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                            >
                              Open access
                            </Badge>
                          ) : null}
                          {typeof paper.relevanceScore === "number" &&
                          paper.relevanceScore > 0 ? (
                            <Badge
                              bg="bg.subtle"
                              color="fg.muted"
                              borderWidth="1px"
                              borderColor="border"
                              borderRadius="control"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                            >
                              {Math.round(
                                Math.max(0, Math.min(100, paper.relevanceScore))
                              )}
                              % match
                            </Badge>
                          ) : null}
                        </HStack>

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
                          {paper.source}
                        </Badge>
                      </Flex>

                      <Heading size="md" color="fg.default" lineHeight="snug">
                        <Link
                          href={
                            paper.doi
                              ? `/paper?doi=${encodeURIComponent(paper.doi)}`
                              : "/paper"
                          }
                          onClick={() =>
                            saveActivePaperForView(paper, {
                              sourcePage: "search",
                              query: activeParams?.query,
                            })
                          }
                        >
                          <Box
                            as="span"
                            _hover={{ color: "accent", textDecoration: "underline" }}
                          >
                            {paper.title}
                          </Box>
                        </Link>
                      </Heading>

                      {paper.authors.length > 0 ? (
                        <Text fontSize="xs" color="fg.muted" mt={1.5} lineClamp={1}>
                          {paper.authors.join(", ")}
                        </Text>
                      ) : null}

                      {paper.abstract ? (
                        <Text fontSize="sm" color="fg.muted" mt={2.5} lineClamp={3}>
                          {paper.abstract}
                        </Text>
                      ) : null}

                      <Flex
                        justify="space-between"
                        align="center"
                        mt={4}
                        pt={3}
                        borderTopWidth="1px"
                        borderColor="border.subtle"
                        gap={3}
                        flexWrap="wrap"
                      >
                        <HStack gap={3} color="fg.subtle" fontSize="xs">
                          <HStack gap={1}>
                            <LuBookOpen size={13} />
                            <Text>
                              {typeof paper.citationCount === "number"
                                ? `${paper.citationCount.toLocaleString()} citations`
                                : "Citations N/A"}
                            </Text>
                          </HStack>
                          {paper.doi ? <Text>DOI: {paper.doi}</Text> : null}
                        </HStack>

                        <HStack
                          gap={2}
                          flexWrap="wrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="xs"
                            variant={
                              bookmarkedIds.includes(paper.externalId)
                                ? "solid"
                                : "outline"
                            }
                            onClick={() => void handleToggleBookmark(paper)}
                          >
                            <LuBookmark size={13} />
                            {bookmarkedIds.includes(paper.externalId)
                              ? "Bookmarked"
                              : "Bookmark"}
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => setModalPaper(paper)}
                          >
                            <LuFolderPlus size={13} />
                            Add to Workspace
                          </Button>
                          {paper.pdfUrl ? (
                            <a href={paper.pdfUrl} target="_blank" rel="noreferrer">
                              <Button size="xs" variant="outline">
                                Read PDF <LuArrowUpRight size={13} />
                              </Button>
                            </a>
                          ) : null}
                          {paper.url ? (
                            <a href={paper.url} target="_blank" rel="noreferrer">
                              <Button size="xs" variant="solid">
                                Open Paper <LuArrowUpRight size={13} />
                              </Button>
                            </a>
                          ) : null}
                        </HStack>
                      </Flex>
                    </Box>
                  );
                })}
                <Flex
                  align="center"
                  justify="center"
                  gap={2}
                  py={4}
                  color="fg.subtle"
                  fontSize="xs"
                >
                  <LuSparkles size={13} />
                  <Text>Curated for your curiosity. Powered by AI.</Text>
                </Flex>
              </Stack>
            )}
          </Stack>
        </GridItem>
      </Grid>
      <ComparisonDock
        selectedPapers={selectedPapers}
        onRemove={toggleSelectPaper}
        onClear={() => setSelectedPapers([])}
      />
      <AddToWorkspaceModal
        paper={modalPaper}
        workspaces={workspaces}
        onClose={() => setModalPaper(null)}
      />
    </Stack>
  );
}
