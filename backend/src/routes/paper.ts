import { Router } from "express";
import { comparePapers } from "../controllers/paper";
import { comparePapersSchema } from "../middleware/schema";
import { validateBody } from "../middleware/validateBodySchema";
import { verifyAuthToken } from "../utils/jwt";

const paperRouter = Router();

paperRouter.post(
  "/compare",
  verifyAuthToken,
  validateBody(comparePapersSchema),
  comparePapers
);

export default paperRouter;
