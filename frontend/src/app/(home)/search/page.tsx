import { getCurrentUser } from "@/utils/auth.actions";
import { getUserWorkspaces } from "@/utils/workspace.actions";
import { Box, Flex, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { ResearchDatabaseId } from "@/utils/search.actions";
import { SearchDiscoveryView } from "./search-discovery-view";

export const instant = false;

const page = async ({
  searchParams,
}: {
  searchParams?: Promise<{
    database?: string | string[];
    workspaceId?: string | string[];
  }>;
}) => {
  const [user, workspaces, resolvedParams] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
    searchParams ??
      Promise.resolve(
        {} as {
          database?: string | string[];
          workspaceId?: string | string[];
        }
      ),
  ]);
  if (!user) redirect("/sign-in");

  const rawDb = Array.isArray(resolvedParams?.database)
    ? resolvedParams.database[0]
    : resolvedParams?.database;
  const initialDatabase =
    typeof rawDb === "string" && rawDb.trim()
      ? (rawDb.trim() as ResearchDatabaseId)
      : null;

  const rawWsId = Array.isArray(resolvedParams?.workspaceId)
    ? resolvedParams.workspaceId[0]
    : resolvedParams?.workspaceId;
  const parsedWsId =
    typeof rawWsId === "string" && rawWsId.trim() ? Number(rawWsId) : NaN;
  const initialWorkspaceId =
    Number.isInteger(parsedWsId) && parsedWsId > 0 ? parsedWsId : null;

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={10}>
      <Stack gap={6}>
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "end" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
        >
          <Stack gap={1.5}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              letterSpacing="wider"
              textTransform="uppercase"
              color="fg.muted"
            >
              A LITTLE CURIOSITY. ENDLESS POSSIBILITIES.
            </Text>
            <Heading
              size="3xl"
              fontWeight="bold"
              color="fg.default"
              display="flex"
              alignItems="baseline"
            >
              Find your next breakthrough
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="xl">
              Discover the research that matters. Connect ideas. Move knowledge
              forward.
            </Text>
          </Stack>

          <HStack gap={2} flexShrink={0}>
            <Box boxSize={2} borderRadius="full" bg="accent" />
            <Text fontSize="xs" color="fg.muted" fontWeight="medium">
              200M+ papers, one search
            </Text>
          </HStack>
        </Flex>

        <Suspense fallback={null}>
          <SearchDiscoveryView
            workspaces={workspaces}
            initialDatabase={initialDatabase}
            initialWorkspaceId={initialWorkspaceId}
          />
        </Suspense>
      </Stack>
    </Box>
  );
};

export default page;
