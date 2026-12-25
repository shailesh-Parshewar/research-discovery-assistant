import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nextHeadersMocks = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: nextHeadersMocks.cookies,
}));

import { CreateWorkspaceSchema } from "@/app/(home)/create-workspace/create-workspace-form";
import {
  getRecentWorkspaces,
  getUserWorkspaces,
  getWorkspaceInvitations,
} from "@/utils/workspace.actions";

describe("workspace.actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nextHeadersMocks.cookies.mockResolvedValue({
      toString: () => "token=signed-jwt",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("getUserWorkspaces returns memberships when /workspaces succeeds", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "ok",
          data: [
            {
              role: "owner",
              workSpace: {
                id: 1,
                name: "AI Ethics",
                ownerId: 10,
                createdAt: "2026-12-01T00:00:00.000Z",
                updatedAt: "2026-12-24T00:00:00.000Z",
              },
            },
          ],
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const items = await getUserWorkspaces();
    expect(items).toHaveLength(1);
    expect(items[0]?.workSpace.name).toBe("AI Ethics");
  });

  it("getRecentWorkspaces returns empty array on non-OK or ok:false", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("Not Found", { status: 404 }))
    );
    expect(await getRecentWorkspaces()).toEqual([]);

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ ok: false, error: "denied" }), {
            status: 200,
          })
        )
    );
    expect(await getRecentWorkspaces()).toEqual([]);
  });

  it("getWorkspaceInvitations returns invitations array or falls back to [] on error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: "ok",
            data: [
              {
                id: 4,
                workspaceName: "NLP Lab",
                invitedByName: "Dr. Patel",
                role: "viewer",
                status: "pending",
              },
            ],
          }),
          { status: 200 }
        )
      )
    );
    const invites = await getWorkspaceInvitations();
    expect(invites).toHaveLength(1);
    expect(invites[0]?.workspaceName).toBe("NLP Lab");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("Network error"))
    );
    expect(await getWorkspaceInvitations()).toEqual([]);
  });
});

describe("CreateWorkspaceSchema", () => {
  it("validates workspace name, visibility, and comma-separated inviteEmails", () => {
    const valid = CreateWorkspaceSchema.safeParse({
      name: "  Quantum Group  ",
      description: "Researching fault tolerance",
      researchDomain: "Quantum Computing",
      visibility: "shared",
      inviteEmails: "alice@uni.edu, bob@college.edu",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.name).toBe("Quantum Group");
    }

    expect(
      CreateWorkspaceSchema.safeParse({
        name: "   ",
        description: "",
        researchDomain: "",
        visibility: "private",
        inviteEmails: "",
      }).success
    ).toBe(false);

    expect(
      CreateWorkspaceSchema.safeParse({
        name: "Lab",
        description: "",
        researchDomain: "",
        visibility: "private",
        inviteEmails: "alice@uni.edu, bad-email",
      }).success
    ).toBe(false);
  });
});
