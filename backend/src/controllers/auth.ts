
import { db } from "../prisma/db";
import bcrypt from "bcrypt"
import { signAuthToken } from "../utils/jwt";
import type {
  signInSchema,
  signUpSchema,
  updateProfileSchema,
} from "../middleware/schema";
import type {
  AuthenticatedValidatedRequestHandler,
  ValidatedRequestHandler,
} from "../middleware/validateBodySchema";

const SALT_ROUNDS = 4

export const signUp: ValidatedRequestHandler<typeof signUpSchema> = async (
  req,
  res
) => {
  try {
    const { email, username, password } = req.body;

    const user = await db.orm.public.User.whereUnique({ email }).first();

    if (user) return res.status(400).json({ error: "user already exists" })

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

    // create user
    const createdUser = await db.orm.public.User.create({
      email,
      username,
      password: hashedPassword
    })

    // sign auth token
    signAuthToken({
      userId: createdUser.id,
      email: createdUser.email,
      username: createdUser.username
    }, res)

    return res.status(200).json({ message: "ok" });
  } catch {
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const signIn: ValidatedRequestHandler<typeof signInSchema> = async (
  req,
  res
) => {
  try {
    const { email, password } = req.body;

    // check if user exists
    const user = await db.orm.public.User.whereUnique({ email }).first();

    // if user doesn't exist then return
    if (!user) return res.status(400).json({ error: "Email or Password is not valid" })

    const passwordMatched = await bcrypt.compare(password, user.password)
    // if password doesn't match return
    if (!passwordMatched) return res.status(400).json({ error: "Email or Password is not valid" })
    
    // everything is good so we can sign the token now
    signAuthToken({ userId: user.id, email: user.email, username: user.username }, res)
    
    return res.status(200).json({ message: "ok", email });
  } catch(e) {
    console.log("error : ", e)
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const updateProfile: AuthenticatedValidatedRequestHandler<
  typeof updateProfileSchema
> = async (req, res) => {
  try {
    const authUser = res.locals.user;
    const { username } = req.body;

    await db.orm.public.User.whereUnique({ id: authUser.userId }).update({
      username,
    });

    const updatedPayload = {
      userId: authUser.userId,
      email: authUser.email,
      username,
    };
    signAuthToken(updatedPayload, res);

    return res.status(200).json({
      message: "ok",
      data: updatedPayload,
    });
  } catch (error) {
    console.log("Error (updateProfile):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
