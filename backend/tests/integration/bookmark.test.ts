import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  userBookmarkAll: vi.fn(),
  userBookmarkFirst: vi.fn(),
  userBookmarkCreate: vi.fn(),
  userBookmarkDelete: vi.fn(),
  paperUniqueFirst: vi.fn(),
  paperCreate: vi.fn(),
}));

vi.mock("../../src/prisma/db", () => ({
  db: {
    orm: {
      public: {
        User: { whereUnique: () => ({ first: vi.fn() }), create: vi.fn() },
        Workspace: { where: () => ({ first: vi.fn() }) },
        WorkspaceMember: {
          where: () => ({
            select: () => ({ include: () => ({ all: vi.fn() }) }),
          }),
        },
        UserBookmark: {
          where: () => ({
            include: () => ({
              orderBy: () => ({ all: mocks.userBookmarkAll }),
              all: mocks.userBookmarkAll,
            }),
            delete: mocks.userBookmarkDelete,
          }),
        },
      },
    },
    transaction: async (
      cb: (tx: {
        orm: {
          public: {
            Paper: {
              whereUnique: () => { first: typeof mocks.paperUniqueFirst };
              create: typeof mocks.paperCreate;
            };
            UserBookmark: {
              where: () => { first: typeof mocks.userBookmarkFirst };
              create: typeof mocks.userBookmarkCreate;
            };
          };
        };
      }) => Promise<unknown>
    ) =>
      await cb({
        orm: {
          public: {
            Paper: {
              whereUnique: () => ({ first: mocks.paperUniqueFirst }),
              create: mocks.paperCreate,
            },
            UserBookmark: {
              where: () => ({ first: mocks.userBookmarkFirst }),
              create: mocks.userBookmarkCreate,
            },
          },
        },
      }),
  },
}));

import app from "../../src/app";

function signTestCookie(): string {
  const token = jwt.sign(
    { userId: 7, email: "reader@example.com", username: "reader" },
    process.env["JWT_SECRET"]!
  );
  return `token=${token}`;
}

describe("Bookmarks / Collections routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /bookmarks lists saved papers for authenticated user", async () => {
    mocks.userBookmarkAll.mockResolvedValueOnce([
      {
        userId: 7,
        paperId: 42,
        createdAt: new Date("2026-12-25T10:00:00.000Z"),
        paper: {
          id: 42,
          title: "Attention Is All You Need",
          doi: "10.5555/3295222.3295349",
          authors: ["Vaswani"],
          publicationYear: 2017,
          venue: "NeurIPS",
          pdfUrl: "https://arxiv.org/pdf/1706.03762",
          abstract: null,
        },
      },
    ]);

    const res = await request(app)
      .get("/bookmarks")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]?.title).toBe("Attention Is All You Need");
  });

  it("POST /bookmarks saves paper and DELETE /bookmarks removes it", async () => {
    mocks.paperUniqueFirst.mockResolvedValueOnce(null);
    mocks.paperCreate.mockResolvedValueOnce({
      id: 99,
      title: "RAG Survey",
      doi: null,
    });
    mocks.userBookmarkFirst.mockResolvedValueOnce(null);
    mocks.userBookmarkCreate.mockResolvedValueOnce({ userId: 7, paperId: 99 });

    const addRes = await request(app)
      .post("/bookmarks")
      .set("Cookie", [signTestCookie()])
      .send({ title: "RAG Survey", url: "https://arxiv.org/abs/2312.10997" });

    expect(addRes.status).toBe(200);
    expect(mocks.userBookmarkCreate).toHaveBeenCalledWith({
      userId: 7,
      paperId: 99,
    });

    mocks.userBookmarkAll.mockResolvedValueOnce([
      {
        userId: 7,
        paperId: 99,
        paper: { id: 99, title: "RAG Survey", doi: null },
      },
    ]);
    mocks.userBookmarkDelete.mockResolvedValueOnce({ count: 1 });

    const delRes = await request(app)
      .delete("/bookmarks")
      .set("Cookie", [signTestCookie()])
      .send({ title: "RAG Survey" });

    expect(delRes.status).toBe(200);
    expect(delRes.body.data).toEqual({ removed: true });
  });
});
