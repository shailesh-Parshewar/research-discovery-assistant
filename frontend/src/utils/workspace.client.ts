export type StagedCitationItem = {
  id: number;
  workspaceId: number;
  paperId?: number;
  title: string;
  quotedText: string;
  paperUrl?: string | null;
  addedByUsername?: string;
  createdAt: string;
};

export type AddPaperToWorkspaceInput = {
  title: string;
  url?: string | null;
  pdfUrl?: string | null;
  doi?: string | null;
  authors?: string[];
  publicationYear?: number | null;
  venue?: string | null;
  abstract?: string | null;
  notes?: string;
};

/**
 * Adds a paper link to a workspace via `POST /api/workspaces/:id/papers`.
 */
export async function addPaperToWorkspace(
  workspaceId: number,
  input: AddPaperToWorkspaceInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/workspaces/${workspaceId}/papers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      return { ok: false, error: payload?.error || "Failed to add paper." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error while adding paper." };
  }
}

export type StageCitationInput = {
  title: string;
  quotedText: string;
  paperUrl?: string | null;
  paperId?: number;
};

/**
 * Adds an available citation link to a workspace via
 * `POST /api/workspaces/:id/citations`.
 */
export async function stageCitationInWorkspace(
  workspaceId: number,
  input: StageCitationInput
): Promise<{ ok: boolean; data?: StagedCitationItem; error?: string }> {
  try {
    const res = await fetch(`/api/workspaces/${workspaceId}/citations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: StagedCitationItem;
      error?: string;
    } | null;
    if (!res.ok) {
      return { ok: false, error: payload?.error || "Failed to add citation." };
    }
    return { ok: true, data: payload?.data };
  } catch {
    return { ok: false, error: "Network error while adding citation." };
  }
}

/**
 * Accepts or declines a pending workspace invitation via
 * `POST /api/workspaces/invitations/:token/accept` or `/decline`.
 */
export async function respondToWorkspaceInvite(
  token: string,
  action: "accept" | "decline"
): Promise<{
  ok: boolean;
  workspaceId?: number;
  role?: string;
  status?: "accepted" | "declined";
  error?: string;
}> {
  try {
    const res = await fetch(
      `/api/workspaces/invitations/${encodeURIComponent(token)}/${action}`,
      {
        method: "POST",
        credentials: "include",
      }
    );
    const payload = (await res.json().catch(() => null)) as {
      data?: {
        workspaceId?: number;
        role?: string;
        status?: "accepted" | "declined";
      };
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        error: payload?.error || `Failed to ${action} invitation.`,
      };
    }

    return {
      ok: true,
      workspaceId: payload?.data?.workspaceId,
      role: payload?.data?.role,
      status: payload?.data?.status,
    };
  } catch {
    return { ok: false, error: `Network error while ${action}ing invitation.` };
  }
}

/**
 * Invites one or more email addresses to an existing workspace via
 * `POST /api/workspaces/:id/invite`.
 */
export async function inviteMembersToWorkspace(
  workspaceId: number,
  inviteEmails: string[],
  role: "viewer" | "researcher" = "viewer"
): Promise<{
  ok: boolean;
  invited?: string[];
  skipped?: string[];
  role?: "viewer" | "researcher";
  error?: string;
}> {
  try {
    const res = await fetch(`/api/workspaces/${workspaceId}/invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ inviteEmails, role }),
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: {
        invited?: string[];
        skipped?: string[];
        role?: "viewer" | "researcher";
      };
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        error: payload?.error || "Failed to send workspace invitations.",
      };
    }

    return {
      ok: true,
      invited: payload?.data?.invited ?? [],
      skipped: payload?.data?.skipped ?? [],
      role: payload?.data?.role ?? role,
    };
  } catch {
    return { ok: false, error: "Network error while sending invitations." };
  }
}

/**
 * Updates a non-owner member's role via `PATCH /api/workspaces/:id/members/:memberId`.
 */
export async function updateWorkspaceMemberRole(
  workspaceId: number,
  memberId: number,
  role: "viewer" | "researcher"
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `/api/workspaces/${workspaceId}/members/${memberId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role }),
      }
    );
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      return {
        ok: false,
        error: payload?.error || "Failed to update member role.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error while updating member role." };
  }
}

/**
 * Removes a non-owner member via `DELETE /api/workspaces/:id/members/:memberId`.
 */
export async function removeWorkspaceMember(
  workspaceId: number,
  memberId: number
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `/api/workspaces/${workspaceId}/members/${memberId}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      return {
        ok: false,
        error: payload?.error || "Failed to remove member.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error while removing member." };
  }
}
