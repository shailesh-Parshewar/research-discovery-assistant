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