import { signInSchema, signUpSchema } from "./schema";
import { validateBody } from "./validateBodySchema";




export const sanitizeSignIn = validateBody(signInSchema);
export const sanitizeSignUp = validateBody(signUpSchema);
