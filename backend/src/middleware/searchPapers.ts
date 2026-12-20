import { z } from "zod";
import { validateBody } from "./validateBodySchema";

// Dummy schema placeholder — expand when search-papers logic is implemented
export const searchPapersSchema = z.object({
  query: z.string().trim().min(1, "Search query is required"),
  databases: z.array(z.string().trim().min(1)).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  openAccessOnly: z.boolean().optional(),
});

export type SearchPapersInput = z.infer<typeof searchPapersSchema>;

export const sanitizeSearchPapers = validateBody(searchPapersSchema);
