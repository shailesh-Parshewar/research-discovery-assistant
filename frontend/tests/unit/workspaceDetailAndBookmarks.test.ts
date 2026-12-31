import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nextHeadersMocks = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: nextHeadersMocks.cookies,
}));

import { fetchBookmarks, toggleBookmarkApi } from "@/utils/bookmark.actions";
import { getWorkspaceById } from "@/utils/workspace.actions";
import {
  addPaperToWorkspace,
  stageCitationInWorkspace,
} from "@/utils/workspace.client";

describe("getWorkspaceById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nextHeadersMocks.cookies.mockResolvedValue({
      toString: () => "token=signed-jwt",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns workspace detail from /workspaces/:id when available", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: "ok",
            data: {
              id: 5,
              name: "Quantum Group",
              role: "owner",
              ownerId: 1,
              createdAt: "2026-12-01T00:00:00.000Z",
              updatedAt: "2026-12-24T00:00:00.000Z",
              citations: [],
              papers: [],
              members: [],
            },
          }),
          { status: 200 }
        )
      )
    );

    const ws = await getWorkspaceById(5);
    expect(ws?.name).toBe("Quantum Group");
    expect(ws?.role).toBe("owner");
  });

  it("falls back to getUserWorkspaces when detail endpoint returns 404", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: "ok",
            data: [
              {
                role: "researcher",
                workSpace: {
                  id: 7,
                  name: "NLP Reading",
                  ownerId: 2,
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

    const ws = await getWorkspaceById(7);
    expect(ws?.name).toBe("NLP Reading");
    expect(ws?.role).toBe("researcher");
  });
});

describe("workspace.client & bookmark.actions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("addPaperToWorkspace and stageCitationInWorkspace call workspace endpoints", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: 1,
              workspaceId: 5,
              title: "Paper A",
              quotedText: "Reference link: https://a.pdf",
              paperUrl: "https://a.pdf",
              createdAt: "2026-12-24T00:00:00.000Z",
            },
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    expect(
      await addPaperToWorkspace(5, { title: "Paper A", url: "https://a.pdf" })
    ).toEqual({ ok: true });

    const staged = await stageCitationInWorkspace(5, {
      title: "Paper A",
      paperUrl: "https://a.pdf",
      quotedText: "Reference link: https://a.pdf",
    });
    expect(staged.ok).toBe(true);
    expect(staged.data?.title).toBe("Paper A");
  });

  it("fetchBookmarks and toggleBookmarkApi handle responses cleanly", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ externalId: "W1", title: "Saved Paper" }],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const list = await fetchBookmarks();
    expect(list).toHaveLength(1);

    expect(
      await toggleBookmarkApi({ externalId: "W1", title: "Saved Paper" }, false)
    ).toEqual({ ok: true });
    expect(
      await toggleBookmarkApi({ externalId: "W1", title: "Saved Paper" }, true)
    ).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/bookmarks",
      expect.objectContaining({ method: "POST" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/bookmarks",
      expect.objectContaining({ method: "DELETE" })
    );
  });
});
