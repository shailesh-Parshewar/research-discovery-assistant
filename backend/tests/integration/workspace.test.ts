import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  userFirst: vi.fn(),
  workspaceFirst: vi.fn(),
  workspaceMemberAll: vi.fn(),
  txWorkspaceCreate: vi.fn(),
  txWorkspaceMemberCreate: vi.fn(),
  txWorkspaceInviteCreate: vi.fn(),
  txNotificationCreate: vi.fn(),
}));

vi.mock("../../src/prisma/db", () => ({
  db: {
    orm: {
      public: {
        User: {
          whereUnique: () => ({ first: dbMocks.userFirst }),
          create: vi.fn(),
        },
        Workspace: {
          where: () => ({ first: dbMocks.workspaceFirst }),
        },
        WorkspaceMember: {
          where: () => ({
            select: () => ({
              include: () => ({ all: dbMocks.workspaceMemberAll }),
            }),
          }),
        },
        SearchHistory: {
          create: vi.fn(),
        },
      },
    },
    transaction: async (
      cb: (tx: {
        orm: {
          public: {
            User: { whereUnique: () => { first: typeof dbMocks.userFirst } };
            Workspace: { create: typeof dbMocks.txWorkspaceCreate };
            WorkspaceMember: { create: typeof dbMocks.txWorkspaceMemberCreate };
            WorkspaceInvite: { create: typeof dbMocks.txWorkspaceInviteCreate };
            Notification: { create: typeof dbMocks.txNotificationCreate };
          };
        };
      }) => Promise<unknown>
    ) =>
      await cb({
        orm: {
          public: {
            User: { whereUnique: () => ({ first: dbMocks.userFirst }) },
            Workspace: { create: dbMocks.txWorkspaceCreate },
            WorkspaceMember: { create: dbMocks.txWorkspaceMemberCreate },
            WorkspaceInvite: { create: dbMocks.txWorkspaceInviteCreate },
            Notification: { create: dbMocks.txNotificationCreate },
          },
        },
      }),
  },
}));

import app from "../../src/app";

function signTestCookie(): string {
  const token = jwt.sign(
    { userId: 10, email: "researcher@example.com", username: "researcher" },
    process.env["JWT_SECRET"]!
  );
  return `token=${token}`;
}

describe("/workspace endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /workspace requires authentication and returns user workspaces", async () => {
    const unauth = await request(app).get("/workspace");
    expect(unauth.status).toBe(401);

    dbMocks.workspaceMemberAll.mockResolvedValue([
      { role: "owner", workSpace: { id: 1, name: "NLP Lab" } },
    ]);

    const res = await request(app)
      .get("/workspace")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("ok");
    expect(res.body.data).toHaveLength(1);
  });

  it("POST /workspaces/create validates input and rejects duplicate workspace names", async () => {
    const invalid = await request(app)
      .post("/workspaces/create")
      .set("Cookie", [signTestCookie()])
      .send({ name: "   ", description: "", researchDomain: "", visibility: "private", inviteEmails: [] });
    expect(invalid.status).toBe(400);

    dbMocks.workspaceFirst.mockResolvedValue({ id: 9, name: "NLP Lab" });
    const dup = await request(app)
      .post("/workspaces/create")
      .set("Cookie", [signTestCookie()])
      .send({
        name: "NLP Lab",
        description: "Workspace for transformer research",
        researchDomain: "ai",
        visibility: "private",
        inviteEmails: [],
      });
    expect(dup.status).toBe(400);
    expect(dup.body.error).toContain("already created a workspace");
  });

  it("POST /workspaces/create creates workspace, owner membership, invites, and notifications in a transaction", async () => {
    dbMocks.workspaceFirst.mockResolvedValue(null);
    dbMocks.txWorkspaceCreate.mockResolvedValue({
      id: 99,
      name: "Bioinformatics",
      ownerId: 10,
    });
    dbMocks.txWorkspaceMemberCreate.mockResolvedValue({ id: 1 });
    dbMocks.txWorkspaceInviteCreate.mockResolvedValue({ id: 1 });
    dbMocks.userFirst.mockResolvedValue({
      id: 22,
      email: "colleague@college.edu",
      username: "colleague",
    });
    dbMocks.txNotificationCreate.mockResolvedValue({ id: 1 });

    const res = await request(app)
      .post("/workspaces/create")
      .set("Cookie", [signTestCookie()])
      .send({
        name: "Bioinformatics",
        description: "",
        researchDomain: "bioinformatics",
        visibility: "shared",
        inviteEmails: ["colleague@college.edu"],
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "ok",
      data: { id: 99, name: "Bioinformatics", ownerId: 10 },
    });
    expect(dbMocks.txWorkspaceMemberCreate).toHaveBeenCalledWith({
      userId: 10,
      role: "owner",
      workSpaceId: 99,
    });
    expect(dbMocks.txWorkspaceInviteCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 99,
        invitedById: 10,
        invitedEmail: "colleague@college.edu",
        role: "viewer",
        status: "pending",
      })
    );
    expect(dbMocks.txNotificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 22,
        type: "workspace_invite",
        status: "unread",
      })
    );
  });
});
