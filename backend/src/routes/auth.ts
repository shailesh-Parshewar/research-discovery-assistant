import { Router } from "express";
import { sanitizeSignIn, sanitizeSignUp } from "../middleware/auth";
import { signIn, signUp } from "../controllers/auth";
import { verifyAuthToken } from "../utils/jwt";

const authRouter = Router();

authRouter.post("/sign-in", sanitizeSignIn, signIn);
authRouter.post("/sign-up", sanitizeSignUp, signUp);
authRouter.get("/me", verifyAuthToken, async (req,res) => { return res.status(200).json({ message: "ok" })})

export default authRouter;