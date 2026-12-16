import { db } from "../prisma/db";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import { getWorkspacesFromUser } from "./db.utils";


export const getWorkspaceList : AuthenticatedRequestHandler = async (req, res) => {
    try {
        const user = res.locals.user;
        const workspaces = await getWorkspacesFromUser(user.userId);
        return res.status(200).json({message : "ok", data: workspaces})
    } catch (error) {
        console.log("Error : ", error)
        return res.status(500).json({ error : "Something went wrong"})
    }
}