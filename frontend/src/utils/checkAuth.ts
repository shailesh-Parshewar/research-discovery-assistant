import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "token";

/**
 * Checks if user is authenticated by checking if token cookie exists.
 */
export async function checkAuthenticated(): Promise<boolean> {
  const cookieData = await cookies();
  const token = cookieData.get(AUTH_COOKIE_NAME)?.value;

  return typeof token === "string" && token.trim().length > 0;
}