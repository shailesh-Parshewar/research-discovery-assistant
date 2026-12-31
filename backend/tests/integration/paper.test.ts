import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMocks = vi.hoisted(() => ({
  extractPaperFromUrl: vi.fn(),
  comparePapersFromExtracted: vi.fn(),
  explainPaperRelevance: vi.fn(),
  getDatabaseQueriesForPaperIds: vi.fn(),
  paperFirst: vi.fn(),
  paperCreate: vi.fn(),
  paperRelevanceFirst: vi.fn(),
  paperRelevanceCreate: vi.fn(),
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
        SearchHistory: { create: vi.fn() },
        Paper: {
          whereUnique: () => ({ first: serviceMocks.paperFirst }),
          where: () => ({ first: serviceMocks.paperFirst }),
          create: serviceMocks.paperCreate,
        },
        PaperRelevance: {
          where: () => ({ first: serviceMocks.paperRelevanceFirst }),
          create: serviceMocks.paperRelevanceCreate,
        },
      },
    },
    transaction: async (
      cb: (tx: {
        orm: {
          public: {
            Paper: {
              whereUnique: () => { first: typeof serviceMocks.paperFirst };
              create: typeof serviceMocks.paperCreate;
            };
            PaperRelevance: {
              where: () => { first: typeof serviceMocks.paperRelevanceFirst };
              whereUnique: () => { update: ReturnType<typeof vi.fn> };
              create: typeof serviceMocks.paperRelevanceCreate;
            };
          };
        };
      }) => Promise<unknown>
    ) =>
      await cb({
        orm: {
          public: {
            Paper: {
              whereUnique: () => ({ first: serviceMocks.paperFirst }),
              create: serviceMocks.paperCreate,
            },
            PaperRelevance: {
              where: () => ({ first: serviceMocks.paperRelevanceFirst }),
              whereUnique: () => ({ update: vi.fn() }),
              create: serviceMocks.paperRelevanceCreate,
            },
          },
        },
      }),
  },
}));

vi.mock("../../src/services/paperExtractor", () => ({
  extractPaperFromUrl: serviceMocks.extractPaperFromUrl,
}));

vi.mock("../../src/services/paperComparison", () => ({
  comparePapersFromExtracted: serviceMocks.comparePapersFromExtracted,
}));

vi.mock("../../src/services/paperRelevance", () => ({
  explainPaperRelevance: serviceMocks.explainPaperRelevance,
}));

vi.mock("../../src/services/paperIndex", () => ({
  getDatabaseQueriesForPaperIds: serviceMocks.getDatabaseQueriesForPaperIds,
}));

import app from "../../src/app";

function signTestCookie(): string {
  const token = jwt.sign(
    { userId: 10, email: "researcher@example.com", username: "researcher" },
    process.env["JWT_SECRET"]!
  );
  return `token=${token}`;
}

describe("POST /papers/compare", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires authentication", async () => {
    const res = await request(app)
      .post("/papers/compare")
      .send({
        paperAUrl: "https://arxiv.org/pdf/1706.03762",
        paperBUrl: "https://arxiv.org/html/1810.04805",
      });
    expect(res.status).toBe(401);
  });

  it("validates request body URLs", async () => {
    const res = await request(app)
      .post("/papers/compare")
      .set("Cookie", [signTestCookie()])
      .send({
        paperAUrl: "not-a-url",
        paperBUrl: "https://arxiv.org/html/1810.04805",
      });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Malformed request body" });
  });

  it("returns 422 when paper extraction fails", async () => {
    serviceMocks.extractPaperFromUrl.mockRejectedValue(
      new Error("Failed to fetch paper (404 Not Found)")
    );

    const res = await request(app)
      .post("/papers/compare")
      .set("Cookie", [signTestCookie()])
      .send({
        paperAUrl: "https://arxiv.org/pdf/0000.00000",
        paperBUrl: "https://arxiv.org/html/1810.04805",
      });

    expect(res.status).toBe(422);
    expect(res.body.error).toContain("404 Not Found");
  });

  it("extracts both papers and returns structured comparison", async () => {
    serviceMocks.extractPaperFromUrl
      .mockResolvedValueOnce({
        url: "https://arxiv.org/pdf/1706.03762",
        contentType: "pdf",
        text: "Transformer paper text",
        truncated: false,
      })
      .mockResolvedValueOnce({
        url: "https://arxiv.org/html/1810.04805",
        contentType: "html",
        title: "BERT",
        text: "BERT paper text",
        truncated: false,
      });

    serviceMocks.comparePapersFromExtracted.mockResolvedValue({
      usedLlm: true,
      summary: "Both papers use self-attention.",
      paperA: {
        title: "Attention Is All You Need",
        keyContributions: ["Transformer"],
        methodology: "Seq2seq",
        strengths: ["Parallelism"],
        limitations: ["Memory"],
      },
      paperB: {
        title: "BERT",
        keyContributions: ["MLM"],
        methodology: "Encoder-only",
        strengths: ["Transfer learning"],
        limitations: ["Compute"],
      },
      similarities: ["Self-attention"],
      differences: [{ aspect: "Architecture", paperA: "Enc-Dec", paperB: "Enc" }],
      verdict: "Complementary milestones.",
      sources: {
        paperA: {
          url: "https://arxiv.org/pdf/1706.03762",
          contentType: "pdf",
          truncated: false,
        },
        paperB: {
          url: "https://arxiv.org/html/1810.04805",
          contentType: "html",
          truncated: false,
        },
      },
    });

    const res = await request(app)
      .post("/papers/compare")
      .set("Cookie", [signTestCookie()])
      .send({
        paperAUrl: "https://arxiv.org/pdf/1706.03762",
        paperBUrl: "https://arxiv.org/html/1810.04805",
        focus: "Architecture",
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("ok");
    expect(res.body.data.summary).toBe("Both papers use self-attention.");
    expect(serviceMocks.extractPaperFromUrl).toHaveBeenCalledTimes(2);
    expect(serviceMocks.comparePapersFromExtracted).toHaveBeenCalledTimes(1);
  });

  it("GET /papers/lookup returns normalized paper by id or doi with saved databaseQueries", async () => {
    serviceMocks.paperFirst.mockResolvedValueOnce({
      id: 12,
      doi: "10.1000/test",
      title: "Paper Title",
      abstract: "Detailed abstract.",
      authors: ["Alice"],
      publicationYear: 2024,
      venue: "ICML",
      pdfUrl: "https://example.com/paper.pdf",
    });
    serviceMocks.getDatabaseQueriesForPaperIds.mockResolvedValueOnce(
      new Map([
        [
          12,
          [
            {
              database: "arxiv",
              query: "all:paper AND all:title",
              originalQuery: "paper title",
              workspaceId: null,
              workspaceName: null,
            },
          ],
        ],
      ])
    );

    const res = await request(app)
      .get("/papers/lookup?id=12")
      .set("Cookie", [signTestCookie()]);

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe("Paper Title");
    expect(res.body.data.abstract).toBe("Detailed abstract.");
    expect(res.body.data.databaseQueries).toEqual([
      {
        database: "arxiv",
        query: "all:paper AND all:title",
        originalQuery: "paper title",
        workspaceId: null,
        workspaceName: null,
      },
    ]);
  });

  it("POST /papers/relevance returns cached explanation when present and generates + persists on miss", async () => {
    serviceMocks.paperFirst.mockResolvedValueOnce({
      id: 12,
      doi: "10.1000/test",
      title: "RAG Survey",
    });
    serviceMocks.paperRelevanceFirst.mockResolvedValueOnce({
      paperId: 12,
      summary: "Cached relevance summary.",
      keyPoints: ["Point 1", "Point 2"],
      probedSource: "html",
      usedLlm: true,
    });

    const cachedRes = await request(app)
      .post("/papers/relevance")
      .set("Cookie", [signTestCookie()])
      .send({
        query: "retrieval augmented generation",
        doi: "10.1000/test",
        title: "RAG Survey",
      });

    expect(cachedRes.status).toBe(200);
    expect(cachedRes.body.data).toMatchObject({
      summary: "Cached relevance summary.",
      cached: true,
    });
    expect(serviceMocks.explainPaperRelevance).not.toHaveBeenCalled();

    serviceMocks.paperFirst.mockResolvedValueOnce(null);
    serviceMocks.explainPaperRelevance.mockResolvedValueOnce({
      summary: "Probed full text and matched RAG architecture.",
      keyPoints: ["Dense passage retrieval", "Generator grounding"],
      probedSource: "html",
      usedLlm: true,
    });
    serviceMocks.paperFirst.mockResolvedValueOnce({ id: 12 });
    serviceMocks.paperRelevanceFirst.mockResolvedValueOnce(null);
    serviceMocks.paperRelevanceCreate.mockResolvedValueOnce({ id: 9 });

    const freshRes = await request(app)
      .post("/papers/relevance")
      .set("Cookie", [signTestCookie()])
      .send({
        query: "retrieval augmented generation",
        doi: "10.1000/test",
        title: "RAG Survey",
        url: "https://arxiv.org/abs/2312.10997",
      });

    expect(freshRes.status).toBe(200);
    expect(freshRes.body.data).toMatchObject({
      summary: "Probed full text and matched RAG architecture.",
      probedSource: "html",
      cached: false,
    });
    expect(serviceMocks.paperRelevanceCreate).toHaveBeenCalledTimes(1);
  });
});
