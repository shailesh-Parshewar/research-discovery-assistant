import crypto from "node:crypto";
import type {
  addWorkspacePaperSchema,
  createWorkspaceSchema,
  inviteMembersSchema,
  stageCitationSchema,
  updateMemberRoleSchema,
} from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { db } from "../prisma/db";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import {
  addPaperToWorkspaceDb,
  createNotification,
  getPendingInvitesForEmail,
  getWorkspaceDetailForUser,
  getWorkspaceInviteByToken,
  getWorkspaceMembership,
  getWorkspacesFromUser,
  getWorkspaceWithName,
  stageCitationInWorkspaceDb,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
} from "./db.utils";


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

const CAN_WRITE_ROLES = new Set(["owner", "researcher"]);

export const getWorkspaceDetail: AuthenticatedRequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ error: "Invalid workspace id" });
    }

    const detail = await getWorkspaceDetailForUser(workspaceId, user.userId);
    if (!detail) {
      return res.status(404).json({ error: "Workspace not found" });
    }

    return res.status(200).json({ message: "ok", data: detail });
  } catch (error) {
    console.log("Error (getWorkspaceDetail):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const addWorkspacePaper: AuthenticatedValidatedRequestHandler<
  typeof addWorkspacePaperSchema,
  { id: string }
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ error: "Invalid workspace id" });
    }

    const membership = await getWorkspaceMembership(workspaceId, user.userId);
    if (!membership) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    if (!CAN_WRITE_ROLES.has(membership.role.toLowerCase())) {
      return res
        .status(403)
        .json({ error: "You do not have permission to add papers to this workspace" });
    }

    const paper = await addPaperToWorkspaceDb(workspaceId, user.userId, req.body);

    try {
      const [workspace, members] = await Promise.all([
        Workspace.whereUnique({ id: workspaceId }).first(),
        WorkspaceMember.where({ workSpaceId: workspaceId }).all(),
      ]);
      const wsName = workspace?.name ?? `Workspace #${workspaceId}`;
      for (const member of members) {
        if (member.userId === user.userId) continue;
        await createNotification({
          userId: member.userId,
          type: "paper_added",
          title: `New paper in ${wsName}`,
          message: `${user.username} added "${paper.title}" to "${wsName}".`,
          link: `/shared-workspaces/${workspaceId}`,
          metadata: { workspaceId, paperId: paper.id },
        });
      }
    } catch (notifyError) {
      console.log("paper_added notification skipped:", notifyError);
    }

    return res.status(200).json({ message: "ok", data: paper });
  } catch (error) {
    console.log("Error (addWorkspacePaper):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const stageWorkspaceCitation: AuthenticatedValidatedRequestHandler<
  typeof stageCitationSchema,
  { id: string }
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ error: "Invalid workspace id" });
    }

    const membership = await getWorkspaceMembership(workspaceId, user.userId);
    if (!membership) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    if (!CAN_WRITE_ROLES.has(membership.role.toLowerCase())) {
      return res
        .status(403)
        .json({ error: "You do not have permission to add citations to this workspace" });
    }

    const citation = await stageCitationInWorkspaceDb(
      workspaceId,
      user.userId,
      req.body
    );
    return res.status(200).json({ message: "ok", data: citation });
  } catch (error) {
    console.log("Error (stageWorkspaceCitation):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

async function resolvePendingInviteForUser(
  token: string | string[] | undefined,
  userEmail: string
) {
  const rawToken = Array.isArray(token) ? token[0] : token;
  const trimmedToken = rawToken?.trim();
  if (!trimmedToken) {
    return { status: 400 as const, error: "Invite token is required" };
  }

  const invite = await getWorkspaceInviteByToken(trimmedToken);
  if (!invite) {
    return { status: 404 as const, error: "Workspace invitation not found" };
  }
  if (invite.invitedEmail.toLowerCase() !== userEmail.toLowerCase()) {
    return {
      status: 403 as const,
      error: "This invitation was sent to a different email address",
    };
  }
  if (invite.status !== "pending") {
    return {
      status: 409 as const,
      error: `Invitation has already been ${invite.status}`,
    };
  }

  return { status: 200 as const, invite };
}

export const getPendingWorkspaceInvitations: AuthenticatedRequestHandler = async (
  _req,
  res
) => {
  try {
    const user = res.locals.user;
    const invitations = await getPendingInvitesForEmail(user.email);
    return res.status(200).json({ message: "ok", data: invitations });
  } catch (error) {
    console.log("Error (getPendingWorkspaceInvitations):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const acceptWorkspaceInvite: AuthenticatedRequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;
    const resolved = await resolvePendingInviteForUser(
      req.params.token,
      user.email
    );
    if (resolved.status !== 200) {
      return res.status(resolved.status).json({ error: resolved.error });
    }

    const { invite } = resolved;

    await db.transaction(async (tx) => {
      await tx.orm.public.WorkspaceInvite.whereUnique({ id: invite.id }).update(
        { status: "accepted" }
      );

      const existingMember = await tx.orm.public.WorkspaceMember.where({
        workSpaceId: invite.workspaceId,
        userId: user.userId,
      }).first();

      if (!existingMember) {
        await tx.orm.public.WorkspaceMember.create({
          userId: user.userId,
          role: invite.role,
          workSpaceId: invite.workspaceId,
        });
      }

      await tx.orm.public.Notification.create({
        userId: invite.invitedById,
        type: "workspace_accepted",
        status: "unread",
        title: "Workspace invitation accepted",
        message: `${user.username} accepted your workspace invitation.`,
        link: `/shared-workspaces/${invite.workspaceId}`,
        metadata: {
          workspaceId: invite.workspaceId,
          acceptedByUserId: user.userId,
        } as never,
      });
    });

    return res.status(200).json({
      message: "ok",
      data: {
        workspaceId: invite.workspaceId,
        role: invite.role,
        status: "accepted",
      },
    });
  } catch (error) {
    console.log("Error (acceptWorkspaceInvite):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const declineWorkspaceInvite: AuthenticatedRequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;
    const resolved = await resolvePendingInviteForUser(
      req.params.token,
      user.email
    );
    if (resolved.status !== 200) {
      return res.status(resolved.status).json({ error: resolved.error });
    }

    const { invite } = resolved;
    await WorkspaceInvite.whereUnique({ id: invite.id }).update({
      status: "declined",
    });

    return res.status(200).json({
      message: "ok",
      data: {
        workspaceId: invite.workspaceId,
        status: "declined",
      },
    });
  } catch (error) {
    console.log("Error (declineWorkspaceInvite):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const inviteWorkspaceMembers: AuthenticatedValidatedRequestHandler<
  typeof inviteMembersSchema
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ error: "Invalid workspace id" });
    }

    const membership = await getWorkspaceMembership(workspaceId, user.userId);
    if (!membership) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    if (membership.role.toLowerCase() !== "owner") {
      return res
        .status(403)
        .json({ error: "Only workspace owners can invite new members" });
    }

    const workspace = await Workspace.whereUnique({ id: workspaceId }).first();
    if (!workspace) {
      return res.status(404).json({ error: "Workspace not found" });
    }

    const inviteRole = req.body.role ?? "viewer";
    const uniqueEmails = Array.from(
      new Set(req.body.inviteEmails.map((e) => e.trim().toLowerCase()))
    );
    const invited: string[] = [];
    const skipped: string[] = [];

    await db.transaction(async (tx) => {
      for (const invitedEmail of uniqueEmails) {
        const invitedUser = await tx.orm.public.User.whereUnique({
          email: invitedEmail,
        }).first();

        if (invitedUser) {
          const existingMember = await tx.orm.public.WorkspaceMember.where({
            workSpaceId: workspaceId,
            userId: invitedUser.id,
          }).first();
          if (existingMember) {
            skipped.push(invitedEmail);
            continue;
          }
        }

        const existingInvite = await tx.orm.public.WorkspaceInvite.where({
          workspaceId,
          invitedEmail,
          status: "pending",
        }).first();
        if (existingInvite) {
          skipped.push(invitedEmail);
          continue;
        }

        const token = crypto.randomUUID();
        await tx.orm.public.WorkspaceInvite.create({
          workspaceId,
          invitedById: user.userId,
          invitedEmail,
          token,
          role: inviteRole,
          status: "pending",
        });

        if (invitedUser) {
          await tx.orm.public.Notification.create({
            userId: invitedUser.id,
            type: "workspace_invite",
            status: "unread",
            title: `Workspace invite: ${workspace.name}`,
            message: `${user.username} invited you to join "${workspace.name}" as a ${inviteRole}.`,
            link: "/shared-workspaces",
            metadata: {
              workspaceId,
              workspaceName: workspace.name,
              role: inviteRole,
              inviteToken: token,
            } as never,
          });
        }

        invited.push(invitedEmail);
      }
    });

    return res.status(200).json({
      message: "ok",
      data: { invited, skipped, role: inviteRole },
    });
  } catch (error) {
    console.log("Error (inviteWorkspaceMembers):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const updateWorkspaceMemberRole: AuthenticatedValidatedRequestHandler<
  typeof updateMemberRoleSchema,
  { id: string; memberId: string }
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    const memberId = Number(req.params.memberId);
    if (
      !Number.isInteger(workspaceId) ||
      workspaceId <= 0 ||
      !Number.isInteger(memberId) ||
      memberId <= 0
    ) {
      return res.status(400).json({ error: "Invalid workspace or member id" });
    }

    const membership = await getWorkspaceMembership(workspaceId, user.userId);
    if (!membership) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    if (membership.role.toLowerCase() !== "owner") {
      return res
        .status(403)
        .json({ error: "Only workspace owners can update member roles" });
    }

    const target = await WorkspaceMember.where({
      id: memberId,
      workSpaceId: workspaceId,
    }).first();
    if (!target) {
      return res.status(404).json({ error: "Member not found" });
    }
    if (target.role.toLowerCase() === "owner") {
      return res
        .status(400)
        .json({ error: "Cannot change the role of the workspace owner" });
    }

    await WorkspaceMember.whereUnique({ id: target.id }).update({
      role: req.body.role,
    });

    return res.status(200).json({
      message: "ok",
      data: { memberId: target.id, role: req.body.role },
    });
  } catch (error) {
    console.log("Error (updateWorkspaceMemberRole):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const removeWorkspaceMember: AuthenticatedRequestHandler<{
  id: string;
  memberId: string;
}> = async (req, res) => {
  try {
    const user = res.locals.user;
    const workspaceId = Number(req.params.id);
    const memberId = Number(req.params.memberId);
    if (
      !Number.isInteger(workspaceId) ||
      workspaceId <= 0 ||
      !Number.isInteger(memberId) ||
      memberId <= 0
    ) {
      return res.status(400).json({ error: "Invalid workspace or member id" });
    }

    const membership = await getWorkspaceMembership(workspaceId, user.userId);
    if (!membership) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    if (membership.role.toLowerCase() !== "owner") {
      return res
        .status(403)
        .json({ error: "Only workspace owners can remove members" });
    }

    const target = await WorkspaceMember.where({
      id: memberId,
      workSpaceId: workspaceId,
    }).first();
    if (!target) {
      return res.status(404).json({ error: "Member not found" });
    }
    if (target.role.toLowerCase() === "owner") {
      return res
        .status(400)
        .json({ error: "Cannot remove the workspace owner" });
    }

    await WorkspaceMember.whereUnique({ id: target.id }).delete();

    return res.status(200).json({
      message: "ok",
      data: { removed: true, memberId: target.id },
    });
  } catch (error) {
    console.log("Error (removeWorkspaceMember):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};