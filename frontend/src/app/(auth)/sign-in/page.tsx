import { Box, Center } from "@chakra-ui/react";
import AuthForm from "../form";

function SignInPage() {
  return (
    
      <Center h="svh" w="svw">
        <AuthForm mode="sign-in" />
      </Center>
    
  );
}

export default SignInPage;
