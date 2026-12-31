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
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(100, "Workspace name cannot exceed 100 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Workspace description cannot exceed 1000 characters")
    .optional()
    .default(""),
  researchDomain: z
    .string()
    .trim()
    .max(150, "Research domain cannot exceed 150 characters")
    .optional()
    .default(""),
  visibility: z.enum(["private", "shared"]).optional().default("private"),
  inviteEmails: z.array(emailSchema).optional().default([]),
});

export const searchPapersSchema = z
  .object({
    query: z.string().trim().min(1, "Search query is required"),
    databases: z.array(z.enum(RESEARCH_DATABASES)).min(1).optional(),
    limit: z.number().int().min(1).max(50).optional(),
    openAccessOnly: z.boolean().optional(),
    fromYear: z.number().int().min(1000).max(3000).optional(),
    toYear: z.number().int().min(1000).max(3000).optional(),
    searchMode: z.enum(["semantic", "keyword"]).optional(),
    workspaceId: z.number().int().positive().optional(),
  })
  .refine(
    (data) =>
      data.fromYear === undefined ||
      data.toYear === undefined ||
      data.fromYear <= data.toYear,
    { message: "fromYear must be less than or equal to toYear" }
  );


const httpUrlSchema = z
  .string()
  .trim()
  .url("Valid paper URL is required")
  .refine(
    (value) => value.startsWith("http://") || value.startsWith("https://"),
    { message: "URL must use http or https" }
  );

export const comparePapersSchema = z.object({
  paperAUrl: httpUrlSchema,
  paperBUrl: httpUrlSchema,
  focus: z.string().trim().max(500).optional(),
});

export const addWorkspacePaperSchema = z.object({
  title: z.string().trim().min(1, "Paper title is required").max(500),
  url: z.string().trim().url().nullable().optional(),
  pdfUrl: z.string().trim().url().nullable().optional(),
  doi: z.string().trim().max(255).nullable().optional(),
  authors: z.array(z.string().trim()).optional().default([]),
  publicationYear: z.number().int().min(1000).max(3000).nullable().optional(),
  venue: z.string().trim().max(300).nullable().optional(),
  abstract: z.string().trim().nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const stageCitationSchema = z.object({
  title: z.string().trim().min(1, "Citation title is required").max(500),
  quotedText: z
    .string()
    .trim()
    .min(1, "Citation text or reference note is required")
    .max(5000),
  paperUrl: z.string().trim().url().nullable().optional(),
  paperId: z.number().int().positive().optional(),
});

export const inviteMembersSchema = z.object({
  inviteEmails: z
    .array(z.string().trim().email("Valid email address is required"))
    .min(1, "At least one email is required")
    .max(20),
  role: z.enum(["viewer", "researcher"]).optional().default("viewer"),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["viewer", "researcher"]),
});

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const bookmarkPaperSchema = z.object({
  externalId: z.string().trim().optional(),
  title: z.string().trim().min(1, "Paper title is required").max(500),
  url: z.string().trim().url().nullable().optional(),
  pdfUrl: z.string().trim().url().nullable().optional(),
  doi: z.string().trim().max(255).nullable().optional(),
  authors: z.array(z.string().trim()).optional().default([]),
  publicationYear: z.number().int().min(1000).max(3000).nullable().optional(),
  venue: z.string().trim().max(300).nullable().optional(),
  abstract: z.string().trim().nullable().optional(),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters")
    .max(50, "Username must be at most 50 characters"),
});

export const paperRelevanceSchema = z.object({
  query: z.string().trim().min(1, "Search query is required").max(500),
  doi: z.string().trim().max(255).nullable().optional(),
  title: z.string().trim().min(1, "Paper title is required").max(500),
  abstract: z.string().trim().nullable().optional(),
  venue: z.string().trim().max(300).nullable().optional(),
  url: z.string().trim().url().nullable().optional(),
  pdfUrl: z.string().trim().url().nullable().optional(),
});

export type PaperRelevanceInput = z.infer<typeof paperRelevanceSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type BookmarkPaperInput = z.infer<typeof bookmarkPaperSchema>;
export type InviteMembersInput = z.infer<typeof inviteMembersSchema>;
export type AddWorkspacePaperInput = z.infer<typeof addWorkspacePaperSchema>;
export type StageCitationInput = z.infer<typeof stageCitationSchema>;
export type ComparePapersInput = z.infer<typeof comparePapersSchema>;
export type SearchPapersInput = z.infer<typeof searchPapersSchema>;
export type createWorkspaceSchemaType = z.infer<typeof createWorkspaceSchema> 
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
