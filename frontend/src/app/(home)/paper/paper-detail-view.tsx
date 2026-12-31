"use client";

import { AddToWorkspaceModal } from "@/app/(home)/search/add-to-workspace-modal";
import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import { fetchBookmarks, toggleBookmarkApi } from "@/utils/bookmark.actions";
import {
  CITATION_STYLES,
  formatPaperCitation,
  type CitationStyle,
} from "@/utils/citation-formats";
import {
  fetchPaperRelevanceApi,
  lookupPaperApi,
  readActivePaperForView,
  type PaperViewSource,
} from "@/utils/paper-view";
import type { NormalizedPaper } from "@/utils/search.actions";
import type { UserWorkspaceMembership } from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LuArrowLeft,
  LuArrowUpRight,
  LuBookmark,
  LuBookOpen,
  LuCopy,
  LuDatabase,
  LuFolderPlus,
  LuSlidersVertical,
  LuSparkles,
} from "react-icons/lu";

export function PaperDetailView({
  workspaces = [],
  initialPaperId = null,
  initialDoi = null,
}: {
  workspaces?: UserWorkspaceMembership[];
  initialPaperId?: number | null;
  initialDoi?: string | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [paper, setPaper] = useState<NormalizedPaper | null>(null);
  const [sourcePage, setSourcePage] = useState<PaperViewSource | null>(null);
  const [matchedQuery, setMatchedQuery] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [citationStyle, setCitationStyle] = useState<CitationStyle>("APA");

  const shouldExplainRelevance = Boolean(
    paper && sourcePage === "search" && matchedQuery
  );

  const relevanceQuery = useQuery({
    queryKey: [
      "paper-relevance",
      paper?.doi ?? paper?.externalId ?? paper?.title ?? "",
      matchedQuery ?? "",
    ],
    queryFn: () =>
      fetchPaperRelevanceApi({
        query: matchedQuery!,
        doi: paper!.doi,
        title: paper!.title,
        abstract: paper!.abstract,
        venue: paper!.venue,
        url: paper!.url,
        pdfUrl: paper!.pdfUrl,
      }),
    enabled: shouldExplainRelevance,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      const cachedState = readActivePaperForView();
      const cached = cachedState?.paper ?? null;
      if (
        cached &&
        (!initialDoi || cached.doi === initialDoi) &&
        !initialPaperId
      ) {
        if (active) {
          setPaper(cached);
          setSourcePage(cachedState?.sourcePage ?? null);
          setMatchedQuery(cachedState?.query ?? null);
          setIsLoading(false);
        }
        // Hydrate saved database queries from backend when missing on cached card
        if (
          (!cached.databaseQueries || cached.databaseQueries.length === 0) &&
          (cached.id || cached.doi)
        ) {
          const fetched = await lookupPaperApi({
            id: cached.id ?? null,
            doi: cached.doi,
          });
          if (active && fetched?.databaseQueries?.length) {
            setPaper((prev) =>
              prev ? { ...prev, databaseQueries: fetched.databaseQueries } : prev
            );
          }
        }
        return;
      }

      if (initialPaperId || initialDoi) {
        const fetched = await lookupPaperApi({
          id: initialPaperId,
          doi: initialDoi,
        });
        if (active) {
          if (fetched) {
            setPaper(fetched);
            setSourcePage(cachedState?.sourcePage ?? null);
            setMatchedQuery(cachedState?.query ?? null);
          } else if (cached) {
            setPaper(cached);
            setSourcePage(cachedState?.sourcePage ?? null);
            setMatchedQuery(cachedState?.query ?? null);
          } else {
            setLoadError("Paper metadata could not be found.");
          }
          setIsLoading(false);
        }
        return;
      }

      if (active) {
        if (cached) {
          setPaper(cached);
          setSourcePage(cachedState?.sourcePage ?? null);
          setMatchedQuery(cachedState?.query ?? null);
        } else {
          setLoadError(
            "No paper selected. Open a paper from Search & Discovery, My Collections, or a Workspace."
          );
        }
        setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [initialPaperId, initialDoi]);

  useEffect(() => {
    if (!paper) return;
    let active = true;
    fetchBookmarks().then((items) => {
      if (!active) return;
      const found = items.some(
        (b) =>
          b.externalId === paper.externalId ||
          (paper.doi && b.doi === paper.doi) ||
          b.title.trim().toLowerCase() === paper.title.trim().toLowerCase()
      );
      setIsBookmarked(found);
    });
    return () => {
      active = false;
    };
  }, [paper]);

  const handleToggleBookmark = async () => {
    if (!paper) return;
    const prev = isBookmarked;
    setIsBookmarked(!prev);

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
      prev
    );

    if (!res.ok) {
      setIsBookmarked(prev);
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
      title: prev ? "Removed from collections" : "Saved to collections",
      description: paper.title,
    });
  };

  const handleCopyCitation = async () => {
    if (!paper) return;
    try {
      await navigator.clipboard.writeText(
        formatPaperCitation(paper, citationStyle)
      );
      toaster.create({
        type: "success",
        title: `${citationStyle} citation copied`,
        description: "Ready to paste into your document.",
      });
    } catch {
      toaster.create({
        type: "error",
        title: "Could not copy citation",
      });
    }
  };

  const handleCopyDatabaseQuery = async (database: string, query: string) => {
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

  if (isLoading) {
    return (
      <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
        <Stack gap={6}>
          <Skeleton height="32px" width="160px" />
          <Box layerStyle="surface" p={6} borderWidth="1px" borderColor="border">
            <Skeleton height="28px" width="80%" mb={4} />
            <Skeleton height="16px" width="50%" mb={6} />
            <Skeleton height="120px" width="100%" />
          </Box>
        </Stack>
      </Box>
    );
  }

  if (loadError || !paper) {
    return (
      <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
        <Stack gap={5}>
          <Button
            size="sm"
            variant="ghost"
            alignSelf="start"
            onClick={() => router.back()}
          >
            <LuArrowLeft size={15} />
            Back
          </Button>
          <ErrorBanner
            title="Paper unavailable"
            message={loadError ?? "No paper details available."}
          />
          <Link href="/search">
            <Button size="sm" variant="solid">
              Go to Search &amp; Discovery
            </Button>
          </Link>
        </Stack>
      </Box>
    );
  }

  const targetUrl = paper.url ?? paper.pdfUrl;
  const compareHref = targetUrl
    ? `/paper-comparison?paperA=${encodeURIComponent(targetUrl)}`
    : "/paper-comparison";

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
      <Stack gap={6}>
        <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
          <HStack gap={3} flexWrap="wrap">
            <Button size="sm" variant="ghost" onClick={() => router.back()}>
              <LuArrowLeft size={15} />
              Back
            </Button>
            {sourcePage === "search" && matchedQuery ? (
              <Text fontSize="xs" color="fg.muted">
                Matched for query:{" "}
                <Text as="span" fontWeight="semibold" color="fg.default">
                  &ldquo;{matchedQuery}&rdquo;
                </Text>
              </Text>
            ) : null}
          </HStack>

          <HStack gap={2} flexWrap="wrap">
            {paper.openAccess ? (
              <Badge
                bg="accent.subtle"
                color="accent"
                borderRadius="control"
                px={2.5}
                py={1}
                fontSize="xs"
              >
                Open access
              </Badge>
            ) : null}
            {sourcePage === "search" &&
            typeof paper.relevanceScore === "number" &&
            paper.relevanceScore > 0 ? (
              <Badge
                bg="bg.panel"
                color="fg.muted"
                borderWidth="1px"
                borderColor="border"
                borderRadius="control"
                px={2.5}
                py={1}
                fontSize="xs"
              >
                {Math.round(Math.max(0, Math.min(100, paper.relevanceScore)))}%
                match
              </Badge>
            ) : null}
            <Badge
              bg="info.subtle"
              color="info"
              borderWidth="1px"
              borderColor="border"
              borderRadius="control"
              px={2.5}
              py={1}
              fontSize="xs"
            >
              {paper.source}
            </Badge>
          </HStack>
        </Flex>

        {/* Main Paper Header Card */}
        <Box
          layerStyle="surface"
          bg="bg.panel"
          p={{ base: 5, md: 7 }}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
        >
          <Stack gap={4}>
            <HStack gap={2} flexWrap="wrap" color="fg.muted" fontSize="xs">
              {paper.venue ? <Text fontWeight="semibold">{paper.venue}</Text> : null}
              {paper.publicationYear ? (
                <Text>· {paper.publicationYear}</Text>
              ) : null}
              {typeof paper.citationCount === "number" ? (
                <Text>· {paper.citationCount.toLocaleString()} citations</Text>
              ) : null}
            </HStack>

            <Heading size={{ base: "xl", md: "2xl" }} color="fg.default" lineHeight="short">
              {paper.title}
            </Heading>

            {paper.authors.length > 0 ? (
              <HStack gap={2} flexWrap="wrap">
                {paper.authors.map((author, idx) => (
                  <Badge
                    key={`${author}-${idx}`}
                    bg="bg.subtle"
                    color="fg.default"
                    borderRadius="control"
                    px={2.5}
                    py={1}
                    fontSize="xs"
                    fontWeight="medium"
                  >
                    {author}
                  </Badge>
                ))}
              </HStack>
            ) : (
              <Text fontSize="xs" color="fg.subtle">
                Authors not listed in source metadata.
              </Text>
            )}

            <Flex
              pt={4}
              mt={1}
              borderTopWidth="1px"
              borderColor="border.subtle"
              gap={2.5}
              flexWrap="wrap"
            >
              <Button
                size="sm"
                variant={isBookmarked ? "solid" : "outline"}
                onClick={() => void handleToggleBookmark()}
              >
                <LuBookmark size={14} />
                {isBookmarked ? "Bookmarked" : "Bookmark"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowWorkspaceModal(true)}
              >
                <LuFolderPlus size={14} />
                Add to Workspace
              </Button>
              <Link href={compareHref}>
                <Button size="sm" variant="outline">
                  <LuSlidersVertical size={14} />
                  Compare Paper
                </Button>
              </Link>
              {paper.pdfUrl ? (
                <a href={paper.pdfUrl} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    Read PDF <LuArrowUpRight size={14} />
                  </Button>
                </a>
              ) : null}
              {paper.url ? (
                <a href={paper.url} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="solid">
                    Open Source <LuArrowUpRight size={14} />
                  </Button>
                </a>
              ) : null}
            </Flex>
          </Stack>
        </Box>

        {/* Abstract & Metadata Grid */}
        <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6} alignItems="start">
          <Stack gridColumn={{ lg: "span 2" }} gap={6}>
            {shouldExplainRelevance ? (
              <Box
                layerStyle="surface"
                bg="accent.subtle"
                p={6}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="accent.muted"
              >
                <Flex
                  justify="space-between"
                  align="center"
                  gap={2}
                  mb={3}
                  flexWrap="wrap"
                >
                  <HStack gap={2.5}>
                    <Flex
                      boxSize={8}
                      borderRadius="control"
                      align="center"
                      justify="center"
                      bg="accent.subtle"
                      color="accent"
                    >
                      <LuSparkles size={16} />
                    </Flex>
                    <Heading size="md" color="fg.default">
                      Why this paper is relevant
                    </Heading>
                  </HStack>

                  {relevanceQuery.data ? (
                    <Badge
                      bg="bg.panel"
                      color="fg.muted"
                      borderWidth="1px"
                      borderColor="border"
                      borderRadius="control"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                    >
                      {relevanceQuery.data.probedSource === "metadata"
                        ? "Metadata analysis"
                        : `${relevanceQuery.data.probedSource.toUpperCase()} probed`}
                    </Badge>
                  ) : null}
                </Flex>

                {relevanceQuery.isLoading ? (
                  <Stack gap={2.5}>
                    <Text fontSize="xs" color="fg.muted">
                      Probing paper contents against &ldquo;{matchedQuery}&rdquo;...
                    </Text>
                    <Skeleton height="16px" width="92%" />
                    <Skeleton height="16px" width="75%" />
                  </Stack>
                ) : relevanceQuery.isError ? (
                  <Text fontSize="xs" color="fg.muted">
                    Relevance summary is temporarily unavailable for this paper.
                  </Text>
                ) : relevanceQuery.data ? (
                  <Stack gap={3}>
                    <Text fontSize="sm" color="fg.default" lineHeight="tall">
                      {relevanceQuery.data.summary}
                    </Text>
                    {relevanceQuery.data.keyPoints.length > 0 ? (
                      <Stack gap={1.5} pl={4} as="ul" listStyleType="disc">
                        {relevanceQuery.data.keyPoints.map((point, idx) => (
                          <Box
                            as="li"
                            key={idx}
                            fontSize="xs"
                            color="fg.muted"
                            lineHeight="tall"
                          >
                            {point}
                          </Box>
                        ))}
                      </Stack>
                    ) : null}
                  </Stack>
                ) : null}
              </Box>
            ) : null}

            <Box
              layerStyle="surface"
              bg="bg.panel"
              p={6}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <HStack gap={2} mb={3}>
                <LuBookOpen size={16} />
                <Heading size="md" color="fg.default">
                  Abstract
                </Heading>
              </HStack>
              <Text
                fontSize="sm"
                color={paper.abstract ? "fg.default" : "fg.muted"}
                lineHeight="tall"
                whiteSpace="pre-line"
              >
                {paper.abstract ||
                  "No abstract is available from the source metadata for this paper."}
              </Text>
            </Box>

            <Box
              layerStyle="surface"
              bg="bg.panel"
              p={6}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <Flex
                justify="space-between"
                align="center"
                gap={2}
                mb={3}
                flexWrap="wrap"
              >
                <Heading size="sm" color="fg.default">
                  Formatted Citation
                </Heading>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => void handleCopyCitation()}
                >
                  <LuCopy size={13} />
                  Copy {citationStyle}
                </Button>
              </Flex>

              <HStack gap={1.5} mb={3} flexWrap="wrap">
                {CITATION_STYLES.map((style) => (
                  <Button
                    key={style}
                    size="xs"
                    variant={citationStyle === style ? "solid" : "outline"}
                    onClick={() => setCitationStyle(style)}
                  >
                    {style}
                  </Button>
                ))}
              </HStack>

              <Box
                p={3.5}
                borderRadius="control"
                bg="bg.canvas"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Text
                  fontSize="xs"
                  color="fg.muted"
                  lineHeight="relaxed"
                  whiteSpace="pre-wrap"
                  fontFamily={citationStyle === "BibTeX" ? "mono" : "body"}
                >
                  {formatPaperCitation(paper, citationStyle)}
                </Text>
              </Box>
            </Box>

            <Box
              layerStyle="surface"
              bg="bg.panel"
              p={6}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <HStack gap={2} mb={1}>
                <Box color="accent">
                  <LuDatabase size={16} />
                </Box>
                <Heading size="sm" color="fg.default">
                  Reproducible Database Queries
                </Heading>
              </HStack>
              <Text fontSize="xs" color="fg.muted" mb={3.5}>
                Copy any native database query below to reproduce finding this
                paper directly in its source database.
              </Text>

              {paper.databaseQueries && paper.databaseQueries.length > 0 ? (
                <Stack gap={2.5}>
                  {paper.databaseQueries.map((entry, idx) => (
                    <Box
                      key={`${entry.database}-${entry.query}-${idx}`}
                      p={3.5}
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
                          {entry.workspaceName ? (
                            <Badge
                              bg="accent.subtle"
                              color="accent"
                              borderRadius="control"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                            >
                              {entry.workspaceName}
                            </Badge>
                          ) : null}
                        </HStack>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            void handleCopyDatabaseQuery(
                              entry.database,
                              entry.query
                            )
                          }
                        >
                          <LuCopy size={12} />
                          Copy query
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

                      {entry.originalQuery ? (
                        <Text fontSize="2xs" color="fg.subtle" mt={1.5}>
                          From search:{" "}
                          <Text as="span" fontWeight="medium" color="fg.muted">
                            &ldquo;{entry.originalQuery}&rdquo;
                          </Text>
                        </Text>
                      ) : null}
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Text fontSize="xs" color="fg.subtle">
                  No saved database queries are linked to this paper yet. Run a
                  search in Search &amp; Discovery to record its source query.
                </Text>
              )}
            </Box>
          </Stack>

          {/* Metadata Sidebar */}
          <Box
            layerStyle="surface"
            bg="bg.panel"
            p={5}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Heading size="sm" color="fg.default" mb={4}>
              Paper Metadata
            </Heading>
            <Stack gap={3}>
              {[
                { label: "Source Database", value: paper.source },
                {
                  label: "Publication Year",
                  value: paper.publicationYear
                    ? String(paper.publicationYear)
                    : "Not specified",
                },
                { label: "Venue", value: paper.venue || "Not specified" },
                { label: "DOI", value: paper.doi || "Not available" },
                {
                  label: "Access",
                  value: paper.openAccess ? "Open access" : "Standard / Unknown",
                },
                {
                  label: "Citations",
                  value:
                    typeof paper.citationCount === "number"
                      ? paper.citationCount.toLocaleString()
                      : "N/A",
                },
              ].map((row) => (
                <Box
                  key={row.label}
                  p={3}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Text
                    fontSize="2xs"
                    fontWeight="semibold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.subtle"
                  >
                    {row.label}
                  </Text>
                  <Text
                    fontSize="xs"
                    fontWeight="medium"
                    color="fg.default"
                    mt={0.5}
                    wordBreak="break-word"
                  >
                    {row.value}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Box>
        </SimpleGrid>
      </Stack>

      <AddToWorkspaceModal
        paper={showWorkspaceModal ? paper : null}
        workspaces={workspaces}
        onClose={() => setShowWorkspaceModal(false)}
      />
    </Box>
  );
}
