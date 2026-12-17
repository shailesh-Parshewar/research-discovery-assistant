import { getCurrentUser } from "@/utils/auth.actions";
import { redirect } from "next/navigation";
import AuthForm from "../form";

export const instant = false;

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return <AuthForm mode="sign-in" />;
}
