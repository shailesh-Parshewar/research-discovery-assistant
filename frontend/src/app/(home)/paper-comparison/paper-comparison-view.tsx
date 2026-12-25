"use client";

import { toaster } from "@/components/ui/toaster";
import type {
  ComparePapersRequest,
  PaperComparisonSource,
  PaperSummary,
} from "@/utils/paper.actions";
import { usePaperComparison } from "@/utils/use-paper-comparison";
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
  Table,
  Text,
} from "@chakra-ui/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LuArrowUpRight,
  LuCheck,
  LuFileText,
  LuGitCompareArrows,
  LuSparkles,
} from "react-icons/lu";

function PaperSummaryCard({
  label,
  summary,
  source,
}: {
  label: string;
  summary: PaperSummary;
  source: PaperComparisonSource;
}) {
  return (
    <Flex
      layerStyle="surface"
      p={6}
      direction="column"
      justify="space-between"
      gap={4}
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
      _hover={{ borderColor: "border.hover", boxShadow: "elevated" }}
      transition="border-color 150ms ease, box-shadow 150ms ease"
    >
      <Stack gap={4}>
        <Flex justify="space-between" align="center" gap={2}>
          <Badge
            bg="accent.subtle"
            color="accent"
            borderWidth="1px"
            borderColor="accent.muted"
            borderRadius="control"
            px={2.5}
            py={0.5}
            fontSize="xs"
            fontWeight="semibold"
          >
            {label}
          </Badge>
          <HStack gap={1.5}>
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
              {source.contentType.toUpperCase()}
            </Badge>
            {source.truncated ? (
              <Badge
                bg="warning.subtle"
                color="warning"
                borderRadius="control"
                px={2}
                py={0.5}
                fontSize="2xs"
              >
                Truncated
              </Badge>
            ) : null}
          </HStack>
        </Flex>

        <Heading size="md" color="fg.default" lineHeight="snug">
          {summary.title}
        </Heading>

        <Box>
          <Text fontSize="xs" fontWeight="semibold" color="fg.subtle" mb={1}>
            METHODOLOGY
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {summary.methodology}
          </Text>
        </Box>

        <Box>
          <Text fontSize="xs" fontWeight="semibold" color="fg.subtle" mb={1.5}>
            KEY CONTRIBUTIONS
          </Text>
          <Stack gap={1.5}>
            {summary.keyContributions.map((item, idx) => (
              <HStack key={idx} align="start" gap={2}>
                <Box color="accent" mt={0.5} flexShrink={0}>
                  <LuCheck size={14} />
                </Box>
                <Text fontSize="sm" color="fg.default">
                  {item}
                </Text>
              </HStack>
            ))}
          </Stack>
        </Box>

        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
          <Box
            p={3}
            borderRadius="control"
            bg="bg.canvas"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Text fontSize="xs" fontWeight="semibold" color="accent" mb={1}>
              Strengths
            </Text>
            <Stack gap={1}>
              {summary.strengths.map((s, idx) => (
                <Text key={idx} fontSize="xs" color="fg.muted">
                  • {s}
                </Text>
              ))}
            </Stack>
          </Box>

          <Box
            p={3}
            borderRadius="control"
            bg="bg.canvas"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Text fontSize="xs" fontWeight="semibold" color="fg.subtle" mb={1}>
              Limitations
            </Text>
            <Stack gap={1}>
              {summary.limitations.map((l, idx) => (
                <Text key={idx} fontSize="xs" color="fg.muted">
                  • {l}
                </Text>
              ))}
            </Stack>
          </Box>
        </SimpleGrid>
      </Stack>

      <Box borderTopWidth="1px" borderColor="border.subtle" pt={3}>
        <a href={source.url} target="_blank" rel="noreferrer">
          <Button size="sm" variant="outline" w="full">
            Open Source Document <LuArrowUpRight size={14} />
          </Button>
        </a>
      </Box>
    </Flex>
  );
}

export function PaperComparisonView() {
  const searchParams = useSearchParams();
  const initialPaperA = searchParams.get("paperA") ?? "";
  const initialPaperB = searchParams.get("paperB") ?? "";

  const [paperAUrl, setPaperAUrl] = useState(initialPaperA);
  const [paperBUrl, setPaperBUrl] = useState(initialPaperB);
  const [focus, setFocus] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submittedParams, setSubmittedParams] =
    useState<ComparePapersRequest | null>(() =>
      initialPaperA && initialPaperB
        ? { paperAUrl: initialPaperA, paperBUrl: initialPaperB }
        : null
    );

  const [lastSyncedUrls, setLastSyncedUrls] = useState(
    `${initialPaperA}::${initialPaperB}`
  );
  const currentUrlsKey = `${initialPaperA}::${initialPaperB}`;
  if (
    currentUrlsKey !== lastSyncedUrls &&
    initialPaperA &&
    initialPaperB
  ) {
    setLastSyncedUrls(currentUrlsKey);
    setPaperAUrl(initialPaperA);
    setPaperBUrl(initialPaperB);
    setSubmittedParams({
      paperAUrl: initialPaperA,
      paperBUrl: initialPaperB,
    });
  }

  const {
    data: result,
    error: queryError,
    isLoading,
    isFetching,
  } = usePaperComparison(submittedParams);

  useEffect(() => {
    if (queryError) {
      toaster.create({
        type: "error",
        title: "Comparison failed",
        description: queryError.message,
      });
    }
  }, [queryError]);

  const handleLoadSample = () => {
    setPaperAUrl("https://arxiv.org/pdf/2401.00001");
    setPaperBUrl("https://arxiv.org/pdf/2402.00001");
    setFocus("Compare methodology and key contributions");
    setValidationError(null);
  };

  const handleClear = () => {
    setPaperAUrl("");
    setPaperBUrl("");
    setFocus("");
    setValidationError(null);
    setSubmittedParams(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!paperAUrl.trim() || !paperBUrl.trim()) {
      setValidationError(
        "Please enter valid http/https URLs for both Paper A and Paper B."
      );
      return;
    }

    setSubmittedParams({
      paperAUrl: paperAUrl.trim(),
      paperBUrl: paperBUrl.trim(),
      ...(focus.trim() ? { focus: focus.trim() } : {}),
    });
  };

  const displayError = validationError ?? queryError?.message ?? null;
  const busy = isLoading || isFetching;

  return (
    <Stack gap={8}>
      {/* Input Form Card */}
      <Box
        layerStyle="surface"
        p={{ base: 5, md: 6 }}
        borderWidth="1px"
        borderStyle="solid"
        borderColor="border"
      >
        <form onSubmit={handleSubmit}>
          <Stack gap={5}>
            <Flex
              justify="space-between"
              align={{ base: "start", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={3}
            >
              <Box>
                <Heading size="md" color="fg.default">
                  Compare Two Research Papers
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Provide direct PDF or HTML paper URLs. Results are fetched
                  from the server and cached for this session.
                </Text>
              </Box>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={handleLoadSample}
                disabled={busy}
              >
                Load sample arXiv papers
              </Button>
            </Flex>

            {displayError ? (
              <Box
                px={4}
                py={3}
                borderRadius="control"
                borderWidth="1px"
                borderColor="danger"
                bg="colors.danger.50"
              >
                <Text fontSize="xs" fontWeight="semibold" color="colors.danger.600">
                  Unable to complete comparison
                </Text>
                <Text fontSize="xs" color="colors.danger.600" mt={0.5}>
                  {displayError}
                </Text>
                <Text fontSize="2xs" color="fg.muted" mt={1}>
                  Tip: Open-access URLs (arXiv, Europe PMC, or direct PDFs) work
                  best. If your session expired, sign in again to continue.
                </Text>
              </Box>
            ) : null}

            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              <Field.Root>
                <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                  Paper A URL
                </Field.Label>
                <Input
                  type="url"
                  value={paperAUrl}
                  onChange={(e) => setPaperAUrl(e.target.value)}
                  placeholder="https://arxiv.org/pdf/2401.00001"
                  size="lg"
                  required
                />
              </Field.Root>

              <Field.Root>
                <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                  Paper B URL
                </Field.Label>
                <Input
                  type="url"
                  value={paperBUrl}
                  onChange={(e) => setPaperBUrl(e.target.value)}
                  placeholder="https://arxiv.org/pdf/2402.00001"
                  size="lg"
                  required
                />
              </Field.Root>
            </SimpleGrid>

            <Field.Root>
              <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                Comparison Focus (Optional)
              </Field.Label>
              <Input
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                placeholder="e.g. Compare methodology, datasets, and limitations"
                size="md"
              />
            </Field.Root>

            <Flex justify="flex-end" gap={3}>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleClear}
                disabled={busy}
              >
                Clear
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="md"
                loading={busy}
                loadingText="Analyzing papers..."
              >
                <LuGitCompareArrows size={16} />
                Compare Papers
              </Button>
            </Flex>
          </Stack>
        </form>
      </Box>

      {/* Loading / Empty / Comparison Results */}
      {busy && !result ? (
        <Stack gap={5}>
          <Box layerStyle="surface" p={6} borderWidth="1px" borderColor="border">
            <Skeleton height="20px" width="30%" mb={3} />
            <Skeleton height="60px" width="100%" />
          </Box>
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
            <Box layerStyle="surface" p={6} borderWidth="1px" borderColor="border">
              <Skeleton height="24px" width="70%" mb={3} />
              <Skeleton height="120px" width="100%" />
            </Box>
            <Box layerStyle="surface" p={6} borderWidth="1px" borderColor="border">
              <Skeleton height="24px" width="70%" mb={3} />
              <Skeleton height="120px" width="100%" />
            </Box>
          </SimpleGrid>
        </Stack>
      ) : !result ? (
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
            <LuFileText size={22} />
          </Flex>
          <Heading size="md" color="fg.default">
            Enter two paper URLs to compare
          </Heading>
          <Text fontSize="sm" color="fg.muted" maxW="md">
            Paste two PDF or HTML paper links above—or select 2 papers in Search
            &amp; Discovery—to inspect methodologies, contributions, and
            differences side by side.
          </Text>
        </Flex>
      ) : (
        <Stack gap={6}>
          {/* Executive Summary & Verdict */}
          <Box
            layerStyle="surface"
            p={6}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Flex justify="space-between" align="center" mb={3} gap={2}>
              <HStack gap={2}>
                <Box color="accent">
                  <LuSparkles size={18} />
                </Box>
                <Heading size="md" color="fg.default">
                  Comparison Summary
                </Heading>
              </HStack>
              <Badge
                bg={result.usedLlm ? "accent.subtle" : "bg.subtle"}
                color={result.usedLlm ? "accent" : "fg.muted"}
                borderWidth="1px"
                borderColor={result.usedLlm ? "accent.muted" : "border"}
                borderRadius="control"
                px={2.5}
                py={0.5}
                fontSize="xs"
              >
                {result.usedLlm ? "AI Synthesized" : "Extraction Summary"}
              </Badge>
            </Flex>
            <Text fontSize="sm" color="fg.default" lineHeight="tall">
              {result.summary}
            </Text>
            <Box
              mt={4}
              p={3.5}
              borderRadius="control"
              bg="bg.canvas"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Text fontSize="xs" fontWeight="semibold" color="fg.subtle" mb={1}>
                VERDICT
              </Text>
              <Text fontSize="sm" color="fg.default">
                {result.verdict}
              </Text>
            </Box>
          </Box>

          {/* Paper A & Paper B Cards */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
            <PaperSummaryCard
              label="PAPER A"
              summary={result.paperA}
              source={result.sources.paperA}
            />
            <PaperSummaryCard
              label="PAPER B"
              summary={result.paperB}
              source={result.sources.paperB}
            />
          </SimpleGrid>

          {/* Similarities */}
          {result.similarities.length > 0 ? (
            <Box
              layerStyle="surface"
              p={6}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <Heading size="md" color="fg.default" mb={3}>
                Shared Themes &amp; Similarities
              </Heading>
              <Stack gap={2}>
                {result.similarities.map((sim, idx) => (
                  <HStack key={idx} align="start" gap={2.5}>
                    <Box color="accent" mt={0.5} flexShrink={0}>
                      <LuCheck size={15} />
                    </Box>
                    <Text fontSize="sm" color="fg.default">
                      {sim}
                    </Text>
                  </HStack>
                ))}
              </Stack>
            </Box>
          ) : null}

          {/* At a glance — Side-by-side Differences Table */}
          <Box
            layerStyle="surface"
            overflow="hidden"
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Box px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle">
              <Heading size="md" color="fg.default">
                At a glance
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Aligned side-by-side differences across key research dimensions.
              </Text>
            </Box>
            <Box overflowX="auto">
              <Table.Root size="md" variant="line">
                <Table.Header>
                  <Table.Row bg="bg.canvas">
                    <Table.ColumnHeader w="20%" fontWeight="semibold">
                      Research Dimension
                    </Table.ColumnHeader>
                    <Table.ColumnHeader w="40%" fontWeight="semibold">
                      Paper A · {result.paperA.title}
                    </Table.ColumnHeader>
                    <Table.ColumnHeader w="40%" fontWeight="semibold">
                      Paper B · {result.paperB.title}
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {result.differences.map((diff, idx) => (
                    <Table.Row key={`${diff.aspect}-${idx}`}>
                      <Table.Cell
                        fontWeight="semibold"
                        color="fg.default"
                        verticalAlign="top"
                      >
                        {diff.aspect}
                      </Table.Cell>
                      <Table.Cell color="fg.muted" verticalAlign="top">
                        {diff.paperA}
                      </Table.Cell>
                      <Table.Cell color="fg.muted" verticalAlign="top">
                        {diff.paperB}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Box>
          </Box>
        </Stack>
      )}
    </Stack>
  );
}
