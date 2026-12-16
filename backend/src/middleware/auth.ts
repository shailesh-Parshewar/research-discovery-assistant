import type { RequestHandler } from "express";
import type { ParamsDictionary, Query } from "express-serve-static-core";
import { z } from "zod";
import { createWorkspaceSchema, signInSchema, signUpSchema } from "./auth.schema";

export type ValidatedRequestHandler<
  TSchema extends z.ZodType,
  LocalsObj extends Record<string, any> = Record<string, any>,
  P = ParamsDictionary,
  ResBody = any,
  ReqQuery = Query,
> = RequestHandler<P, ResBody, z.infer<TSchema>, ReqQuery, LocalsObj>;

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
      res.status(400).json({ error: "Malformed request body" });
      return;
    }

    req.body = parsedData.data;
    next();
  };
}

export const sanitizeSignIn = validateBody(signInSchema);
export const sanitizeSignUp = validateBody(signUpSchema);
export const sanitizeWorkspace = validateBody(createWorkspaceSchema)