export type UpdatedProfile = {
  userId: number;
  email: string;
  username: string;
};

/**
 * Updates the signed-in user's display username via `PATCH /api/auth/profile`.
 */
export async function updateProfileApi(username: string): Promise<{
  ok: boolean;
  data?: UpdatedProfile;
  error?: string;
}> {
  try {
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username }),
    });

    const payload = (await res.json().catch(() => null)) as {
      data?: UpdatedProfile;
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        error: payload?.error || "Failed to update profile.",
      };
    }

    return { ok: true, data: payload?.data };
  } catch {
    return { ok: false, error: "Network error while updating profile." };
  }
}
