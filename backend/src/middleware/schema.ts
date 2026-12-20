import z from "zod";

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

export type createWorkspaceSchemaType = z.infer<typeof createWorkspaceSchema> 
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
