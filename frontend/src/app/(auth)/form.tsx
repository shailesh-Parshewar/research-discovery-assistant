"use client";

import {
  Button,
  Card,
  Field,
  Fieldset,
  Input,
  Link,
  Spacer,
  Text,
} from "@chakra-ui/react";
import { useState } from "react";

type SignUpFormData = { email: string; password: string; username: string };

const handleSignIn = async (data: SignUpFormData) => {
  console.log("form sign in");
};

const handleSignUp = async (data: SignUpFormData) => {
  console.log("form sign up");
};

const AuthForm = ({ mode }: { mode: "sign-in" | "sign-up" }) => {
  const [formData, setFormData] = useState<SignUpFormData>({
    email: "",
    password: "",
    username: "",
  });

  return (
    <Card.Root h="lg" w="lg">
      <Card.Header>
        <Card.Title fontSize={"2xl"} textAlign={"center"}>
          {mode == "sign-in" ? "Log in to your account" : "Create an account"}
        </Card.Title>
      </Card.Header>
      <Card.Body>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (mode == "sign-in") handleSignIn(formData);
            else handleSignUp(formData);
          }}
        >
          <Fieldset.Root gapY={2}>
            {mode == "sign-up" ? (
              <Field.Root>
                <Field.Label>Username</Field.Label>
                <Input
                  name="username"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      username: e.target.value,
                    }))
                  }
                />
              </Field.Root>
            ) : null}

            <Field.Root>
              <Field.Label>Email</Field.Label>
              <Input
                name="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>Password</Field.Label>
              <Input
                type="password"
                name="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, password: e.target.value }))
                }
              />
            </Field.Root>
            <Button w={"full"} type="submit">
              {mode == "sign-in" ? "Log in" : "Sign up"}
            </Button>
            {mode == "sign-up" ? (
              <Text>
                Already have an account? <Spacer />
                <Link href="/sign-in">Sign in here</Link>
              </Text>
            ) : (
              <Text>
                Don't have an account yet? <Spacer />{" "}
                <Link href="/sign-up">Sign up here</Link>
              </Text>
            )}
          </Fieldset.Root>
        </form>
      </Card.Body>
    </Card.Root>
  );
};

export default AuthForm;
