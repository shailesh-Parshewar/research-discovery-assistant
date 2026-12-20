import type { RequestHandler } from "express";
import type { ParamsDictionary, Query } from "express-serve-static-core";

import type z from "zod";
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


export function validateBody<TSchema extends z.ZodType>(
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