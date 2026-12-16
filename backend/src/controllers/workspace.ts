import { db } from "../prisma/db";
import type { AuthenticatedRequestHandler } from "../utils/jwt";


export const getWorkspaceList : AuthenticatedRequestHandler = async (req, res) => {
    try {
        const user = res.locals.user;
    } catch (error) {
        console.log("Error : ", error)
        return res.status(500).json({ error : "Something went wrong"})
    }
}