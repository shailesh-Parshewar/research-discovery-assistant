import { cookies } from "next/headers";
import { cache } from "react";
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:5000"

export type User = {
  username: string,
  userId : number,
  email : string
}

export type ApiSuccessResponse<T> = {
  message: "ok",
  ok : true
  data : T | null
}
export type ApiErrorResponse = {
  error: string
  ok: false
} 

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse


async function apiGet<T>(input : RequestInfo | URL, init ?: RequestInit) : Promise<T | null> {
  const res = await fetch(input, init)

  const data = await res.json() as ApiResponse<T>
  if(!data.ok) return null

  return data.data
}

/**
 * Checks if user is authenticated by checking if token cookie exists.
 */
export const getCurrentUser = cache(async () => {
  try {
    const cookieStore = await cookies()
    const res = await apiGet<User>(`${backendUrl}/auth/me`, {
      headers: {
        cookie: cookieStore.toString()
      },
      cache: "no-store"
    })
    return res
  } catch (error) {
    console.log("dev-error :", error)
    return null
  }
}
)
