import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  notificationAll: vi.fn(),
  notificationUpdate: vi.fn(),
  notificationWhere: vi.fn(),
}));

vi.mock("../../src/prisma/db", () => ({
  db: {
    orm: {
      public: {
        User: {
          whereUnique: () => ({ first: vi.fn() }),
          create: vi.fn(),
        },
        Workspace: {
          where: () => ({ first: vi.fn() }),
        },
        WorkspaceMember: {
          where: () => ({
            select: () => ({
              include: () => ({ all: vi.fn() }),
            }),
          }),
        },
        SearchHistory: {
          create: vi.fn(),
        },
        WorkspaceInvite: {
          whereUnique: () => ({ first: vi.fn() }),
        },
        Notification: {
          where: (clause: unknown) => {
            dbMocks.notificationWhere(clause);
            return {
              orderBy: () => ({ all: dbMocks.notificationAll }),
              update: dbMocks.notificationUpdate,
            };
          },
          create: vi.fn(),
        },
      },
    },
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

describe("/notifications endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /notifications requires auth and returns user notifications", async () => {
    const unauth = await request(app).get("/notifications");
    expect(unauth.status).toBe(401);

    dbMocks.notificationAll.mockResolvedValue([
      {
        id: 1,
        userId: 10,
        type: "workspace_invite",
        status: "unread",
        title: "Workspace invite: NLP Lab",
      },
    ]);

    const res = await request(app)
      .get("/notifications?status=unread")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("ok");
    expect(res.body.data).toHaveLength(1);
    expect(dbMocks.notificationWhere).toHaveBeenCalledWith({
      userId: 10,
      status: "unread",
    });
  });

  it("PATCH /notifications/:id/read validates id and marks notification read", async () => {
    const badId = await request(app)
      .patch("/notifications/abc/read")
      .set("Cookie", [signTestCookie()]);
    expect(badId.status).toBe(400);

    dbMocks.notificationUpdate.mockResolvedValue([]);
    const res = await request(app)
      .patch("/notifications/5/read")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });
    expect(dbMocks.notificationWhere).toHaveBeenCalledWith({
      id: 5,
      userId: 10,
    });
  });

  it("PATCH /notifications/read-all marks all unread notifications read", async () => {
    dbMocks.notificationUpdate.mockResolvedValue([]);
    const res = await request(app)
      .patch("/notifications/read-all")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });
    expect(dbMocks.notificationWhere).toHaveBeenCalledWith({
      userId: 10,
      status: "unread",
    });
  });
});
