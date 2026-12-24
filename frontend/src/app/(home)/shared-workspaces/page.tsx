import { getCurrentUser } from "@/utils/auth.actions";
import { getUserWorkspaces } from "@/utils/workspace.actions";
import { Box, Button, Flex, Heading, Stack, Text } from "@chakra-ui/react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LuCirclePlus } from "react-icons/lu";
import { SharedWorkspacesList } from "./shared-workspaces-list";

export const instant = false;

const page = async () => {
  const [user, workspaces] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
  ]);
  if (!user) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={8}>
      <Stack gap={6}>
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "end" }}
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
              COLLABORATIVE RESEARCH
            </Text>
            <Heading size="2xl" color="fg.default">
              Shared Workspaces
            </Heading>
            <Text fontSize="sm" color="fg.muted">
              Browse, filter, and open your collaborative research spaces.
            </Text>
          </Stack>

          <Link href="/create-workspace">
            <Button variant="solid" size="md">
              <LuCirclePlus />
              Create Workspace
            </Button>
          </Link>
        </Flex>

        <SharedWorkspacesList workspaces={workspaces} />
      </Stack>
    </Box>
  );
};

export default page;
