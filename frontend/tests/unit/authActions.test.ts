import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nextHeadersMocks = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: nextHeadersMocks.cookies,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
  };
});

import { SignUpSchema } from "@/app/(auth)/form";
import { getCurrentUser } from "@/utils/auth.actions";
import { updateProfileApi } from "@/utils/auth.client";

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nextHeadersMocks.cookies.mockResolvedValue({
      toString: () => "token=signed-jwt",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns user data and forwards cookies when /auth/me succeeds", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "ok",
          ok: true,
          data: { userId: 7, username: "rohit", email: "rohit@example.com" },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const user = await getCurrentUser();
    expect(user).toEqual({
      userId: 7,
      username: "rohit",
      email: "rohit@example.com",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/me$/),
      expect.objectContaining({
        headers: { cookie: "token=signed-jwt" },
        cache: "no-store",
      })
    );
  });

  it("falls back to default researcher user when backend returns { message: 'ok' } only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "ok" }), { status: 200 })
      )
    );

    const user = await getCurrentUser();
    expect(user).toEqual({ username: "Researcher", userId: 0, email: "" });
  });

  it("returns null on 401, ok: false, or network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("Unauthorized", { status: 401 }))
    );
    expect(await getCurrentUser()).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ ok: false, error: "bad" }), {
            status: 200,
          })
        )
    );
    expect(await getCurrentUser()).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("ECONNREFUSED"))
    );
    expect(await getCurrentUser()).toBeNull();
  });
});

describe("SignUpSchema", () => {
  it("normalizes email and accepts strong credentials", () => {
    const parsed = SignUpSchema.safeParse({
      username: "  rohit_99 ",
      email: "  Rohit@University.EDU ",
      password: "Password1!",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("rohit_99");
      expect(parsed.data.email).toBe("rohit@university.edu");
    }
  });

  it("rejects invalid usernames and weak passwords", () => {
    expect(
      SignUpSchema.safeParse({
        username: "ab",
        email: "a@b.com",
        password: "Password1!",
      }).success
    ).toBe(false);

    expect(
      SignUpSchema.safeParse({
        username: "rohit_99",
        email: "a@b.com",
        password: "weak",
      }).success
    ).toBe(false);
  });
});

describe("updateProfileApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("patches /api/auth/profile and returns updated profile", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: "ok",
          data: { userId: 1, email: "a@b.com", username: "Dr. Alice" },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await updateProfileApi("Dr. Alice");
    expect(res).toEqual({
      ok: true,
      data: { userId: 1, email: "a@b.com", username: "Dr. Alice" },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/profile",
      expect.objectContaining({
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({ username: "Dr. Alice" }),
      })
    );
  });
});
