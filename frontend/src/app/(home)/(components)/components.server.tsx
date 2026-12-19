import { getCurrentUser } from "@/utils/auth.actions";
import { Suspense } from "react";
import { SignOutButton } from "./components";

export const SignOutButtonComp = async () => {
  const isUserSignedIn = await getCurrentUser();

  return (
     <Suspense>
        <SignOutButton isSignedIn={isUserSignedIn ? true : false} />
     </Suspense>
  );
};
