import { getCurrentUser } from "@/utils/auth.actions";
import { getWorkspaceById } from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LuArrowLeft, LuUsers } from "react-icons/lu";
import { WorkspaceDetailView } from "./workspace-detail-view";

export const instant = false;

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const { workspaceId } = await params;
  const parsedId = Number(workspaceId);
  const workspace =
    Number.isInteger(parsedId) && parsedId > 0
      ? await getWorkspaceById(parsedId)
      : null;

  if (!workspace) {
    return (
      <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={6} pb={10}>
        <Flex
          layerStyle="surface"
          p={10}
          direction="column"
          align="center"
          textAlign="center"
          gap={3}
          borderWidth="1px"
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
            Workspace not found
          </Heading>
          <Text fontSize="sm" color="fg.muted">
            This workspace is unavailable or you do not have access to it.
          </Text>
          <Link href="/shared-workspaces">
            <Button size="sm" variant="solid">
              View All Workspaces
            </Button>
          </Link>
        </Flex>
      </Box>
    );
  }

  const roleLabel =
    workspace.role.charAt(0).toUpperCase() +
    workspace.role.slice(1).toLowerCase();

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={10}>
      <Stack gap={6}>
        <Box>
          <Link href="/shared-workspaces">
            <Button size="xs" variant="ghost" mb={3}>
              <LuArrowLeft size={14} />
              Back to Shared Workspaces
            </Button>
          </Link>
          <Flex
            justify="space-between"
            align={{ base: "start", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap={3}
          >
            <Stack gap={1}>
              <Text
                fontSize="xs"
                fontWeight="semibold"
                letterSpacing="wider"
                textTransform="uppercase"
                color="fg.muted"
              >
                {workspace.researchDomain || "COLLABORATIVE WORKSPACE"}
              </Text>
              <Heading
                size="3xl"
                fontWeight="bold"
                color="fg.default"
                display="flex"
                alignItems="baseline"
              >
                {workspace.name}
                <Box as="span" color="accent" ml={0.5}>
                  .
                </Box>
              </Heading>
              <Text fontSize="sm" color="fg.muted" maxW="xl">
                {workspace.description ||
                  "Shared research papers, available citations, and team members."}
              </Text>
            </Stack>

            <Badge
              bg="accent.subtle"
              color="accent"
              borderWidth="1px"
              borderColor="accent.muted"
              borderRadius="control"
              px={3}
              py={1}
              fontSize="xs"
              fontWeight="semibold"
            >
              {roleLabel}
            </Badge>
          </Flex>
        </Box>

        <WorkspaceDetailView workspace={workspace} />
      </Stack>
    </Box>
  );
}
