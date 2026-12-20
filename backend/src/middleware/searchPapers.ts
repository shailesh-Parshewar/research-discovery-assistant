import { z } from "zod";
import { RESEARCH_DATABASES } from "../services/types";
import { validateBody } from "./validateBodySchema";

export const searchPapersSchema = z
  .object({
    query: z.string().trim().min(1, "Search query is required"),
    databases: z.array(z.enum(RESEARCH_DATABASES)).min(1).optional(),
    limit: z.number().int().min(1).max(50).optional(),
    openAccessOnly: z.boolean().optional(),
    fromYear: z.number().int().min(1000).max(3000).optional(),
    toYear: z.number().int().min(1000).max(3000).optional(),
  })
  .refine(
    (data) =>
      data.fromYear === undefined ||
      data.toYear === undefined ||
      data.fromYear <= data.toYear,
    { message: "fromYear must be less than or equal to toYear" }
  );

export type SearchPapersInput = z.infer<typeof searchPapersSchema>;

export const sanitizeSearchPapers = validateBody(searchPapersSchema);
