import { checkAuthenticated } from "@/utils/checkAuth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function HomePage() {
  if (!(await checkAuthenticated())) redirect("/sign-in");

  return <>hello</>;
}