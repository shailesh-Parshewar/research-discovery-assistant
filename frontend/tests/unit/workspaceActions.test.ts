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
import {
  inviteMembersToWorkspace,
  respondToWorkspaceInvite,
} from "@/utils/workspace.client";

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

describe("respondToWorkspaceInvite", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts to /api/workspaces/invitations/:token/accept and returns status", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: "ok",
          data: { workspaceId: 8, role: "viewer", status: "accepted" },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await respondToWorkspaceInvite("tok-abc", "accept");
    expect(result).toEqual({
      ok: true,
      workspaceId: 8,
      role: "viewer",
      status: "accepted",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/workspaces/invitations/tok-abc/accept",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      })
    );
  });

  it("returns error message when decline fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Invitation expired" }), {
          status: 409,
        })
      )
    );

    const result = await respondToWorkspaceInvite("tok-old", "decline");
    expect(result).toEqual({
      ok: false,
      error: "Invitation expired",
    });
  });
});

describe("inviteMembersToWorkspace", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts inviteEmails to /api/workspaces/:id/invite", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: "ok",
          data: { invited: ["alice@uni.edu"], skipped: [] },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await inviteMembersToWorkspace(5, ["alice@uni.edu"]);
    expect(res).toEqual({
      ok: true,
      invited: ["alice@uni.edu"],
      skipped: [],
      role: "viewer",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/workspaces/5/invite",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ inviteEmails: ["alice@uni.edu"], role: "viewer" }),
      })
    );
  });
});
