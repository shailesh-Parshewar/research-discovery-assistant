"use client";

import type { UserWorkspaceMembership } from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  InputGroup,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  LuCirclePlus,
  LuGlobe,
  LuLock,
  LuSearch,
  LuUsers,
} from "react-icons/lu";

type FilterTab = "all" | "owned" | "shared";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getRoleBadgeProps(role: string) {
  const normalized = role.toLowerCase();
  if (normalized === "owner") {
    return {
      bg: "accent.subtle",
      color: "accent",
      borderWidth: "1px",
      borderColor: "accent.muted",
    };
  }
  if (normalized === "editor" || normalized === "researcher") {
    return {
      bg: "info.subtle",
      color: "info",
      borderWidth: "1px",
      borderColor: "border",
    };
  }
  return {
    bg: "bg.subtle",
    color: "fg.muted",
    borderWidth: "1px",
    borderColor: "border",
  };
}

export function SharedWorkspacesList({
  workspaces,
}: {
  workspaces: UserWorkspaceMembership[];
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspaces.filter(({ role, workSpace }) => {
      const isOwner = role.toLowerCase() === "owner";
      if (filter === "owned" && !isOwner) return false;
      if (filter === "shared" && isOwner) return false;

      if (!q) return true;
      const haystack = [
        workSpace.name,
        workSpace.description ?? "",
        workSpace.researchDomain ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [workspaces, query, filter]);

  const ownedCount = workspaces.filter(
    (w) => w.role.toLowerCase() === "owner"
  ).length;
  const sharedCount = workspaces.length - ownedCount;

  return (
    <Stack gap={6}>
      {/* Filter & Search Toolbar */}
      <Flex
        justify="space-between"
        align={{ base: "stretch", md: "center" }}
        direction={{ base: "column", md: "row" }}
        gap={3}
      >
        <HStack gap={2} flexWrap="wrap">
          {(
            [
              { key: "all", label: `All (${workspaces.length})` },
              { key: "owned", label: `Owned by me (${ownedCount})` },
              { key: "shared", label: `Shared with me (${sharedCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Button
                key={tab.key}
                size="sm"
                variant={active ? "solid" : "outline"}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
              </Button>
            );
          })}
        </HStack>

        <InputGroup w={{ base: "full", md: "xs" }} startElement={<LuSearch />}>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter workspaces..."
            size="sm"
          />
        </InputGroup>
      </Flex>

      {/* Workspace Grid or Empty State */}
      {filtered.length === 0 ? (
        <Flex
          layerStyle="surface"
          p={8}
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
            <LuUsers size={22} />
          </Flex>
          <Heading size="md" color="fg.default">
            {workspaces.length === 0
              ? "No workspaces yet"
              : "No matching workspaces"}
          </Heading>
          <Text fontSize="sm" color="fg.muted" maxW="md">
            {workspaces.length === 0
              ? "Create your first collaborative workspace to organize papers, notes, and team members."
              : "Try clearing your search filter or switching tabs."}
          </Text>
          {workspaces.length === 0 ? (
            <Link href="/create-workspace">
              <Button size="sm" variant="solid" mt={1}>
                <LuCirclePlus />
                Create Workspace
              </Button>
            </Link>
          ) : null}
        </Flex>
      ) : (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
          {filtered.map(({ role, workSpace }) => {
            const roleLabel =
              role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
            const isShared = workSpace.visibility === "shared";

            return (
              <Flex
                key={workSpace.id}
                layerStyle="surface"
                p={5}
                direction="column"
                justify="space-between"
                gap={4}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
                _hover={{ borderColor: "border.hover", boxShadow: "elevated" }}
                transition="border-color 150ms ease, box-shadow 150ms ease"
              >
                <Stack gap={3}>
                  <Flex justify="space-between" align="center" gap={2}>
                    <Flex
                      boxSize={10}
                      borderRadius="control"
                      align="center"
                      justify="center"
                      bg="accent.subtle"
                      color="accent"
                      flexShrink={0}
                    >
                      <LuUsers size={18} />
                    </Flex>
                    <HStack gap={2}>
                      {workSpace.visibility ? (
                        <Badge
                          px={2}
                          py={0.5}
                          borderRadius="control"
                          fontSize="2xs"
                          bg="bg.subtle"
                          color="fg.muted"
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                        >
                          {isShared ? (
                            <LuGlobe size={11} />
                          ) : (
                            <LuLock size={11} />
                          )}
                          {isShared ? "Shared" : "Private"}
                        </Badge>
                      ) : null}
                      <Badge
                        px={2.5}
                        py={0.5}
                        borderRadius="control"
                        fontSize="xs"
                        fontWeight="semibold"
                        {...getRoleBadgeProps(role)}
                      >
                        {roleLabel}
                      </Badge>
                    </HStack>
                  </Flex>

                  <Box>
                    <Heading size="md" color="fg.default" lineClamp={2}>
                      {workSpace.name}
                    </Heading>
                    {workSpace.researchDomain ? (
                      <Text
                        fontSize="xs"
                        fontWeight="medium"
                        color="accent"
                        mt={1}
                        lineClamp={1}
                      >
                        {workSpace.researchDomain}
                      </Text>
                    ) : null}
                    <Text fontSize="sm" color="fg.muted" mt={2} lineClamp={3}>
                      {workSpace.description || "No description added yet."}
                    </Text>
                  </Box>
                </Stack>

                <Stack
                  gap={3}
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  pt={3}
                >
                  <Flex justify="space-between" align="center">
                    <Text fontSize="xs" color="fg.subtle">
                      Last updated
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      {formatDate(workSpace.updatedAt)}
                    </Text>
                  </Flex>

                  <Link href={`/shared-workspaces/${workSpace.id}`}>
                    <Button w="full" variant="solid" size="md">
                      Open Workspace
                    </Button>
                  </Link>
                </Stack>
              </Flex>
            );
          })}
        </SimpleGrid>
      )}
    </Stack>
  );
}
