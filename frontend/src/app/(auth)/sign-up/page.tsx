import AuthForm from "../form";
import { redirect } from "next/navigation";
import { checkAuthenticated } from "@/utils/checkAuth";

async function SignUpPage() {
  if (await checkAuthenticated()) redirect("/");

  return <AuthForm mode="sign-up" />;
}

export default SignUpPage;
