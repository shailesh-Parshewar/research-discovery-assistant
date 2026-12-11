import AuthForm from "../form";
import { redirect } from "next/navigation";
import { checkAuthenticated } from "@/utils/checkAuth";

async function SignInPage() {
  
  if(await checkAuthenticated())  redirect("/");

  return <AuthForm mode="sign-in" />;
}

export default SignInPage;
