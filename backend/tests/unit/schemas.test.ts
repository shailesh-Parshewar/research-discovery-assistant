import { describe, expect, it } from "vitest";
import {
  createWorkspaceSchema,
  searchPapersSchema,
  signInSchema,
  signUpSchema,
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
