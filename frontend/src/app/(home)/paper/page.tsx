import { getCurrentUser } from "@/utils/auth.actions";
import { getUserWorkspaces } from "@/utils/workspace.actions";
import { redirect } from "next/navigation";
import { PaperDetailView } from "./paper-detail-view";

export const instant = false;

const page = async ({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; doi?: string }>;
}) => {
  const [user, workspaces, resolvedParams] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
    searchParams,
  ]);
  if (!user) redirect("/sign-in");

  const parsedId = resolvedParams.id ? Number(resolvedParams.id) : null;
  const initialPaperId =
    parsedId !== null && Number.isInteger(parsedId) && parsedId > 0
      ? parsedId
      : null;
  const initialDoi = resolvedParams.doi?.trim() || null;

  return (
    <PaperDetailView
      workspaces={workspaces}
      initialPaperId={initialPaperId}
      initialDoi={initialDoi}
    />
  );
};

export default page;
