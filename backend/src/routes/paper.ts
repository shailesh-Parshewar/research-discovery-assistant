import { Router } from "express";
import {
  comparePapers,
  explainPaperRelevanceHandler,
  lookupPaper,
} from "../controllers/paper";
import {
  comparePapersSchema,
  paperRelevanceSchema,
} from "../middleware/schema";
import { validateBody } from "../middleware/validateBodySchema";
import { verifyAuthToken } from "../utils/jwt";

const paperRouter = Router();

paperRouter.get("/lookup", verifyAuthToken, lookupPaper);
paperRouter.post(
  "/compare",
  verifyAuthToken,
  validateBody(comparePapersSchema),
  comparePapers
);
paperRouter.post(
  "/relevance",
  verifyAuthToken,
  validateBody(paperRelevanceSchema),
  explainPaperRelevanceHandler
);

export default paperRouter;
