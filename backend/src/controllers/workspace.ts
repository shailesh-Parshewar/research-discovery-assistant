import type { AuthenticatedValidatedRequestHandler, ValidatedRequestHandler } from "../middleware/auth";
import type { createWorkspaceSchema } from "../middleware/auth.schema";
import { db } from "../prisma/db";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import { getWorkspacesFromUser, getWorkspaceWithName, Workspace } from "./db.utils";


export const getWorkspaceList: AuthenticatedRequestHandler = async (req, res) => {
    try {
        const user = res.locals.user;
        const workspaces = await getWorkspacesFromUser(user.userId);
        return res.status(200).json({ message: "ok", data: workspaces })
    } catch (error) {
        console.log("Error : ", error)
        return res.status(500).json({ error: "Something went wrong" })
    }
}


export const createWorkspace:  AuthenticatedValidatedRequestHandler<typeof createWorkspaceSchema> = async (req, res) => {
    try {
        const user = res.locals.user;
        const workspace = req.body;
        // check if a workspace with the same name exists 
        const existingWorkspaces = await getWorkspaceWithName(workspace.name, user.userId)

        if(existingWorkspaces)return res.status(400).json({error: "you have already created a workspace with the same name"})

        const createdWorkspace = await db.transaction(async tx => {
            // create a workspace
            const createdWorkspace = await tx.orm.public.Workspace.create({
                name: workspace.name,
                ownerId : user.userId
            });
            // add the user as an owner
            await tx.orm.public.WorkspaceMember.create({
                userId: user.userId,
                role: "owner",
                workSpaceId: createdWorkspace.id
            })
            return createdWorkspace
        })

        return res.status(200).json({ message: "ok", data : createdWorkspace})
    } catch (error) {
        console.log("Error : ", error)
        return res.status(500).json({ error: "Something went wrong" })
    }
}