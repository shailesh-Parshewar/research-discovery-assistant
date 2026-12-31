import { Router } from "express";
import { getSearchHistory, search } from "../controllers/search";
import { sanitizeSearchPapers } from "../middleware/searchPapers";
import { verifyAuthToken } from "../utils/jwt";

const searchRouter = Router();

searchRouter.get("/history", verifyAuthToken, getSearchHistory);
searchRouter.post("/", verifyAuthToken, sanitizeSearchPapers, search);

export default searchRouter;
