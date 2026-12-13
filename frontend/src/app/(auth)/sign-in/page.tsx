import { checkAuthenticated } from "@/utils/checkAuth";
import { redirect } from "next/navigation";
import AuthForm from "../form";

export const instant = false;

export default async function SignInPage() {
  if (await checkAuthenticated()) redirect("/");

  return <AuthForm mode="sign-in" />;
}
