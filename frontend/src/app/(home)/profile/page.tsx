import { getCurrentUser } from "@/utils/auth.actions";
import { getUserWorkspaces } from "@/utils/workspace.actions";
import { redirect } from "next/navigation";
import { ProfileView } from "./profile-view";

export const instant = false;

const page = async () => {
  const [user, workspaces] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
  ]);
  if (!user) redirect("/sign-in");

  return <ProfileView user={user} workspacesCount={workspaces.length} />;
};

export default page;
