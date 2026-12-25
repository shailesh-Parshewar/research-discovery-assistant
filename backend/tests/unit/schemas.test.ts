import { describe, expect, it } from "vitest";
import {
  addWorkspacePaperSchema,
  comparePapersSchema,
  createWorkspaceSchema,
  searchPapersSchema,
  signInSchema,
  signUpSchema,
  stageCitationSchema,
} from "../../src/middleware/schema";

describe("auth and workspace schemas", () => {
  it("normalizes and validates signUpSchema", () => {
    const res = signUpSchema.safeParse({
      username: "  alice  ",
      email: "  ALICE@Example.com ",
      password: "secret",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.username).toBe("alice");
      expect(res.data.email).toBe("alice@example.com");
    }
  });

  it("rejects invalid signInSchema payloads", () => {
    expect(
      signInSchema.safeParse({ email: "not-an-email", password: "123" }).success
    ).toBe(false);
    expect(
      signInSchema.safeParse({ email: "a@b.com", password: "" }).success
    ).toBe(false);
  });

  it("validates createWorkspaceSchema matching frontend form", () => {
    expect(
      createWorkspaceSchema.safeParse({
        name: "   ",
        description: "",
        researchDomain: "",
        visibility: "private",
        inviteEmails: [],
      }).success
    ).toBe(false);

    expect(
      createWorkspaceSchema.safeParse({
        name: "Lab",
        inviteEmails: ["not-an-email"],
      }).success
    ).toBe(false);

    const valid = createWorkspaceSchema.safeParse({
      name: "  AI Ethics Research Group  ",
      description: "",
      researchDomain: "Responsible AI",
      visibility: "shared",
      inviteEmails: ["  Alice@University.edu "],
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.name).toBe("AI Ethics Research Group");
      expect(valid.data.visibility).toBe("shared");
      expect(valid.data.inviteEmails).toEqual(["alice@university.edu"]);
    }
  });
});

describe("searchPapersSchema", () => {
  it("accepts valid query and optional filters", () => {
    const res = searchPapersSchema.safeParse({
      query: "  graph neural networks  ",
      databases: ["openalex", "arxiv"],
      limit: 15,
      openAccessOnly: true,
      fromYear: 2022,
      toYear: 2026,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.query).toBe("graph neural networks");
    }
  });

  it("rejects unknown databases, out-of-range limits, and inverted year ranges", () => {
    expect(
      searchPapersSchema.safeParse({
        query: "llm",
        databases: ["unknown_db"],
      }).success
    ).toBe(false);

    expect(
      searchPapersSchema.safeParse({
        query: "llm",
        limit: 100,
      }).success
    ).toBe(false);

    expect(
      searchPapersSchema.safeParse({
        query: "llm",
        fromYear: 2025,
        toYear: 2020,
      }).success
    ).toBe(false);
  });
});

describe("comparePapersSchema", () => {
  it("validates http/https URLs and optional focus", () => {
    const valid = comparePapersSchema.safeParse({
      paperAUrl: "  https://arxiv.org/pdf/1706.03762  ",
      paperBUrl: "https://arxiv.org/html/1810.04805",
      focus: "Compare attention mechanisms",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.paperAUrl).toBe("https://arxiv.org/pdf/1706.03762");
    }

    expect(
      comparePapersSchema.safeParse({
        paperAUrl: "ftp://example.com/a.pdf",
        paperBUrl: "https://example.com/b.pdf",
      }).success
    ).toBe(false);
  });
});

describe("workspace paper and citation schemas", () => {
  it("validates addWorkspacePaperSchema and stageCitationSchema", () => {
    expect(
      addWorkspacePaperSchema.safeParse({
        title: "Attention Is All You Need",
        url: "https://arxiv.org/abs/1706.03762",
        authors: ["Vaswani"],
        publicationYear: 2017,
      }).success
    ).toBe(true);

    expect(
      stageCitationSchema.safeParse({
        title: "Attention Is All You Need",
        quotedText: "Reference link: https://arxiv.org/abs/1706.03762",
        paperUrl: "https://arxiv.org/abs/1706.03762",
      }).success
    ).toBe(true);

    expect(
      stageCitationSchema.safeParse({
        title: "   ",
        quotedText: "Missing title",
      }).success
    ).toBe(false);
  });
});
