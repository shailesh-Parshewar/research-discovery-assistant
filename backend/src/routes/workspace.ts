import { Router } from "express";
import { verifyAuthToken } from "../utils/jwt";
import { getWorkspaceList } from "../controllers/workspace";

const workspaceRouter = Router()

workspaceRouter.get("/", verifyAuthToken, getWorkspaceList)

export default workspaceRouter;
