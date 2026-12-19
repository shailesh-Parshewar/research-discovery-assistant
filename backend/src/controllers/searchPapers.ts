import type { searchPapersSchema } from "../middleware/searchPapers";
import type { ValidatedRequestHandler } from "../middleware/validateBodySchema";
import type { AuthLocals } from "../utils/jwt";

export const searchPapers: ValidatedRequestHandler<
  typeof searchPapersSchema,
  AuthLocals
> = async (req, res) => {
  // Placeholder handler — main paper search logic goes here
  return res.status(200).json({
    message: "search-papers endpoint reached (not implemented yet)",
    user: res.locals.user,
    validatedBody: req.body,
  });
};
