import { z } from "zod";
import { createWorkspaceSchema } from "./auth.schema";
import { validateBody } from "./validateBodySchema";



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

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;


export const sanitizeSignIn = validateBody(signInSchema);
export const sanitizeSignUp = validateBody(signUpSchema);
export const sanitizeWorkspace = validateBody(createWorkspaceSchema)