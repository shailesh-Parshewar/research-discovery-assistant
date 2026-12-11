"use client";

import { PasswordInput } from "@/components/ui/password-input";
import {
  Box,
  Button,
  Card,
  Checkbox,
  Field,
  Fieldset,
  HStack,
  Input,
  Link,
  Separator,
  Spacer,
  Text,
} from "@chakra-ui/react";
import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import z from "zod";

export const SignUpSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(20, "Username cannot exceed 20 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores",
    ),

  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .max(254, "Email cannot exceed 254 characters")
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password cannot exceed 128 characters")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^a-zA-Z0-9]/,
      "Password must contain at least one special character",
    ),
});

export type SignUpFormData = z.infer<typeof SignUpSchema>;

const handleSignIn = async (data: SignUpFormData) => {
  console.log("form sign in");
  const res = await fetch("api/auth/sign-in", {
    method : "POST",
    headers : {
      "content-type" : "application/json"
    },
    body: JSON.stringify(data)
  })

  const resData = await res.json()
  console.log("response : ", resData)
};

const handleSignUp = async (data: SignUpFormData) => {
  console.log("form sign up");
   const res = await fetch("api/auth/sign-up", {
    method : "POST",
    headers : {
      "content-type" : "application/json"
    },
    body: JSON.stringify(data)
  })

  const resData = await res.json()
  console.log("response : ", resData)
};

const AuthForm = ({ mode }: { mode: "sign-in" | "sign-up" }) => {
  const form = useForm<SignUpFormData>({
    defaultValues: {
      email: "",
      password: "",
      username: mode == "sign-in" ? "registered" : "",
    },
    validators: {
      onChange: SignUpSchema,
      onBlur: SignUpSchema,
      onSubmit: SignUpSchema,
    },
    onSubmit: async ({ value }) => {
      console.log("form submit hit!");
      if (mode == "sign-in") handleSignIn(value);
      else handleSignUp(value);
    },
  });

  const [rememberMe, setRememberMe] = useState(false);

  return (
    <Card.Root minH="xl" w="sm">
      <Card.Header>
        <Card.Title fontSize={"2xl"} textAlign={"center"}>
          {mode == "sign-in"
            ? "Welcome Back"
            : "Create Your ScholarStream Account"}
        </Card.Title>
      </Card.Header>
      <Card.Body>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();

            form.handleSubmit();
          }}
        >
          <form.Subscribe
            selector={(state) => state.errors}
            children={(errors) => (
              <Box h={8}>
                {errors.length > 0 ? (
                  <Card.Root
                    borderColor={"border.error"}
                    rounded={"sm"}
                    w={"full"}
                    h={8}
                    bgColor={"bg.error"}
                    py={1}
                  >
                    <Text
                      textAlign={"center"}
                      color={"fg.error"}
                      fontSize={"xs"}
                    >
                      Check highlighted fields before proceeding
                    </Text>
                  </Card.Root>
                ) : null}{" "}
              </Box>
            )}
          />
          <Fieldset.Root gapY={2}>
            {mode == "sign-up" ? (
              <form.Field
                name="username"
                children={(field) => (
                  <Field.Root invalid={field.state.meta.errors.length > 0}>
                    <Field.Label>Username</Field.Label>
                    <Input
                      outlineColor={{ _focus: "green.focusRing" }}
                      name="username"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />

                    <Box maxH={2} minH={2}>
                      <Field.ErrorText>
                        {field.state.meta.errors[0]?.message ??
                          "Something bad happened"}
                      </Field.ErrorText>
                    </Box>
                  </Field.Root>
                )}
              />
            ) : null}

            <form.Field
              name="email"
              children={(field) => (
                <Field.Root invalid={field.state.meta.errors.length > 0}>
                  <Field.Label>Email</Field.Label>
                  <Input
                    outlineColor={{ _focus: "green.focusRing" }}
                    name="email"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  <Box maxH={1} minH={1}>
                    <Field.ErrorText>
                      {field.state.meta.errors[0]?.message ??
                        "Something bad happened"}
                    </Field.ErrorText>
                  </Box>
                </Field.Root>
              )}
            />
            <form.Field
              name="password"
              children={(field) => (
                <Field.Root invalid={field.state.meta.errors.length > 0}>
                  <Field.Label>Password</Field.Label>
                  <PasswordInput
                    transition={"none"}
                    _focus={{
                      outlineColor: "green.muted",
                      borderColor: "green.border",
                      outlineOffset: 2,
                      outlineWidth: 2,
                      borderWidth: 0.1,
                    }}
                    visibilityIcon={{
                      on: <Text>Show</Text>,
                      off: <Text>Hide</Text>,
                    }}
                    type="password"
                    name="password"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  <Box maxH={1} minH={1}>
                    <Field.ErrorText>
                      {field.state.meta.errors[0]?.message ??
                        "Something bad happened"}
                    </Field.ErrorText>
                  </Box>
                </Field.Root>
              )}
            />
            <HStack
              justifyContent={"space-between"}
              alignItems={"center"}
              mt={6}
            >
              <Checkbox.Root
                size="sm"
                gapX={2}
                checked={rememberMe}
                onCheckedChange={() => setRememberMe((prev) => !prev)}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label
                  fontSize={"xs"}
                  color={rememberMe ? "" : "fg.subtle"}
                >
                  remember me
                </Checkbox.Label>
              </Checkbox.Root>
              <Text fontSize={"xs"} color={"success.600"}>
                Forgot password?
              </Text>
            </HStack>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
              children={([canSubmit, isSubmitting]) => (
                <Button
                  w={"full"}
                  type="submit"
                  justifyContent={"space-between"}
                  size="lg"
                  bg="primary"
                  color="white"
                  px={4}
                  _hover={{ opacity: 0.9 }}
                  // disabled={!canSubmit}
                  loading={isSubmitting}
                >
                  {mode == "sign-in" ? "Log in" : "Sign up"}
                  <Text fontSize="lg" lineHeight="1">
                    →
                  </Text>
                </Button>
              )}
            />
            <HStack justify="center" flexWrap="wrap" gap={1}>
              <Text fontSize="sm" color="fg.muted">
                {mode == "sign-in"
                  ? "New to ScholarStream?"
                  : "Already have an account?"}
              </Text>

              <Link
                href={mode == "sign-up" ? "sign-in" : "sign-up"}
                color="success.500"
                fontSize="sm"
                fontWeight="medium"
              >
                {mode == "sign-in" ? "Create an account" : "Sign in"}
              </Link>
            </HStack>
          </Fieldset.Root>
        </form>
      </Card.Body>
    </Card.Root>
  );
};

export default AuthForm;
