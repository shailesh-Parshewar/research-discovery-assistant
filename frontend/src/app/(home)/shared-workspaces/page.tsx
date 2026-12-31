import { getCurrentUser } from "@/utils/auth.actions";
import {
  getRecentWorkspaces,
  getUserWorkspaces,
  getWorkspaceInvitations,
} from "@/utils/workspace.actions";
import { Box } from "@chakra-ui/react";
import { redirect } from "next/navigation";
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
      <SharedWorkspacesList
        workspaces={workspaces}
        recentWorkspaces={recentWorkspaces}
        initialInvitations={invitations}
        currentUsername={user.username || "Researcher"}
      />
    </Box>
  );
};

export default page;
