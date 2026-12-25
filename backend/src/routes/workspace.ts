import { Router } from "express";
import {
  addWorkspacePaper,
  createWorkspace,
  getWorkspaceDetail,
  getWorkspaceList,
  stageWorkspaceCitation,
} from "../controllers/workspace";
import {
  addWorkspacePaperSchema,
  stageCitationSchema,
} from "../middleware/schema";
import { validateBody } from "../middleware/validateBodySchema";
import { sanitizeWorkspace } from "../middleware/workspace";
import { verifyAuthToken } from "../utils/jwt";

const workspaceRouter = Router();

workspaceRouter.get("/", verifyAuthToken, getWorkspaceList);
workspaceRouter.post("/create", verifyAuthToken, sanitizeWorkspace, createWorkspace);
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

export default workspaceRouter;
