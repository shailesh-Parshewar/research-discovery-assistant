import { getCurrentUser } from "@/utils/auth.actions"
import { Box } from "@chakra-ui/react"
import { redirect } from "next/navigation"

export const instant = false
const page = async () => {
    if(!(await getCurrentUser())) redirect("/sign-in")
  return (
    <Box bg={"bg.muted"} minH={"full"}>page</Box>
  )
}

export default page