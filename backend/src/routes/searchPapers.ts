import { Router } from "express";
import { searchPapers } from "../controllers/searchPapers";
import { sanitizeSearchPapers } from "../middleware/searchPapers";
import { verifyAuthToken } from "../utils/jwt";

const searchPapersRouter = Router();

searchPapersRouter.post("/", verifyAuthToken, sanitizeSearchPapers, searchPapers);

export default searchPapersRouter;
