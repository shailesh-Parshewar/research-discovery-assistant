"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Box,
  Button,
  Checkbox,
  Field,
  Fieldset,
  Flex,
  Heading,
  HStack,
  Input,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useState } from "react";
import { LuArrowRight, LuLock, LuMail, LuUser } from "react-icons/lu";
import z from "zod";

export const SignUpSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(20, "Username cannot exceed 20 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores"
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
      "Password must contain at least one special character"
    ),
});

export const SignInSchema = z.object({
  username: z.string(),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .max(254, "Email cannot exceed 254 characters")
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

export type SignUpFormData = z.infer<typeof SignUpSchema>;

async function submitAuth(
  mode: "sign-in" | "sign-up",
  data: SignUpFormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const endpoint = mode === "sign-in" ? "/api/auth/sign-in" : "/api/auth/sign-up";
  const payload =
    mode === "sign-in"
      ? { email: data.email, password: data.password }
      : {
          username: data.username,
          email: data.email,
          password: data.password,
        };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      return { ok: true };
    }

    const body = (await res.json().catch(() => null)) as {
      error?: string;
      message?: string;
    } | null;

    if (res.status === 401) {
      return {
        ok: false,
        error: body?.error || "Invalid email or password. Please try again.",
      };
    }

    if (res.status === 409) {
      return {
        ok: false,
        error:
          body?.error || "An account with this email already exists. Sign in instead.",
      };
    }

    return {
      ok: false,
      error:
        body?.error ||
        body?.message ||
        "Authentication failed. Please check your details and try again.",
    };
  } catch {
    return {
      ok: false,
      error: "Unable to reach the server. Please check your connection.",
    };
  }
}

const AuthForm = ({ mode }: { mode: "sign-in" | "sign-up" }) => {
  const isSignUp = mode === "sign-up";
  const activeSchema = isSignUp ? SignUpSchema : SignInSchema;
  const [rememberMe, setRememberMe] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
      username: isSignUp ? "" : "registered",
    } as SignUpFormData,
    validators: {
      onChange: activeSchema,
      onBlur: activeSchema,
      onSubmit: activeSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(null);
      const result = await submitAuth(mode, value);
      if (result.ok) {
        window.location.href = "/dashboard";
        return;
      }
      setServerError(result.error);
    },
  });

  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
      borderRadius="panel"
      boxShadow="card"
      p={{ base: 6, sm: 8 }}
      w="full"
    >
      <Stack gap={6}>
        {/* Mode Switcher */}
        <Flex
          bg="bg.subtle"
          p={1}
          borderRadius="control"
          borderWidth="1px"
          borderColor="border.subtle"
          gap={1}
        >
          <Link href="/sign-in" style={{ flex: 1, display: "flex" }}>
            <Flex
              w="full"
              py={2}
              px={3}
              borderRadius="control"
              align="center"
              justify="center"
              fontSize="xs"
              fontWeight={!isSignUp ? "semibold" : "medium"}
              bg={!isSignUp ? "bg.panel" : "transparent"}
              color={!isSignUp ? "fg.default" : "fg.muted"}
              boxShadow={!isSignUp ? "card" : "none"}
              transition="all 150ms ease"
            >
              Sign in
            </Flex>
          </Link>
          <Link href="/sign-up" style={{ flex: 1, display: "flex" }}>
            <Flex
              w="full"
              py={2}
              px={3}
              borderRadius="control"
              align="center"
              justify="center"
              fontSize="xs"
              fontWeight={isSignUp ? "semibold" : "medium"}
              bg={isSignUp ? "bg.panel" : "transparent"}
              color={isSignUp ? "fg.default" : "fg.muted"}
              boxShadow={isSignUp ? "card" : "none"}
              transition="all 150ms ease"
            >
              Create account
            </Flex>
          </Link>
        </Flex>

        {/* Heading */}
        <Stack gap={1.5}>
          <Text
            fontSize="2xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="accent"
          >
            {isSignUp ? "Get started" : "Welcome back"}
          </Text>
          <Heading size="xl" color="fg.default" letterSpacing="tight">
            {isSignUp ? "Create your account" : "Sign in to ScholarStream"}
            <Box as="span" color="accent">
              .
            </Box>
          </Heading>
          <Text fontSize="sm" color="fg.muted">
            {isSignUp
              ? "Start discovering papers, comparing evidence, and collaborating in seconds."
              : "Continue your literature reviews, saved collections, and shared workspaces."}
          </Text>
        </Stack>

        {/* Server Error Banner */}
        {serverError ? (
          <ErrorBanner
            title={isSignUp ? "Could not create account" : "Sign-in failed"}
            message={serverError}
          />
        ) : null}

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <Fieldset.Root gap={4}>
            {isSignUp ? (
              <form.Field name="username">
                {(field) => {
                  const showError =
                    field.state.meta.isTouched &&
                    field.state.meta.errors.length > 0;
                  return (
                    <Field.Root invalid={showError}>
                      <Field.Label
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        Username
                      </Field.Label>
                      <Box position="relative" w="full">
                        <Box
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.subtle"
                          pointerEvents="none"
                          zIndex={1}
                        >
                          <LuUser size={15} />
                        </Box>
                        <Input
                          size="lg"
                          pl={9}
                          name="username"
                          autoComplete="username"
                          placeholder="e.g. maya_kapoor"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </Box>
                      {showError ? (
                        <Field.ErrorText fontSize="xs">
                          {field.state.meta.errors[0]?.message}
                        </Field.ErrorText>
                      ) : (
                        <Field.HelperText fontSize="2xs" color="fg.subtle">
                          3–20 characters: letters, numbers, and underscores.
                        </Field.HelperText>
                      )}
                    </Field.Root>
                  );
                }}
              </form.Field>
            ) : null}

            <form.Field name="email">
              {(field) => {
                const showError =
                  field.state.meta.isTouched &&
                  field.state.meta.errors.length > 0;
                return (
                  <Field.Root invalid={showError}>
                    <Field.Label
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.default"
                    >
                      Email address
                    </Field.Label>
                    <Box position="relative" w="full">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.subtle"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <LuMail size={15} />
                      </Box>
                      <Input
                        size="lg"
                        pl={9}
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder="researcher@university.edu"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Box>
                    {showError ? (
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    ) : null}
                  </Field.Root>
                );
              }}
            </form.Field>

            <form.Field name="password">
              {(field) => {
                const showError =
                  field.state.meta.isTouched &&
                  field.state.meta.errors.length > 0;
                return (
                  <Field.Root invalid={showError}>
                    <Field.Label
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.default"
                    >
                      Password
                    </Field.Label>
                    <Box position="relative" w="full">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.subtle"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <LuLock size={15} />
                      </Box>
                      <PasswordInput
                        size="lg"
                        pl={9}
                        name="password"
                        autoComplete={
                          isSignUp ? "new-password" : "current-password"
                        }
                        placeholder={
                          isSignUp ? "Create a strong password" : "Enter your password"
                        }
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </Box>
                    {showError ? (
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    ) : isSignUp ? (
                      <Field.HelperText fontSize="2xs" color="fg.subtle">
                        At least 8 characters with uppercase, lowercase, number,
                        and symbol.
                      </Field.HelperText>
                    ) : null}
                  </Field.Root>
                );
              }}
            </form.Field>

            {!isSignUp ? (
              <Flex justify="space-between" align="center" pt={1}>
                <Checkbox.Root
                  size="sm"
                  gapX={2}
                  checked={rememberMe}
                  onCheckedChange={() => setRememberMe((prev) => !prev)}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label
                    fontSize="xs"
                    color={rememberMe ? "fg.default" : "fg.muted"}
                  >
                    Keep me signed in
                  </Checkbox.Label>
                </Checkbox.Root>
                <Text fontSize="xs" color="fg.subtle">
                  Session lasts 7 days
                </Text>
              </Flex>
            ) : null}

            <form.Subscribe
              selector={(state) => [state.isSubmitting]}
            >
              {([isSubmitting]) => (
                <Button
                  w="full"
                  type="submit"
                  variant="solid"
                  size="lg"
                  mt={1}
                  loading={isSubmitting}
                >
                  {isSignUp ? "Create account" : "Sign in"}
                  <LuArrowRight size={16} />
                </Button>
              )}
            </form.Subscribe>
          </Fieldset.Root>
        </form>

        {/* Bottom Toggle Link */}
        <Box
          pt={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          textAlign="center"
        >
          <HStack justify="center" gap={1.5} flexWrap="wrap">
            <Text fontSize="xs" color="fg.muted">
              {isSignUp
                ? "Already have an account?"
                : "New to ScholarStream?"}
            </Text>
            <Link href={isSignUp ? "/sign-in" : "/sign-up"}>
              <Text
                as="span"
                fontSize="xs"
                fontWeight="semibold"
                color="accent"
                _hover={{ textDecoration: "underline" }}
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </Text>
            </Link>
          </HStack>
        </Box>
      </Stack>
    </Box>
  );
};

export default AuthForm;
