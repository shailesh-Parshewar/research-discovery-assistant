import { z } from "zod";
import { createWorkspaceSchema, signInSchema, signUpSchema } from "./auth.schema";
import type { AuthLocals } from "../utils/jwt";

// this is for when user is unauthenticated and is trying to sign-in or sign-up
export type ValidatedRequestHandler<
  TSchema extends z.ZodType,
  LocalsObj extends Record<string, any> = Record<string, any>,
  P = ParamsDictionary,
  ResBody = any,
  ReqQuery = Query,
> = RequestHandler<P, ResBody, z.infer<TSchema>, ReqQuery, LocalsObj>;

// this is for when an authenticated user creates something. For example, workspaces.
export type AuthenticatedValidatedRequestHandler<
  TSchema extends z.ZodType,
  P = ParamsDictionary,
  ResBody = any,
  ReqQuery = Query,
> = RequestHandler<P, ResBody, z.infer<TSchema>, ReqQuery, AuthLocals>;

function validateBody<TSchema extends z.ZodType>(
  schema: TSchema
): ValidatedRequestHandler<TSchema> {
  return (req, res, next) => {
    if (!req.body) {
      res.status(400).json({ error: "Request body is empty" });
      return;
    }

    const parsedData = schema.safeParse(req.body);
    if (!parsedData.success) {
      console.log("zod error : ", parsedData.error)
      res.status(400).json({ error: "Malformed request body" });
      return;
    }

    req.body = parsedData.data;
    next();
  };
}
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