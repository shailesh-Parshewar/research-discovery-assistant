import type { bookmarkPaperSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import {
  addBookmarkForUserDb,
  getBookmarksForUser,
  removeBookmarkForUserDb,
} from "./db.utils";

export const listBookmarks: AuthenticatedRequestHandler = async (_req, res) => {
  try {
    const user = res.locals.user;
    const bookmarks = await getBookmarksForUser(user.userId);
    return res.status(200).json({ message: "ok", data: bookmarks });
  } catch (error) {
    console.log("Error (listBookmarks):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const addBookmark: AuthenticatedValidatedRequestHandler<
  typeof bookmarkPaperSchema
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const paper = await addBookmarkForUserDb(user.userId, req.body);
    return res.status(200).json({ message: "ok", data: paper });
  } catch (error) {
    console.log("Error (addBookmark):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const removeBookmark: AuthenticatedValidatedRequestHandler<
  typeof bookmarkPaperSchema
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const removed = await removeBookmarkForUserDb(user.userId, req.body);
    return res.status(200).json({ message: "ok", data: { removed } });
  } catch (error) {
    console.log("Error (removeBookmark):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
