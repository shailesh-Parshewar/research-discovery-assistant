import { cookies } from "next/headers";
import { cache } from "react";
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:5000"
/**
 * Checks if user is authenticated by checking if token cookie exists.
 */
export const getCurrentUser = cache(async () => {
  try {
    const cookieStore = await cookies()
    const res = await fetch(`${backendUrl}/auth/me`, {
      headers: {
        cookie: cookieStore.toString()
      },
      cache: "no-store"
    })
    if (!res.ok) return null;
    else return res.json()
  } catch (error) {
    console.log("dev-error :", error)
    return false
  }
}
)
