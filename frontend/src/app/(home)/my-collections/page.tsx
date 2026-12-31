import { getCurrentUser } from "@/utils/auth.actions";
import { getUserWorkspaces } from "@/utils/workspace.actions";
import { redirect } from "next/navigation";
import { MyCollectionsView } from "./my-collections-view";

export const instant = false;

const page = async () => {
  const [user, workspaces] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
  ]);
  if (!user) redirect("/sign-in");

  return <MyCollectionsView workspaces={workspaces} />;
};

export default page;
