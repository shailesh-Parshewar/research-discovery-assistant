import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/utils/notification.actions";

describe("notification.actions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetchNotifications passes optional status query and returns items", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "ok",
          ok: true,
          data: [
            {
              id: 1,
              userId: 10,
              type: "workspace_invite",
              status: "unread",
              title: "Invite",
              message: "Join NLP Lab",
              createdAt: "2026-12-24T10:00:00.000Z",
            },
          ],
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const items = await fetchNotifications("unread");
    expect(items).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/notifications?status=unread",
      expect.objectContaining({ method: "GET", credentials: "include" })
    );
  });

  it("fetchNotifications accepts backend { message: 'ok', data } without ok flag", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: "ok",
            data: [
              {
                id: 2,
                userId: 10,
                type: "paper_added",
                status: "unread",
                title: "New paper in NLP Lab",
                message: "Alice added a paper.",
                createdAt: "2027-01-01T10:00:00.000Z",
              },
            ],
          }),
          { status: 200 }
        )
      )
    );

    const items = await fetchNotifications();
    expect(items).toHaveLength(1);
    expect(items[0]?.type).toBe("paper_added");
  });

  it("fetchNotifications returns empty array on non-OK or network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("Error", { status: 500 }))
    );
    expect(await fetchNotifications()).toEqual([]);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("Offline"))
    );
    expect(await fetchNotifications()).toEqual([]);
  });

  it("markNotificationRead and markAllNotificationsRead return boolean status", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "ok" }), { status: 200 })
      )
      .mockResolvedValueOnce(new Response("Server Error", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await markNotificationRead(5)).toBe(true);
    expect(await markAllNotificationsRead()).toBe(false);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/notifications/5/read",
      expect.objectContaining({ method: "PATCH", credentials: "include" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/notifications/read-all",
      expect.objectContaining({ method: "PATCH", credentials: "include" })
    );
  });
});
