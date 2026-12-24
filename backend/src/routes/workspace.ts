import { Router } from "express";
import { verifyAuthToken } from "../utils/jwt";
import { createWorkspace, getWorkspaceList } from "../controllers/workspace";
import { sanitizeWorkspace } from "../middleware/workspace";

const workspaceRouter = Router()

workspaceRouter.get("/", verifyAuthToken, getWorkspaceList)
workspaceRouter.post("/create", verifyAuthToken, sanitizeWorkspace, createWorkspace)
export default workspaceRouter;
