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
  queryText: string;
  filtersJson: Record<string, unknown> | null;
  resultCount: number;
}

/**
 * Persists a user's search query, applied filters, and result count to SearchHistory.
 */
export const createSearchHistory = async (input: CreateSearchHistoryInput) =>
  await SearchHistory.create({
    userId: input.userId,
    queryText: input.queryText,
    filtersJson: input.filtersJson as never,
    resultCount: input.resultCount,
  });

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