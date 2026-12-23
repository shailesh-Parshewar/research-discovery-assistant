import { validateBody } from "./validateBodySchema";
import { searchPapersSchema } from "./schema";

export const sanitizeSearchPapers = validateBody(searchPapersSchema);
