import { db } from "../prisma/db";

export const User = db.orm.public.User
export const Workspace = db.orm.public.Workspace
export const WorkspaceMember = db.orm.public.WorkspaceMember

export const getWorkspacesFromUser = async (userId : number) => await WorkspaceMember.where({ userId }).select("role").include("workSpace").all()