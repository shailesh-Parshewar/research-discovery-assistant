import { Router } from "express";
import {
  addBookmark,
  listBookmarks,
  removeBookmark,
} from "../controllers/bookmark";
import { bookmarkPaperSchema } from "../middleware/schema";
import { validateBody } from "../middleware/validateBodySchema";
import { verifyAuthToken } from "../utils/jwt";

const bookmarkRouter = Router();

bookmarkRouter.get("/", verifyAuthToken, listBookmarks);
bookmarkRouter.post(
  "/",
  verifyAuthToken,
  validateBody(bookmarkPaperSchema),
  addBookmark
);
bookmarkRouter.delete(
  "/",
  verifyAuthToken,
  validateBody(bookmarkPaperSchema),
  removeBookmark
);

export default bookmarkRouter;
