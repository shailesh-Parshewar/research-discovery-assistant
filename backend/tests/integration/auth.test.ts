import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  userWhereFirst: vi.fn(),
  userCreate: vi.fn(),
  userUpdate: vi.fn(),
}));

vi.mock("../../src/prisma/db", () => ({
  db: {
    orm: {
      public: {
        User: {
          whereUnique: () => ({
            first: dbMocks.userWhereFirst,
            update: dbMocks.userUpdate,
          }),
          create: dbMocks.userCreate,
        },
        Workspace: {
          where: () => ({ first: vi.fn() }),
        },
        WorkspaceMember: {
          where: () => ({
            select: () => ({ include: () => ({ all: vi.fn() }) }),
          }),
        },
        SearchHistory: {
          create: vi.fn(),
        },
      },
    },
    transaction: vi.fn(),
  },
}));

import app from "../../src/app";

describe("/auth endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("POST /auth/sign-up returns 400 when body is malformed", async () => {
    const res = await request(app)
      .post("/auth/sign-up")
      .send({ email: "bad-email", password: "" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Malformed request body" });
  });

  it("POST /auth/sign-up returns 400 when user already exists", async () => {
    dbMocks.userWhereFirst.mockResolvedValue({
      id: 1,
      email: "alice@example.com",
    });

    const res = await request(app).post("/auth/sign-up").send({
      username: "alice",
      email: "alice@example.com",
      password: "password123",
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "user already exists" });
  });

  it("POST /auth/sign-up creates user and sets auth cookie", async () => {
    dbMocks.userWhereFirst.mockResolvedValue(null);
    dbMocks.userCreate.mockResolvedValue({
      id: 42,
      username: "alice",
      email: "alice@example.com",
    });

    const res = await request(app).post("/auth/sign-up").send({
      username: "alice",
      email: "alice@example.com",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });
    expect(res.headers["set-cookie"]?.[0]).toContain("token=");
  });

  it("POST /auth/sign-in returns 400 on wrong password and 200 on valid credentials", async () => {
    const hashedPassword = await bcrypt.hash("correct-pass", 4);
    dbMocks.userWhereFirst.mockResolvedValue({
      id: 7,
      username: "bob",
      email: "bob@example.com",
      password: hashedPassword,
    });

    const badRes = await request(app).post("/auth/sign-in").send({
      email: "bob@example.com",
      password: "wrong-pass",
    });
    expect(badRes.status).toBe(400);

    const goodRes = await request(app).post("/auth/sign-in").send({
      email: "bob@example.com",
      password: "correct-pass",
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body).toEqual({ message: "ok", email: "bob@example.com" });
    expect(goodRes.headers["set-cookie"]?.[0]).toContain("token=");
  });

  it("GET /auth/me enforces JWT cookie authentication", async () => {
    const unauth = await request(app).get("/auth/me");
    expect(unauth.status).toBe(401);

    const invalid = await request(app)
      .get("/auth/me")
      .set("Cookie", ["token=invalid.jwt.token"]);
    expect(invalid.status).toBe(403);

    const token = jwt.sign(
      { userId: 7, email: "bob@example.com", username: "bob" },
      process.env["JWT_SECRET"]!
    );

    const authed = await request(app)
      .get("/auth/me")
      .set("Cookie", [`token=${token}`]);
    expect(authed.status).toBe(200);
    expect(authed.body.ok).toBe(true);
    expect(authed.body.data).toMatchObject({
      userId: 7,
      email: "bob@example.com",
      username: "bob",
    });
  });

  it("POST /auth/sign-out clears the auth cookie", async () => {
    const token = jwt.sign(
      { userId: 7, email: "bob@example.com", username: "bob" },
      process.env["JWT_SECRET"]!
    );

    const res = await request(app)
      .post("/auth/sign-out")
      .set("Cookie", [`token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });
    expect(res.headers["set-cookie"]?.[0]).toContain("token=;");
  });

  it("PATCH /auth/profile updates username and refreshes JWT cookie", async () => {
    const token = jwt.sign(
      { userId: 7, email: "bob@example.com", username: "bob" },
      process.env["JWT_SECRET"]!
    );
    dbMocks.userUpdate.mockResolvedValueOnce({
      id: 7,
      email: "bob@example.com",
      username: "Dr. Bob",
    });

    const res = await request(app)
      .patch("/auth/profile")
      .set("Cookie", [`token=${token}`])
      .send({ username: "Dr. Bob" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "ok",
      data: { userId: 7, email: "bob@example.com", username: "Dr. Bob" },
    });
    expect(res.headers["set-cookie"]?.[0]).toContain("token=");
  });
});
