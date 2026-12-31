"use client";

import type { NormalizedPaper } from "@/utils/search.actions";
import { Box, Button, Flex, HStack, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import {
  LuArrowRight,
  LuFileText,
  LuGitCompareArrows,
  LuX,
} from "react-icons/lu";

export function buildComparisonUrl(
  paperA: NormalizedPaper,
  paperB: NormalizedPaper
): string {
  const urlA = paperA.url ?? paperA.pdfUrl ?? "";
  const urlB = paperB.url ?? paperB.pdfUrl ?? "";
  const params = new URLSearchParams({
    paperA: urlA,
    paperB: urlB,
  });
  return `/paper-comparison?${params.toString()}`;
}

function formatPaperPill(paper: NormalizedPaper): string {
  const firstAuthor = paper.authors[0]?.trim();
  if (firstAuthor && paper.publicationYear) {
    return `${firstAuthor} · ${paper.publicationYear}`;
  }
  return paper.title.length > 28
    ? `${paper.title.slice(0, 28)}…`
    : paper.title;
}

export function ComparisonDock({
  selectedPapers,
  onRemove,
  onClear,
}: {
  selectedPapers: NormalizedPaper[];
  onRemove: (paper: NormalizedPaper) => void;
  onClear: () => void;
}) {
  const router = useRouter();

  if (selectedPapers.length === 0) return null;

  const canCompare = selectedPapers.length === 2;

  const handleCompare = () => {
    if (!canCompare) return;
    router.push(buildComparisonUrl(selectedPapers[0], selectedPapers[1]));
  };

  return (
    <Box
      position="sticky"
      bottom={4}
      zIndex={40}
      layerStyle="surface"
      bg="bg.panel"
      p={4}
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
      boxShadow="elevated"
    >
      <Flex
        justify="space-between"
        align={{ base: "stretch", md: "center" }}
        direction={{ base: "column", md: "row" }}
        gap={4}
      >
        <HStack gap={3}>
          <Flex
            boxSize={10}
            borderRadius="control"
            align="center"
            justify="center"
            bg="accent.subtle"
            color="accent"
            flexShrink={0}
          >
            <LuGitCompareArrows size={19} />
          </Flex>
          <Box>
            <Text fontSize="sm" fontWeight="semibold" color="fg.default">
              {selectedPapers.length} of 2 papers selected
            </Text>
            <Text fontSize="xs" color="fg.muted">
              Select 2 papers to compare side by side.
            </Text>
          </Box>
        </HStack>

        <HStack gap={2} flexWrap="wrap" flex={1}>
          {selectedPapers.map((paper) => (
            <Button
              key={`${paper.source}:${paper.externalId}`}
              size="xs"
              variant="outline"
              onClick={() => onRemove(paper)}
              title={paper.title}
            >
              <LuFileText size={12} />
              {formatPaperPill(paper)}
              <LuX size={12} />
            </Button>
          ))}
        </HStack>

        <HStack gap={2} flexShrink={0} justify="flex-end">
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
          <Button
            size="sm"
            variant="solid"
            disabled={!canCompare}
            onClick={handleCompare}
          >
            <LuGitCompareArrows size={15} />
            Compare Selected Papers
            <LuArrowRight size={14} />
          </Button>
        </HStack>
      </Flex>
    </Box>
  );
}
