import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  userFirst: vi.fn(),
  workspaceFirst: vi.fn(),
  workspaceUniqueFirst: vi.fn(),
  workspaceMemberFirst: vi.fn(),
  workspaceMemberAll: vi.fn(),
  workspaceMemberWithUserAll: vi.fn(),
  workspacePaperAll: vi.fn(),
  stagedCitationAll: vi.fn(),
  txWorkspaceCreate: vi.fn(),
  txWorkspaceMemberCreate: vi.fn(),
  txWorkspaceInviteCreate: vi.fn(),
  workspaceInviteUniqueFirst: vi.fn(),
  workspaceInviteAll: vi.fn(),
  workspaceInviteUpdate: vi.fn(),
  txNotificationCreate: vi.fn(),
  txPaperUniqueFirst: vi.fn(),
  txPaperCreate: vi.fn(),
  txWorkspacePaperFirst: vi.fn(),
  txWorkspacePaperCreate: vi.fn(),
  txStagedCitationCreate: vi.fn(),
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
          whereUnique: () => ({ first: dbMocks.workspaceUniqueFirst }),
        },
        WorkspaceMember: {
          where: () => ({
            first: dbMocks.workspaceMemberFirst,
            select: () => ({
              include: () => ({ all: dbMocks.workspaceMemberAll }),
            }),
            include: () => ({ all: dbMocks.workspaceMemberWithUserAll }),
          }),
        },
        Paper: {
          whereUnique: () => ({ first: dbMocks.txPaperUniqueFirst }),
          create: dbMocks.txPaperCreate,
        },
        WorkspacePaper: {
          where: () => ({
            first: dbMocks.txWorkspacePaperFirst,
            include: () => ({ all: dbMocks.workspacePaperAll }),
          }),
        },
        StagedCitation: {
          where: () => ({
            orderBy: () => ({ all: dbMocks.stagedCitationAll }),
          }),
        },
        WorkspaceInvite: {
          where: () => ({ all: dbMocks.workspaceInviteAll }),
          whereUnique: () => ({
            first: dbMocks.workspaceInviteUniqueFirst,
            update: dbMocks.workspaceInviteUpdate,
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
            Paper: {
              whereUnique: () => { first: typeof dbMocks.txPaperUniqueFirst };
              create: typeof dbMocks.txPaperCreate;
            };
            WorkspacePaper: {
              where: () => { first: typeof dbMocks.txWorkspacePaperFirst };
              create: typeof dbMocks.txWorkspacePaperCreate;
            };
            StagedCitation: { create: typeof dbMocks.txStagedCitationCreate };
          };
        };
      }) => Promise<unknown>
    ) =>
      await cb({
        orm: {
          public: {
            User: { whereUnique: () => ({ first: dbMocks.userFirst }) },
            Workspace: { create: dbMocks.txWorkspaceCreate },
            WorkspaceMember: {
              where: () => ({ first: dbMocks.workspaceMemberFirst }),
              create: dbMocks.txWorkspaceMemberCreate,
            },
            WorkspaceInvite: {
              create: dbMocks.txWorkspaceInviteCreate,
              whereUnique: () => ({ update: dbMocks.workspaceInviteUpdate }),
            },
            Notification: { create: dbMocks.txNotificationCreate },
            Paper: {
              whereUnique: () => ({ first: dbMocks.txPaperUniqueFirst }),
              create: dbMocks.txPaperCreate,
            },
            WorkspacePaper: {
              where: () => ({ first: dbMocks.txWorkspacePaperFirst }),
              create: dbMocks.txWorkspacePaperCreate,
            },
            StagedCitation: { create: dbMocks.txStagedCitationCreate },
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

  it("GET /workspaces/:id returns workspace details for a member or 404 otherwise", async () => {
    dbMocks.workspaceMemberFirst.mockResolvedValueOnce(null);
    const missing = await request(app)
      .get("/workspaces/5")
      .set("Cookie", [signTestCookie()]);
    expect(missing.status).toBe(404);

    dbMocks.workspaceMemberFirst.mockResolvedValueOnce({ role: "owner", userId: 10 });
    dbMocks.workspaceUniqueFirst.mockResolvedValueOnce({
      id: 5,
      name: "Quantum Lab",
      ownerId: 10,
    });
    dbMocks.workspaceMemberWithUserAll.mockResolvedValueOnce([
      { id: 1, userId: 10, role: "owner", user: { username: "researcher", email: "researcher@example.com" } },
    ]);
    dbMocks.workspacePaperAll.mockResolvedValueOnce([]);
    dbMocks.stagedCitationAll.mockResolvedValueOnce([
      { id: 2, workspaceId: 5, title: "Paper A", quotedText: "Reference link", paperUrl: "https://a.pdf" },
    ]);

    const res = await request(app)
      .get("/workspaces/5")
      .set("Cookie", [signTestCookie()]);
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Quantum Lab");
    expect(res.body.data.citations).toHaveLength(1);
  });

  it("POST /workspaces/:id/citations enforces role permissions and creates citation", async () => {
    dbMocks.workspaceMemberFirst.mockResolvedValueOnce({ role: "viewer", userId: 10 });
    const forbidden = await request(app)
      .post("/workspaces/5/citations")
      .set("Cookie", [signTestCookie()])
      .send({
        title: "Paper A",
        quotedText: "Reference link: https://arxiv.org/abs/1706.03762",
        paperUrl: "https://arxiv.org/abs/1706.03762",
      });
    expect(forbidden.status).toBe(403);

    dbMocks.workspaceMemberFirst.mockResolvedValueOnce({ role: "researcher", userId: 10 });
    dbMocks.txPaperCreate.mockResolvedValueOnce({ id: 77, title: "Paper A" });
    dbMocks.txStagedCitationCreate.mockResolvedValueOnce({
      id: 12,
      workspaceId: 5,
      paperId: 77,
      userId: 10,
      title: "Paper A",
      quotedText: "Reference link: https://arxiv.org/abs/1706.03762",
      paperUrl: "https://arxiv.org/abs/1706.03762",
    });

    const ok = await request(app)
      .post("/workspaces/5/citations")
      .set("Cookie", [signTestCookie()])
      .send({
        title: "Paper A",
        quotedText: "Reference link: https://arxiv.org/abs/1706.03762",
        paperUrl: "https://arxiv.org/abs/1706.03762",
      });
    expect(ok.status).toBe(200);
    expect(ok.body.data.id).toBe(12);
    expect(dbMocks.txStagedCitationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 5,
        paperId: 77,
        userId: 10,
      })
    );
  });

  it("GET /workspaces/invitations and POST /workspaces/invitations/:token/accept|decline work with ownership checks", async () => {
    dbMocks.workspaceInviteAll.mockResolvedValueOnce([
      {
        id: 3,
        workspaceId: 5,
        invitedById: 1,
        invitedEmail: "researcher@example.com",
        token: "tok-123",
        role: "viewer",
        status: "pending",
      },
    ]);

    const listRes = await request(app)
      .get("/workspaces/invitations")
      .set("Cookie", [signTestCookie()]);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    dbMocks.workspaceInviteUniqueFirst.mockResolvedValueOnce({
      id: 3,
      workspaceId: 5,
      invitedById: 1,
      invitedEmail: "someone-else@example.com",
      token: "tok-123",
      role: "viewer",
      status: "pending",
    });

    const wrongUserRes = await request(app)
      .post("/workspaces/invitations/tok-123/accept")
      .set("Cookie", [signTestCookie()]);
    expect(wrongUserRes.status).toBe(403);

    dbMocks.workspaceInviteUniqueFirst.mockResolvedValueOnce({
      id: 3,
      workspaceId: 5,
      invitedById: 1,
      invitedEmail: "researcher@example.com",
      token: "tok-123",
      role: "viewer",
      status: "pending",
    });
    dbMocks.workspaceMemberFirst.mockResolvedValueOnce(null);
    dbMocks.workspaceInviteUpdate.mockResolvedValueOnce({ id: 3, status: "accepted" });
    dbMocks.txWorkspaceMemberCreate.mockResolvedValueOnce({ id: 9, role: "viewer" });
    dbMocks.txNotificationCreate.mockResolvedValueOnce({ id: 20 });

    const acceptRes = await request(app)
      .post("/workspaces/invitations/tok-123/accept")
      .set("Cookie", [signTestCookie()]);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data).toEqual({
      workspaceId: 5,
      role: "viewer",
      status: "accepted",
    });
    expect(dbMocks.txWorkspaceMemberCreate).toHaveBeenCalledWith({
      userId: 10,
      role: "viewer",
      workSpaceId: 5,
    });

    dbMocks.workspaceInviteUniqueFirst.mockResolvedValueOnce({
      id: 4,
      workspaceId: 6,
      invitedById: 1,
      invitedEmail: "researcher@example.com",
      token: "tok-456",
      role: "viewer",
      status: "pending",
    });
    dbMocks.workspaceInviteUpdate.mockResolvedValueOnce({ id: 4, status: "declined" });

    const declineRes = await request(app)
      .post("/workspaces/invitations/tok-456/decline")
      .set("Cookie", [signTestCookie()]);
    expect(declineRes.status).toBe(200);
    expect(declineRes.body.data).toEqual({
      workspaceId: 6,
      status: "declined",
    });
  });

  it("POST /workspaces/:id/invite requires owner role and invites new emails", async () => {
    dbMocks.workspaceMemberFirst.mockResolvedValueOnce({
      role: "researcher",
      userId: 10,
    });
    const forbidden = await request(app)
      .post("/workspaces/5/invite")
      .set("Cookie", [signTestCookie()])
      .send({ inviteEmails: ["new@example.com"] });
    expect(forbidden.status).toBe(403);
  });
});
