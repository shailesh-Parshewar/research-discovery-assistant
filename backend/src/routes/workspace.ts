import { Router } from "express";
import {
  acceptWorkspaceInvite,
  addWorkspacePaper,
  createWorkspace,
  declineWorkspaceInvite,
  getPendingWorkspaceInvitations,
  getWorkspaceDetail,
  getWorkspaceList,
  inviteWorkspaceMembers,
  stageWorkspaceCitation,
} from "../controllers/workspace";
import {
  addWorkspacePaperSchema,
  inviteMembersSchema,
  stageCitationSchema,
} from "../middleware/schema";
import { validateBody } from "../middleware/validateBodySchema";
import { sanitizeWorkspace } from "../middleware/workspace";
import { verifyAuthToken } from "../utils/jwt";

const workspaceRouter = Router();

workspaceRouter.get("/", verifyAuthToken, getWorkspaceList);
workspaceRouter.post("/create", verifyAuthToken, sanitizeWorkspace, createWorkspace);
workspaceRouter.get("/invitations", verifyAuthToken, getPendingWorkspaceInvitations);
workspaceRouter.post(
  "/invitations/:token/accept",
  verifyAuthToken,
  acceptWorkspaceInvite
);
workspaceRouter.post(
  "/invitations/:token/decline",
  verifyAuthToken,
  declineWorkspaceInvite
);
workspaceRouter.get("/:id", verifyAuthToken, getWorkspaceDetail);
workspaceRouter.post(
  "/:id/papers",
  verifyAuthToken,
  validateBody(addWorkspacePaperSchema),
  addWorkspacePaper
);
workspaceRouter.post(
  "/:id/citations",
  verifyAuthToken,
  validateBody(stageCitationSchema),
  stageWorkspaceCitation
);
workspaceRouter.post(
  "/:id/invite",
  verifyAuthToken,
  validateBody(inviteMembersSchema),
  inviteWorkspaceMembers
);

export default workspaceRouter;
