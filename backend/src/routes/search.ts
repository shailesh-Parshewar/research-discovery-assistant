import { Router } from "express";
import { search } from "../controllers/search";
import { sanitizeSearchPapers } from "../middleware/searchPapers";
import { verifyAuthToken } from "../utils/jwt";

const searchRouter = Router();

searchRouter.post("/", verifyAuthToken, sanitizeSearchPapers, search);

export default searchRouter;
