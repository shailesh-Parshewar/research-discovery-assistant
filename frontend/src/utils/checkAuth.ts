"use server"

import { cookies } from "next/headers"

/**
 * checks if user is authenticated by checking if token cookie exists.
 * @returns Boolean
 */
export const checkAuthenticated = async () => {
    const cookieData = await cookies();
    const token = cookieData.get("token")

    if(token && token.value.trim().length > 0) return true 
    else return false
} 