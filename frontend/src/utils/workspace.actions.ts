import { cookies } from "next/headers";
import type { ApiResponse } from "./auth.actions";
import type { StagedCitationItem } from "./workspace.client";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:5000";

export type WorkspaceMemberPreview = {
  id?: number;
  username: string;
  name?: string;
};

export type RecentWorkspace = {
  id: number;
  name: string;
  description?: string | null;
  role: string;
  owner: WorkspaceMemberPreview;
  memberCount: number;
  members?: WorkspaceMemberPreview[];
  updatedAt: string;
};

export type WorkspaceRecord = {
  id: number;
  name: string;
  description?: string | null;
  researchDomain?: string | null;
  visibility?: "private" | "shared" | string;
  ownerId: number;
  createdAt: string;
  updatedAt: string;
};

export type UserWorkspaceMembership = {
  role: string;
  workSpace: WorkspaceRecord;
};

/**
 * Fetches all workspaces associated with the authenticated user from
 * `GET /workspaces` (proxied via `/api/workspaces` for client requests).
 */
export async function getUserWorkspaces(): Promise<UserWorkspaceMembership[]> {
  try {
    const cookieStore = await cookies();
    const res = await fetch(`${backendUrl}/workspaces`, {
      headers: {
        cookie: cookieStore.toString(),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const payload = (await res.json()) as {
      message?: string;
      data?: UserWorkspaceMembership[];
    };
    return Array.isArray(payload.data) ? payload.data : [];
  } catch (error) {
    console.log("dev-error (getUserWorkspaces):", error);
    return [];
  }
}

export type WorkspaceInvitationItem = {
  id: number;
  workspaceId?: number;
  token?: string;
  workspaceName?: string;
  invitedByName?: string;
  invitedEmail?: string;
  memberCount?: number;
  role: string;
  status: "pending" | "accepted" | "declined" | "expired";
};

/**
 * Fetches pending workspace invitations for the authenticated user from
 * `GET /workspaces/invitations` (proxied via `/api/workspaces/invitations`).
 */
export async function getWorkspaceInvitations(): Promise<
  WorkspaceInvitationItem[]
> {
  try {
    const cookieStore = await cookies();
    const res = await fetch(`${backendUrl}/workspaces/invitations`, {
      headers: {
        cookie: cookieStore.toString(),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const payload = (await res.json()) as {
      message?: string;
      data?: WorkspaceInvitationItem[];
    };
    return Array.isArray(payload.data) ? payload.data : [];
  } catch (error) {
    console.log("dev-error (getWorkspaceInvitations):", error);
    return [];
  }
}

export type WorkspaceMemberInfo = {
  id: number;
  userId: number;
  username: string;
  email?: string;
  role: string;
};

export type WorkspacePaperItem = {
  paperId: number;
  title: string;
  url?: string | null;
  pdfUrl?: string | null;
  doi?: string | null;
  authors?: string[];
  publicationYear?: number | null;
  venue?: string | null;
  notes?: string | null;
  addedByUsername?: string;
};

export type WorkspaceDetail = WorkspaceRecord & {
  role: string;
  ownerName?: string;
  members?: WorkspaceMemberInfo[];
  papers?: WorkspacePaperItem[];
  citations?: StagedCitationItem[];
};

/**
 * Fetches a single workspace's details from `GET /workspaces/:id`, falling back
 * to the user's membership list if the detail endpoint is not available yet.
 */
export async function getWorkspaceById(
  workspaceId: number
): Promise<WorkspaceDetail | null> {
  try {
    const cookieStore = await cookies();
    const res = await fetch(`${backendUrl}/workspaces/${workspaceId}`, {
      headers: {
        cookie: cookieStore.toString(),
      },
      cache: "no-store",
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        message?: string;
        data?: WorkspaceDetail;
      };
      if (payload.data) return payload.data;
    }
  } catch (error) {
    console.log("dev-error (getWorkspaceById):", error);
  }

  const memberships = await getUserWorkspaces();
  const match = memberships.find((m) => m.workSpace.id === workspaceId);
  if (!match) return null;

  return {
    ...match.workSpace,
    role: match.role,
    members: [],
    papers: [],
    citations: [],
  };
}

/**
 * Fetches the authenticated user's recent workspaces from the backend
 * (proxied via `/api/workspaces/recent` for client requests, or directly
 * against `BACKEND_URL` from Server Components).
 */
export async function getRecentWorkspaces(): Promise<RecentWorkspace[]> {
  try {
    const cookieStore = await cookies();
    const res = await fetch(`${backendUrl}/workspaces/recent`, {
      headers: {
        cookie: cookieStore.toString(),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const payload = (await res.json()) as ApiResponse<RecentWorkspace[]>;
    if (!payload.ok || !payload.data) {
      return [];
    }

    return payload.data;
  } catch (error) {
    console.log("dev-error (getRecentWorkspaces):", error);
    return [];
  }
}
