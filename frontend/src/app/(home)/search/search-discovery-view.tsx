"use client";

import { toaster } from "@/components/ui/toaster";
import { fetchBookmarks, toggleBookmarkApi } from "@/utils/bookmark.actions";
import type { NormalizedPaper, ResearchDatabaseId } from "@/utils/search.actions";
import { usePaperSearch } from "@/utils/use-paper-search";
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
  InputGroup,
  NativeSelect,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuBookmark,
  LuBookOpen,
  LuCheck,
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
}: {
  workspaces?: UserWorkspaceMembership[];
}) {
  const { activeParams, submitSearch, data, error, isLoading, isFetching } =
    usePaperSearch();

  const [searchMode, setSearchMode] = useState<SearchMode>("semantic");
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [selectedPapers, setSelectedPapers] = useState<NormalizedPaper[]>([]);
  const [modalPaper, setModalPaper] = useState<NormalizedPaper | null>(null);
  const [fromYear, setFromYear] = useState<string>("");
  const [toYear, setToYear] = useState<string>("");
  const [authorFilter, setAuthorFilter] = useState("");
  const [selectedSources, setSelectedSources] = useState<ResearchDatabaseId[]>(
    []
  );
  const [sortBy, setSortBy] = useState<SortMode>("relevant");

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
    for (const src of data?.sources ?? []) {
      if (src.status === "ok") {
        counts.set(src.database, src.count);
      }
    }
    return DEFAULT_DATABASES.map((database) => ({
      database,
      count: counts.get(database) ?? null,
    }));
  }, [data]);

  const topAuthors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const paper of data?.papers ?? []) {
      for (const author of paper.authors.slice(0, 3)) {
        const trimmed = author.trim();
        if (trimmed) counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [data]);

  const filteredPapers = useMemo(() => {
    const raw = data?.papers ?? [];
    const minYear = fromYear ? Number(fromYear) : null;
    const maxYear = toYear ? Number(toYear) : null;
    const authorQuery = authorFilter.trim().toLowerCase();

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
      if (
        selectedSources.length > 0 &&
        !selectedSources.includes(paper.source)
      ) {
        return false;
      }
      if (
        authorQuery &&
        !paper.authors.some((a) => a.toLowerCase().includes(authorQuery))
      ) {
        return false;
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
    authorFilter,
    selectedSources,
    sortBy,
  ]);

  const handleApplyServerFilters = () => {
    const query = activeParams?.query?.trim();
    if (!query) return;

    const parsedFrom = fromYear ? Number(fromYear) : undefined;
    const parsedTo = toYear ? Number(toYear) : undefined;

    submitSearch({
      query,
      ...(openAccessOnly ? { openAccessOnly: true } : {}),
      ...(parsedFrom && !Number.isNaN(parsedFrom)
        ? { fromYear: parsedFrom }
        : {}),
      ...(parsedTo && !Number.isNaN(parsedTo) ? { toYear: parsedTo } : {}),
      ...(selectedSources.length > 0 ? { databases: selectedSources } : {}),
    });
  };

  const handleResetFilters = () => {
    setSearchMode("semantic");
    setOpenAccessOnly(false);
    setBookmarkedOnly(false);
    setFromYear("");
    setToYear("");
    setAuthorFilter("");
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

    await toggleBookmarkApi(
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

    toaster.create({
      type: "success",
      title: isBookmarked ? "Bookmark removed" : "Paper bookmarked",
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
    const el = document.getElementById(
      "global-paper-search"
    ) as HTMLInputElement | null;
    el?.focus();
  };

  const handleQuickPrompt = (sampleQuery: string) => {
    submitSearch({ query: sampleQuery });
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

        <Button
          size="sm"
          variant="outline"
          onClick={focusTopSearch}
          flexShrink={0}
        >
          Edit query <LuArrowRight size={14} />
        </Button>
      </Flex>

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
            top={{ lg: "max(16px, calc(50vh - 220px))" }}
            maxH={{ lg: "calc(100dvh - 100px)" }}
            overflowY={{ lg: "auto" }}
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
                <HStack gap={1.5}>
                  <Button
                    size="xs"
                    flex={1}
                    variant={searchMode === "semantic" ? "solid" : "outline"}
                    onClick={() => setSearchMode("semantic")}
                  >
                    <LuSparkles size={12} /> Semantic
                  </Button>
                  <Button
                    size="xs"
                    flex={1}
                    variant={searchMode === "keyword" ? "solid" : "outline"}
                    onClick={() => setSearchMode("keyword")}
                  >
                    Keyword
                  </Button>
                </HStack>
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

              {/* Author Filter */}
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.default"
                  mb={2}
                >
                  Authors
                </Text>
                <InputGroup startElement={<LuSearch size={14} />}>
                  <Input
                    size="sm"
                    placeholder="Filter by author name"
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                  />
                </InputGroup>
                {topAuthors.length > 0 ? (
                  <Stack gap={1.5} mt={2.5}>
                    {topAuthors.map(([name, count]) => (
                      <Flex
                        key={name}
                        as="label"
                        justify="space-between"
                        align="center"
                        cursor="pointer"
                      >
                        <HStack gap={2}>
                          <input
                            type="checkbox"
                            checked={
                              authorFilter.toLowerCase() === name.toLowerCase()
                            }
                            onChange={() =>
                              setAuthorFilter(
                                authorFilter.toLowerCase() === name.toLowerCase()
                                  ? ""
                                  : name
                              )
                            }
                          />
                          <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                            {name}
                          </Text>
                        </HStack>
                        <Text fontSize="xs" color="fg.subtle">
                          {count}
                        </Text>
                      </Flex>
                    ))}
                  </Stack>
                ) : null}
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
              <Box
                layerStyle="surface"
                p={5}
                borderWidth="1px"
                borderColor="danger"
                bg="colors.danger.50"
              >
                <Text fontSize="sm" fontWeight="semibold" color="colors.danger.600">
                  Search failed
                </Text>
                <Text fontSize="xs" color="colors.danger.600" mt={1}>
                  {error.message}
                </Text>
              </Box>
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

                  return (
                    <Box
                      key={paperKey}
                      layerStyle="surface"
                      p={5}
                      borderWidth="1px"
                      borderStyle="solid"
                      borderColor={isSelected ? "border.hover" : "border"}
                      _hover={{
                        borderColor: "border.hover",
                        boxShadow: "elevated",
                      }}
                      transition="border-color 150ms ease, box-shadow 150ms ease"
                    >
                      <Flex
                        justify="space-between"
                        align="center"
                        gap={2}
                        mb={2}
                        flexWrap="wrap"
                      >
                        <HStack gap={2} flexWrap="wrap">
                          <Box asChild>
                            <button
                              type="button"
                              aria-label={`Select ${paper.title} for comparison`}
                              aria-pressed={isSelected}
                              disabled={selectionDisabled}
                              onClick={() => toggleSelectPaper(paper)}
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
                        {targetUrl ? (
                          <a href={targetUrl} target="_blank" rel="noreferrer">
                            {paper.title}
                          </a>
                        ) : (
                          paper.title
                        )}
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

                        <HStack gap={2} flexWrap="wrap">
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
