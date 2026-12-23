import { getCurrentUser } from "@/utils/auth.actions";
import { Box } from "@chakra-ui/react";
import { redirect } from "next/navigation";
import { CreateWorkspaceForm } from "./create-workspace-form";

export const instant = false;

const CreateWorkspacePage = async () => {
  if (!(await getCurrentUser())) redirect("/sign-in");

  return (
    <Box bg="bg.canvas" minH="full">
      <CreateWorkspaceForm />
    </Box>
  );
};

export default CreateWorkspacePage;
