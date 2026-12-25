"use client";

import { AddToWorkspaceModal } from "@/app/(home)/search/add-to-workspace-modal";
import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import {
  fetchBookmarks,
  toggleBookmarkApi,
  type BookmarkItem,
} from "@/utils/bookmark.actions";
import { saveActivePaperForView } from "@/utils/paper-view";
import type { NormalizedPaper } from "@/utils/search.actions";
import type { UserWorkspaceMembership } from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  HStack,
  Input,
  SimpleGrid,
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
  LuCirclePlus,
  LuFolderPlus,
  LuSearch,
  LuTrash2,
} from "react-icons/lu";

function toNormalizedPaper(item: BookmarkItem): NormalizedPaper {
  return {
    source: "openalex",
    externalId: item.externalId,
    doi: item.doi ?? null,
    title: item.title,
    abstract: item.abstract ?? null,
    authors: item.authors ?? [],
    publicationYear: item.publicationYear ?? null,
    venue: item.venue ?? null,
    url: item.url ?? item.pdfUrl ?? null,
    pdfUrl: item.pdfUrl ?? null,
    citationCount: null,
    openAccess: Boolean(item.pdfUrl),
  };
}

export function MyCollectionsView({
  workspaces = [],
}: {
  workspaces?: UserWorkspaceMembership[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [venue, setVenue] = useState("");
  const [year, setYear] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [modalPaper, setModalPaper] = useState<NormalizedPaper | null>(null);

  useEffect(() => {
    let active = true;
    fetchBookmarks()
      .then((data) => {
        if (active) {
          setItems(data);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError("Unable to load your saved papers right now.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.venue ?? "").toLowerCase().includes(q) ||
        (item.authors ?? []).some((a) => a.toLowerCase().includes(q))
    );
  }, [items, filterText]);

  const handleAddPaper = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    if (!trimmedTitle) return;

    const parsedYear = year.trim() ? Number(year.trim()) : null;
    const payload: BookmarkItem = {
      externalId: `manual:${Date.now()}`,
      title: trimmedTitle,
      url: trimmedUrl || null,
      pdfUrl: trimmedUrl || null,
      venue: venue.trim() || null,
      publicationYear:
        parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
      authors: [],
    };

    setIsSaving(true);
    try {
      const res = await toggleBookmarkApi(payload, false);
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not add paper",
          description: "Check the title or URL and try again.",
        });
        return;
      }

      const refreshed = await fetchBookmarks();
      setItems(refreshed.length > 0 ? refreshed : [payload, ...items]);
      setTitle("");
      setUrl("");
      setVenue("");
      setYear("");
      setShowAddForm(false);
      void queryClient.invalidateQueries({ queryKey: ["collections-count"] });
      toaster.create({
        type: "success",
        title: "Saved to My Collections",
        description: trimmedTitle,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async (item: BookmarkItem) => {
    setRemovingId(item.externalId);
    try {
      const res = await toggleBookmarkApi(item, true);
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not remove paper",
          description: "Please try again.",
        });
        return;
      }

      setItems((prev) =>
        prev.filter((existing) => existing.externalId !== item.externalId)
      );
      void queryClient.invalidateQueries({ queryKey: ["collections-count"] });
      toaster.create({
        type: "success",
        title: "Removed from My Collections",
        description: item.title,
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
      <Stack gap={8}>
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "start" }}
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
              PERSONAL RESEARCH LIBRARY.
            </Text>
            <Heading
              size="3xl"
              fontWeight="bold"
              color="fg.default"
              display="flex"
              alignItems="baseline"
            >
              My Collections
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="xl">
              Your saved and bookmarked papers across search sessions, ready to
              revisit or share into a workspace.
            </Text>
          </Stack>

          <HStack gap={2} flexShrink={0}>
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              <LuCirclePlus />
              {showAddForm ? "Cancel" : "Add Paper"}
            </Button>
            <Link href="/search">
              <Button variant="solid" size="md">
                Discover Papers <LuArrowRight size={15} />
              </Button>
            </Link>
          </HStack>
        </Flex>

        {showAddForm ? (
          <Box
            layerStyle="surface"
            p={5}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <form onSubmit={(e) => void handleAddPaper(e)}>
              <Stack gap={4}>
                <Heading size="sm" color="fg.default">
                  Save a paper to My Collections
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Paper Title
                    </Field.Label>
                    <Input
                      size="sm"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Retrieval-Augmented Generation for LLMs"
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Paper URL (Optional)
                    </Field.Label>
                    <Input
                      type="url"
                      size="sm"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://arxiv.org/abs/2312.10997"
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Venue / Journal (Optional)
                    </Field.Label>
                    <Input
                      size="sm"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="e.g. NeurIPS"
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Publication Year (Optional)
                    </Field.Label>
                    <Input
                      type="number"
                      size="sm"
                      min={1900}
                      max={2100}
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="2024"
                    />
                  </Field.Root>
                </SimpleGrid>
                <Flex justify="flex-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="solid"
                    loading={isSaving}
                  >
                    Save to Collection
                  </Button>
                </Flex>
              </Stack>
            </form>
          </Box>
        ) : null}

        {loadError ? <ErrorBanner message={loadError} /> : null}

        <Flex
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
        >
          <HStack gap={2}>
            <Heading size="md" color="fg.default">
              Saved Papers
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
              placeholder="Filter saved papers..."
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

        {isLoading ? (
          <Stack gap={4}>
            {[1, 2, 3].map((idx) => (
              <Box
                key={idx}
                layerStyle="surface"
                p={5}
                borderWidth="1px"
                borderColor="border"
              >
                <Skeleton height="18px" width="60%" mb={2} />
                <Skeleton height="14px" width="40%" />
              </Box>
            ))}
          </Stack>
        ) : filteredItems.length === 0 ? (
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
              <LuBookmark size={22} />
            </Flex>
            <Heading size="md" color="fg.default">
              {items.length === 0
                ? "No papers in your collection yet"
                : "No saved papers match your filter"}
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="md">
              Bookmark papers from Search &amp; Discovery or add a paper link
              directly using the Add Paper button above.
            </Text>
            <Link href="/search">
              <Button size="sm" variant="solid" mt={1}>
                Explore Search &amp; Discovery
              </Button>
            </Link>
          </Flex>
        ) : (
          <Stack gap={4}>
            {filteredItems.map((item) => {
              const targetUrl = item.url ?? item.pdfUrl;
              const paperHref = item.id ? `/paper?id=${item.id}` : "/paper";
              return (
                <Box
                  key={item.externalId}
                  layerStyle="surface"
                  p={5}
                  cursor="pointer"
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor="border"
                  _hover={{
                    borderColor: "border.hover",
                    boxShadow: "elevated",
                  }}
                  transition="border-color 150ms ease, box-shadow 150ms ease"
                  onClick={() => {
                    saveActivePaperForView(toNormalizedPaper(item), {
                      sourcePage: "collections",
                    });
                    router.push(paperHref);
                  }}
                >
                  <Flex
                    justify="space-between"
                    align={{ base: "start", md: "center" }}
                    direction={{ base: "column", md: "row" }}
                    gap={4}
                  >
                    <Box flex={1}>
                      <HStack gap={2} mb={1} flexWrap="wrap">
                        {item.venue ? (
                          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                            {item.venue}
                          </Text>
                        ) : null}
                        {item.publicationYear ? (
                          <Text fontSize="xs" color="fg.subtle">
                            · {item.publicationYear}
                          </Text>
                        ) : null}
                        {item.doi ? (
                          <Badge
                            bg="bg.subtle"
                            color="fg.muted"
                            borderRadius="control"
                            px={2}
                            py={0.5}
                            fontSize="2xs"
                          >
                            DOI: {item.doi}
                          </Badge>
                        ) : null}
                      </HStack>

                      <Text
                        fontSize="md"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        <Link
                          href={item.id ? `/paper?id=${item.id}` : "/paper"}
                          onClick={() =>
                            saveActivePaperForView(toNormalizedPaper(item), {
                              sourcePage: "collections",
                            })
                          }
                        >
                          <Box
                            as="span"
                            _hover={{ color: "accent", textDecoration: "underline" }}
                          >
                            {item.title}
                          </Box>
                        </Link>
                      </Text>

                      {item.authors && item.authors.length > 0 ? (
                        <Text fontSize="xs" color="fg.muted" mt={1}>
                          {item.authors.slice(0, 4).join(", ")}
                          {item.authors.length > 4
                            ? ` +${item.authors.length - 4} more`
                            : ""}
                        </Text>
                      ) : null}

                      {item.abstract ? (
                        <Text
                          fontSize="xs"
                          color="fg.muted"
                          mt={2}
                          lineClamp={2}
                        >
                          {item.abstract}
                        </Text>
                      ) : null}
                    </Box>

                    <HStack
                      gap={2}
                      flexShrink={0}
                      flexWrap="wrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {targetUrl ? (
                        <a href={targetUrl} target="_blank" rel="noreferrer">
                          <Button size="xs" variant="outline">
                            Open Paper <LuArrowUpRight size={13} />
                          </Button>
                        </a>
                      ) : null}
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setModalPaper(toNormalizedPaper(item))}
                      >
                        <LuFolderPlus size={13} />
                        Add to Workspace
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        color="fg.error"
                        loading={removingId === item.externalId}
                        onClick={() => void handleRemove(item)}
                      >
                        <LuTrash2 size={13} />
                        Remove
                      </Button>
                    </HStack>
                  </Flex>
                </Box>
              );
            })}
          </Stack>
        )}
      </Stack>

      <AddToWorkspaceModal
        paper={modalPaper}
        workspaces={workspaces}
        onClose={() => setModalPaper(null)}
      />
    </Box>
  );
}
