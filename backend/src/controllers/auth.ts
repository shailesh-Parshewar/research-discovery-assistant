import type {
  ValidatedRequestHandler,
  signInSchema,
  signUpSchema,
} from "../middleware/auth";

export const signUp: ValidatedRequestHandler<typeof signUpSchema> = async (
  req,
  res
) => {
  try {
    const { email, username, password } = req.body;

    return res.status(200).json({ message: "ok", user: { email, username } });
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

    return res.status(200).json({ message: "ok", email });
  } catch {
    return res.status(500).json({ error: "Something went wrong" });
  }
};
