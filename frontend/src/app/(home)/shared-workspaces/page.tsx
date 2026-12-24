import { getCurrentUser } from "@/utils/auth.actions";
import {
  getRecentWorkspaces,
  getUserWorkspaces,
  getWorkspaceInvitations,
} from "@/utils/workspace.actions";
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LuCirclePlus, LuSlidersHorizontal } from "react-icons/lu";
import { SharedWorkspacesList } from "./shared-workspaces-list";

export const instant = false;

const page = async () => {
  const [user, workspaces, recentWorkspaces, invitations] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
    getRecentWorkspaces(),
    getWorkspaceInvitations(),
  ]);
  if (!user) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={10}>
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
              GREAT RESEARCH IS A SHARED JOURNEY.
            </Text>
            <Heading
              size="3xl"
              fontWeight="bold"
              color="fg.default"
              display="flex"
              alignItems="baseline"
            >
              Shared Workspaces
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="xl">
              Manage the academic research spaces you own, contribute to, and
              visit most recently.
            </Text>
          </Stack>

          <HStack gap={2} flexShrink={0}>
            <Link href="/create-workspace">
              <Button variant="solid" size="md">
                <LuCirclePlus />
                Create Workspace
              </Button>
            </Link>
            <Link href="/create-workspace">
              <IconButton
                aria-label="Workspace options"
                variant="outline"
                size="md"
              >
                <LuSlidersHorizontal size={16} />
              </IconButton>
            </Link>
          </HStack>
        </Flex>

        <SharedWorkspacesList
          workspaces={workspaces}
          recentWorkspaces={recentWorkspaces}
          initialInvitations={invitations}
          currentUsername={user.username || "Researcher"}
        />
      </Stack>
    </Box>
  );
};

export default page;
