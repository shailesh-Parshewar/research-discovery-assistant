import z from "zod";
import { RESEARCH_DATABASES } from "../services/types";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .toLowerCase()
  .pipe(z.email());

export const signUpSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const createWorkspaceSchema = z.object({
    name: z.string().min(1),
    description : z.string().min(10),
    domain: z.string(),
    emailsToInvite : z.email().array().optional()
})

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
export type createWorkspaceSchemaType = z.infer<typeof createWorkspaceSchema> 
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
