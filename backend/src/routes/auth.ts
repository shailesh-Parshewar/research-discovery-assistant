import { Router } from "express";
import { sanitizeSignIn, sanitizeSignUp } from "../middleware/auth";
import { signIn, signUp } from "../controllers/auth";
import { DeleteAuthToken, verifyAuthToken } from "../utils/jwt";

const authRouter = Router();

authRouter.post("/sign-in", sanitizeSignIn, signIn);
authRouter.post("/sign-up", sanitizeSignUp, signUp);
authRouter.post("/sign-out", verifyAuthToken, async (req, res) => {
    try {
        DeleteAuthToken(res);
        return res.status(200).json({ message: "ok"})
    } catch (error) {
        console.log("Error : ", error);
        return res.status(200).json({ error : "Something went wrong"})
    }
})
authRouter.get("/me", verifyAuthToken, async (req,res) => { return res.status(200).json({ message: "ok", ok : true, data : res.locals.user})})

export default authRouter;