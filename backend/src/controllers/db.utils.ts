import type {
  AddWorkspacePaperInput,
  BookmarkPaperInput,
  StageCitationInput,
} from "../middleware/schema";
import crypto from "node:crypto";
import { db } from "../prisma/db";

/**
 * user model object for easy access
 */
export const User = db.orm.public.User
/**
 * workspace model object for easy access
 */
export const Workspace = db.orm.public.Workspace
/**
 * workspace model object for easy access
 */
export const WorkspaceMember = db.orm.public.WorkspaceMember
/**
 * search history model object for easy access
 */
export const SearchHistory = db.orm.public.SearchHistory
/**
 * workspace invite model object for easy access
 */
export const WorkspaceInvite = db.orm.public.WorkspaceInvite
/**
 * notification model object for easy access
 */
export const Notification = db.orm.public.Notification
/**
 * paper model object for easy access
 */
export const Paper = db.orm.public.Paper
/**
 * workspace paper model object for easy access
 */
export const WorkspacePaper = db.orm.public.WorkspacePaper
/**
 * staged citation model object for easy access
 */
export const StagedCitation = db.orm.public.StagedCitation
export const UserBookmark = db.orm.public.UserBookmark
export const PaperRelevance = db.orm.public.PaperRelevance
export const PaperDatabaseQuery = db.orm.public.PaperDatabaseQuery

/**
 * 
 * @param userId user id
 * @returns workspaces associated with user id provided (inclusive of all roles)
 */
export const getWorkspacesFromUser = async (userId : number) => await WorkspaceMember.where({ userId }).select("role").include("workSpace").all()


/**
 * 
 * @param name name of workspace
 * @param userId user's id
 * @returns the workspaces with the same name that user has created.
 */
export const getWorkspaceWithName = async (name: string, userId: number) => await Workspace.where({ownerId : userId, name : name}).first()

export interface CreateSearchHistoryInput {
  userId: number;
  workspaceId?: number | null | undefined;
  queryText: string;
  filtersJson: Record<string, unknown> | null;
  resultCount: number;
}

/**
 * Persists a user's search query, optional workspace scope, applied filters, and result count to SearchHistory.
 */
export const createSearchHistory = async (input: CreateSearchHistoryInput) =>
  await SearchHistory.create({
    userId: input.userId,
    ...(input.workspaceId !== undefined ? { workspaceId: input.workspaceId } : {}),
    queryText: input.queryText,
    filtersJson: input.filtersJson as never,
    resultCount: input.resultCount,
  });

/**
 * Fetches recent search history rows for a user (or a specific workspace), ordered newest first.
 */
export const getSearchHistoryForUser = async (
  userId: number,
  limit = 25,
  workspaceId?: number
) =>
  await SearchHistory.where(
    workspaceId !== undefined ? { workspaceId } : { userId }
  )
    .orderBy((h) => h.createdAt.desc())
    .limit(limit)
    .all();

export type NotificationTypeValue =
  | "workspace_invite"
  | "workspace_accepted"
  | "paper_added"
  | "system";

export type NotificationStatusValue = "unread" | "read";

export interface CreateNotificationInput {
  userId: number;
  type?: NotificationTypeValue;
  title: string;
  message: string;
  link?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Creates a notification for a user.
 */
export const createNotification = async (input: CreateNotificationInput) =>
  await Notification.create({
    userId: input.userId,
    type: input.type ?? "system",
    status: "unread",
    title: input.title,
    message: input.message,
    link: input.link ?? null,
    metadata: (input.metadata ?? null) as never,
  });

/**
 * Fetches notifications for a user, optionally filtered by read/unread status.
 */
export const getNotificationsForUser = async (
  userId: number,
  status?: NotificationStatusValue
) => {
  const whereClause = status ? { userId, status } : { userId };
  return await Notification.where(whereClause)
    .orderBy((n) => n.createdAt.desc())
    .all();
};

/**
 * Marks a single notification as read if it belongs to the given user.
 */
export const markNotificationRead = async (
  notificationId: number,
  userId: number
) =>
  await Notification.where({ id: notificationId, userId }).update({
    status: "read",
    readAt: new Date(),
  });

/**
 * Marks all unread notifications as read for a user.
 */
export const markAllNotificationsRead = async (userId: number) =>
  await Notification.where({ userId, status: "unread" }).update({
    status: "read",
    readAt: new Date(),
  });

/**
 * Finds a workspace invite by its unique token.
 */
export const getWorkspaceInviteByToken = async (token: string) =>
  await WorkspaceInvite.whereUnique({ token }).first();

/**
 * Lists pending workspace invitations for a given email address.
 */
export const getPendingInvitesForEmail = async (invitedEmail: string) =>
  await WorkspaceInvite.where({ invitedEmail, status: "pending" }).all();

/**
 * Finds a user's membership record in a workspace.
 */
export const getWorkspaceMembership = async (
  workSpaceId: number,
  userId: number
) => await WorkspaceMember.where({ workSpaceId, userId }).first();

/**
 * Fetches full workspace details (members, papers, citations) if the user is a member.
 */
export const getWorkspaceDetailForUser = async (
  workspaceId: number,
  userId: number
) => {
  const membership = await getWorkspaceMembership(workspaceId, userId);
  if (!membership) return null;

  const workspace = await Workspace.whereUnique({ id: workspaceId }).first();
  if (!workspace) return null;

  const [memberRows, paperRows, citationRows] = await Promise.all([
    WorkspaceMember.where({ workSpaceId: workspaceId }).include("user").all(),
    WorkspacePaper.where({ workspaceId }).include("paper").all(),
    StagedCitation.where({ workspaceId })
      .orderBy((c) => c.createdAt.desc())
      .all(),
  ]);

  const ownerMember = memberRows.find((m) => m.userId === workspace.ownerId);

  return {
    ...workspace,
    role: membership.role,
    ownerName: ownerMember?.user?.username,
    members: memberRows.map((m) => ({
      id: m.id,
      userId: m.userId,
      username: m.user?.username ?? "Researcher",
      email: m.user?.email,
      role: m.role,
    })),
    papers: paperRows.map((wp) => ({
      paperId: wp.paperId,
      title: wp.paper?.title ?? "Untitled paper",
      url: wp.paper?.pdfUrl ?? null,
      pdfUrl: wp.paper?.pdfUrl ?? null,
      doi: wp.paper?.doi ?? null,
      authors: wp.paper?.authors ?? [],
      publicationYear: wp.paper?.publicationYear ?? null,
      venue: wp.paper?.venue ?? null,
      notes: wp.notes ?? null,
    })),
    citations: citationRows,
  };
};

async function findOrCreatePaperInTx(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  input: {
    title: string;
    doi?: string | null | undefined;
    abstract?: string | null | undefined;
    authors?: string[] | undefined;
    publicationYear?: number | null | undefined;
    venue?: string | null | undefined;
    pdfUrl?: string | null | undefined;
    url?: string | null | undefined;
  }
) {
  let paper = input.doi
    ? await tx.orm.public.Paper.whereUnique({ doi: input.doi }).first()
    : null;

  if (!paper) {
    paper = await tx.orm.public.Paper.create({
      title: input.title,
      doi: input.doi ?? null,
      abstract: input.abstract ?? null,
      authors: input.authors ?? [],
      publicationYear: input.publicationYear ?? null,
      venue: input.venue ?? null,
      pdfUrl: input.pdfUrl ?? input.url ?? null,
    });
  }

  return paper;
}

/**
 * Upserts a Paper (by DOI when present) and links it to a workspace.
 */
export const addPaperToWorkspaceDb = async (
  workspaceId: number,
  userId: number,
  input: AddWorkspacePaperInput
) =>
  await db.transaction(async (tx) => {
    const paper = await findOrCreatePaperInTx(tx, input);

    const existingLink = await tx.orm.public.WorkspacePaper.where({
      workspaceId,
      paperId: paper.id,
    }).first();

    if (!existingLink) {
      await tx.orm.public.WorkspacePaper.create({
        workspaceId,
        paperId: paper.id,
        addedBy: userId,
        notes: input.notes ?? null,
      });
    }

    return paper;
  });

/**
 * Lists all bookmarked papers for a user, ordered by most recently saved.
 */
export const getBookmarksForUser = async (userId: number) => {
  const rows = await UserBookmark.where({ userId })
    .include("paper")
    .orderBy((b) => b.createdAt.desc())
    .all();

  return rows.map((row) => ({
    id: row.paperId,
    externalId: row.paper?.doi
      ? `doi:${row.paper.doi}`
      : `db:${row.paperId}`,
    title: row.paper?.title ?? "Untitled paper",
    url: row.paper?.pdfUrl ?? null,
    pdfUrl: row.paper?.pdfUrl ?? null,
    doi: row.paper?.doi ?? null,
    authors: row.paper?.authors ?? [],
    publicationYear: row.paper?.publicationYear ?? null,
    venue: row.paper?.venue ?? null,
    abstract: row.paper?.abstract ?? null,
    createdAt: row.createdAt,
  }));
};

/**
 * Saves a paper to a user's personal bookmarks/collections.
 */
export const addBookmarkForUserDb = async (
  userId: number,
  input: BookmarkPaperInput
) =>
  await db.transaction(async (tx) => {
    const paper = await findOrCreatePaperInTx(tx, input);

    const existing = await tx.orm.public.UserBookmark.where({
      userId,
      paperId: paper.id,
    }).first();

    if (!existing) {
      await tx.orm.public.UserBookmark.create({
        userId,
        paperId: paper.id,
      });
    }

    return paper;
  });

/**
 * Removes a paper from a user's bookmarks by DOI or title.
 */
export const removeBookmarkForUserDb = async (
  userId: number,
  input: { doi?: string | null | undefined; title: string }
) => {
  const rows = await UserBookmark.where({ userId }).include("paper").all();
  const normTitle = input.title.trim().toLowerCase();
  const match = rows.find((row) => {
    if (input.doi && row.paper?.doi === input.doi) return true;
    return row.paper?.title.trim().toLowerCase() === normTitle;
  });
  if (!match) return false;

  await UserBookmark.where({ userId, paperId: match.paperId }).delete();
  return true;
};

/**
 * Stages a citation link in a workspace, creating a Paper record if no paperId is provided.
 */
export const stageCitationInWorkspaceDb = async (
  workspaceId: number,
  userId: number,
  input: StageCitationInput
) =>
  await db.transaction(async (tx) => {
    let resolvedPaperId = input.paperId;

    if (!resolvedPaperId) {
      const createdPaper = await tx.orm.public.Paper.create({
        title: input.title,
        pdfUrl: input.paperUrl ?? null,
      });
      resolvedPaperId = createdPaper.id;
    }

    return await tx.orm.public.StagedCitation.create({
      workspaceId,
      paperId: resolvedPaperId,
      userId,
      title: input.title,
      quotedText: input.quotedText,
      paperUrl: input.paperUrl ?? null,
    });
  });

export function computeQueryHash(query: string): string {
  return crypto
    .createHash("sha256")
    .update(query.trim().toLowerCase())
    .digest("hex");
}

/**
 * Looks up a cached `PaperRelevance` explanation for a paper + query hash,
 * returning null if not cached or if the table has not been migrated yet.
 */
export async function getCachedPaperRelevance(input: {
  doi?: string | null | undefined;
  title: string;
  query: string;
}) {
  try {
    const paper = input.doi
      ? await Paper.whereUnique({ doi: input.doi }).first()
      : await Paper.where({ title: input.title }).first();
    if (!paper) return null;

    const queryHash = computeQueryHash(input.query);
    const cached = await PaperRelevance.where({
      paperId: paper.id,
      queryHash,
    }).first();

    if (!cached) return null;
    return {
      paperId: cached.paperId,
      summary: cached.summary,
      keyPoints: cached.keyPoints ?? [],
      probedSource: cached.probedSource ?? "metadata",
      usedLlm: cached.usedLlm,
      cached: true,
    };
  } catch (error) {
    console.log("PaperRelevance cache lookup skipped:", error);
    return null;
  }
}

/**
 * Persists a generated `PaperRelevance` explanation for a paper + query.
 */
export async function savePaperRelevance(input: {
  doi?: string | null | undefined;
  title: string;
  abstract?: string | null | undefined;
  venue?: string | null | undefined;
  url?: string | null | undefined;
  pdfUrl?: string | null | undefined;
  query: string;
  summary: string;
  keyPoints: string[];
  probedSource: string;
  usedLlm: boolean;
}) {
  try {
    const queryHash = computeQueryHash(input.query);
    await db.transaction(async (tx) => {
      const paper = await findOrCreatePaperInTx(tx, {
        title: input.title,
        doi: input.doi,
        abstract: input.abstract,
        venue: input.venue,
        pdfUrl: input.pdfUrl,
        url: input.url,
      });

      const existing = await tx.orm.public.PaperRelevance.where({
        paperId: paper.id,
        queryHash,
      }).first();

      if (existing) {
        await tx.orm.public.PaperRelevance.whereUnique({
          id: existing.id,
        }).update({
          summary: input.summary,
          keyPoints: input.keyPoints,
          probedSource: input.probedSource,
          usedLlm: input.usedLlm,
        });
      } else {
        await tx.orm.public.PaperRelevance.create({
          paperId: paper.id,
          queryHash,
          queryText: input.query.trim(),
          summary: input.summary,
          keyPoints: input.keyPoints,
          probedSource: input.probedSource,
          usedLlm: input.usedLlm,
        });
      }
    });
  } catch (error) {
    console.log("PaperRelevance persistence skipped:", error);
  }
}