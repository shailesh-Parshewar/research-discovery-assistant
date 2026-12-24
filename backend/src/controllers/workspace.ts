import crypto from "node:crypto";
import type { createWorkspaceSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { db } from "../prisma/db";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import { getWorkspacesFromUser, getWorkspaceWithName } from "./db.utils";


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


export const createWorkspace: AuthenticatedValidatedRequestHandler<typeof createWorkspaceSchema> = async (req, res) => {
    try {
        const user = res.locals.user;
        const workspace = req.body;
        // check if a workspace with the same name exists 
        const existingWorkspaces = await getWorkspaceWithName(workspace.name, user.userId)

        if (existingWorkspaces) return res.status(400).json({ error: "you have already created a workspace with the same name" })

        const uniqueInviteEmails = Array.from(new Set(workspace.inviteEmails ?? []))
            .filter((email) => email !== user.email.toLowerCase());

        const createdWorkspace = await db.transaction(async tx => {
            // create a workspace
            const createdWorkspace = await tx.orm.public.Workspace.create({
                name: workspace.name,
                description: workspace.description || null,
                researchDomain: workspace.researchDomain || null,
                visibility: workspace.visibility,
                ownerId: user.userId
            });
            // add the user as an owner
            await tx.orm.public.WorkspaceMember.create({
                userId: user.userId,
                role: "owner",
                workSpaceId: createdWorkspace.id
            });

            // create invites and notify existing users
            for (const invitedEmail of uniqueInviteEmails) {
                const token = crypto.randomUUID();
                await tx.orm.public.WorkspaceInvite.create({
                    workspaceId: createdWorkspace.id,
                    invitedById: user.userId,
                    invitedEmail,
                    token,
                    role: "viewer",
                    status: "pending",
                });

                const invitedUser = await tx.orm.public.User.whereUnique({ email: invitedEmail }).first();
                if (invitedUser) {
                    await tx.orm.public.Notification.create({
                        userId: invitedUser.id,
                        type: "workspace_invite",
                        status: "unread",
                        title: `Workspace invite: ${createdWorkspace.name}`,
                        message: `${user.username} invited you to join "${createdWorkspace.name}".`,
                        link: "/shared-workspaces",
                        metadata: {
                            workspaceId: createdWorkspace.id,
                            workspaceName: createdWorkspace.name,
                            inviteToken: token,
                        } as never,
                    });
                }
            }

            return createdWorkspace
        })

        return res.status(200).json({ message: "ok", data: createdWorkspace })
    } catch (error) {
        console.log("Error : ", error)
        return res.status(500).json({ error: "Something went wrong" })
    }
}