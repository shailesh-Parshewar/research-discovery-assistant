import { Router } from "express";
import { sanitizeSignIn, sanitizeSignUp } from "../middleware/auth";
import { signIn, signUp } from "../controllers/auth";

const authRouter = Router();

authRouter.post("/sign-in", sanitizeSignIn, signIn);
authRouter.post("/sign-up", sanitizeSignUp, signUp);

export default authRouter;