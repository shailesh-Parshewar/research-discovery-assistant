import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import type { CookieOptions, RequestHandler, Response } from "express";
import type { ParamsDictionary, Query } from "express-serve-static-core";
import { z } from "zod";


// auth token schema uses zod so as to parse the decoded payload easily later on in verification stage
const authTokenPayloadSchema = z.object({
  userId: z.number(),
  email: z.email(),
  username: z.string().min(1),
});

export type AuthTokenPayload = z.infer<typeof authTokenPayloadSchema>;

export interface AuthLocals {
  user: AuthTokenPayload;
}

export type AuthenticatedRequestHandler<
  P = ParamsDictionary,
  ResBody = any,
  ReqBody = any,
  ReqQuery = Query,
> = RequestHandler<P, ResBody, ReqBody, ReqQuery, AuthLocals>;

const AUTH_COOKIE_NAME = "token";
const DEFAULT_JWT_EXPIRES_IN = "7d";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const authCookieBaseOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax",
  path: "/",
};


// getting jwt secret key from env
function getJwtSecret(): string {

  const secret = process.env["JWT_SECRET"];
  // return key if it exists and is not empty
  if (secret && secret.trim().length > 0) {
    return secret;
  }

  // throw error in prod environment
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("JWT_SECRET environment variable is required in production");
  }


  return "dev-jwt-secret-change-in-production";
}

export const signAuthToken = (payload: AuthTokenPayload, res: Response) => {
  // getting expires_in from env if it doesn't exist we get the default value
  const expiresIn = (process.env["JWT_EXPIRES_IN"] ||
    DEFAULT_JWT_EXPIRES_IN) as NonNullable<SignOptions["expiresIn"]>;


  // get signed jwt token using secret, expires_in value and a payload
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn });
  
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...authCookieBaseOptions,
    maxAge: SEVEN_DAYS_MS,
  });

  return token;
};

export const verifyAuthToken: AuthenticatedRequestHandler = (req, res, next) => {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  
  // this is make sure the changes to token name is reflected across.
  const token = cookies?.[AUTH_COOKIE_NAME];

  // check if token is null or not provided
  if (typeof token !== "string" || token.trim().length === 0) {
    res.status(401).json({ error: "Access denied. No token provided." });
    return;
  }

  // verify the token using the secret key
  try {
    const decoded = jwt.verify(token, getJwtSecret());

    // making sure the payload schema matches the schema specified
    const parsed = authTokenPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      throw new Error("Invalid token payload");
    }

    res.locals.user = parsed.data;
    next();
  } catch {
    res.clearCookie(AUTH_COOKIE_NAME, authCookieBaseOptions);
    res.status(403).json({ error: "Invalid or expired token." });
  }
};


export const DeleteAuthToken = (res: Response) => {
  res.cookie(AUTH_COOKIE_NAME, "", {
    ...authCookieBaseOptions,
    maxAge: 0
  })
}