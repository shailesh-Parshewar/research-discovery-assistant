"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { PasswordInput } from "@/components/ui/password-input";
import { toaster } from "@/components/ui/toaster";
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
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useState } from "react";
import { LuArrowRight } from "react-icons/lu";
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

const ACADEMIC_ROLES = [
  "Undergraduate Student",
  "Graduate / Master's Student",
  "PhD Candidate",
  "Faculty / Professor",
  "Independent Researcher",
];

function evaluatePasswordRules(password: string) {
  return [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^a-zA-Z0-9]/.test(password) },
  ];
}

function getPasswordStrengthMeta(password: string, metCount: number) {
  if (!password) {
    return { label: "Not set", color: "accent", barColor: "border" };
  }
  if (metCount <= 2) {
    return { label: "Weak", color: "danger", barColor: "danger" };
  }
  if (metCount === 3) {
    return { label: "Fair", color: "warning", barColor: "warning" };
  }
  if (metCount === 4) {
    return { label: "Good", color: "info", barColor: "info" };
  }
  return { label: "Strong", color: "success", barColor: "success" };
}

async function submitAuth(
  mode: "sign-in" | "sign-up",
  data: SignUpFormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const endpoint =
    mode === "sign-in" ? "/api/auth/sign-in" : "/api/auth/sign-up";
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
          body?.error ||
          "An account with this email already exists. Log in instead.",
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

  const [rememberMe, setRememberMe] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [institution, setInstitution] = useState("");
  const [academicRole, setAcademicRole] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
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

      if (isSignUp) {
        if (confirmPassword !== value.password) {
          setConfirmTouched(true);
          setServerError("Passwords do not match.");
          return;
        }
        if (!acceptedTerms) {
          setTermsError(true);
          setServerError("Please accept the Terms and Conditions to continue.");
          return;
        }
      }

      const result = await submitAuth(mode, value);
      if (result.ok) {
        window.location.href = "/dashboard";
        return;
      }
      setServerError(result.error);
    },
  });

  const passwordToggleIcons = {
    on: (
      <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" px={1}>
        Show
      </Text>
    ),
    off: (
      <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" px={1}>
        Hide
      </Text>
    ),
  };

  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
      borderRadius="panel"
      boxShadow="card"
      px={{ base: 6, sm: 8 }}
      py={{ base: 7, sm: 8 }}
      w="full"
    >
      <Stack gap={5}>
        {/* Centered Heading */}
        <Stack gap={1.5} textAlign="center">
          <Heading
            fontSize="2xl"
            lineHeight="1.2"
            fontWeight="bold"
            color="fg.default"
            letterSpacing="tight"
          >
            {isSignUp ? "Create your ScholarStream account" : "Welcome back"}
          </Heading>
          <Text fontSize="xs" color="fg.muted">
            {isSignUp
              ? "A new chapter in your research starts here."
              : "Your next breakthrough is waiting for you."}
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
            if (isSignUp) {
              setConfirmTouched(true);
              if (!acceptedTerms) setTermsError(true);
            }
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
                      <Input
                        size="md"
                        name="username"
                        autoComplete="username"
                        placeholder="alex_chen"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      {showError ? (
                        <Field.ErrorText fontSize="xs">
                          {field.state.meta.errors[0]?.message}
                        </Field.ErrorText>
                      ) : null}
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
                      {isSignUp ? "College email" : "Email address"}
                    </Field.Label>
                    <Input
                      size="md"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="you@university.edu"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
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
                  !isSignUp &&
                  field.state.meta.isTouched &&
                  field.state.meta.errors.length > 0;
                const rules = evaluatePasswordRules(field.state.value);
                const metCount = rules.filter((r) => r.met).length;
                const strength = getPasswordStrengthMeta(
                  field.state.value,
                  metCount
                );

                return (
                  <Stack gap={2.5} w="full">
                    <Field.Root invalid={showError}>
                      <Field.Label
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        Password
                      </Field.Label>
                      <PasswordInput
                        size="md"
                        name="password"
                        autoComplete={
                          isSignUp ? "new-password" : "current-password"
                        }
                        visibilityIcon={passwordToggleIcons}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      {showError ? (
                        <Field.ErrorText fontSize="xs">
                          {field.state.meta.errors[0]?.message}
                        </Field.ErrorText>
                      ) : null}
                    </Field.Root>

                    {isSignUp && field.state.value.length > 0 ? (
                      <Box
                        p={3}
                        borderRadius="control"
                        bg="bg.canvas"
                        borderWidth="1px"
                        borderStyle="solid"
                        borderColor="border"
                      >
                        <Flex justify="space-between" align="center" mb={2}>
                          <Text fontSize="xs" color="fg.muted">
                            Password strength
                          </Text>
                          <Text
                            fontSize="xs"
                            fontWeight="semibold"
                            color={strength.color}
                          >
                            {strength.label}
                          </Text>
                        </Flex>

                        <SimpleGrid columns={5} gap={1.5} mb={2.5}>
                          {[1, 2, 3, 4, 5].map((segment) => (
                            <Box
                              key={segment}
                              h="3px"
                              borderRadius="full"
                              bg={
                                segment <= metCount
                                  ? strength.barColor
                                  : "border"
                              }
                              transition="background-color 150ms ease"
                            />
                          ))}
                        </SimpleGrid>

                        <SimpleGrid columns={2} gapX={3} gapY={1}>
                          {rules.map((rule) => (
                            <HStack key={rule.label} gap={1.5} align="center">
                              <Box
                                boxSize="5px"
                                borderRadius="1px"
                                bg={rule.met ? "success" : "border.emphasized"}
                                flexShrink={0}
                              />
                              <Text
                                fontSize="2xs"
                                color={rule.met ? "fg.default" : "fg.muted"}
                              >
                                {rule.label}
                              </Text>
                            </HStack>
                          ))}
                        </SimpleGrid>
                      </Box>
                    ) : null}
                  </Stack>
                );
              }}
            </form.Field>

            {isSignUp ? (
              <>
                <form.Subscribe selector={(state) => state.values.password}>
                  {(passwordValue) => {
                    const mismatch =
                      confirmTouched &&
                      confirmPassword !== passwordValue;
                    return (
                      <Field.Root invalid={mismatch}>
                        <Field.Label
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.default"
                        >
                          Confirm password
                        </Field.Label>
                        <PasswordInput
                          size="md"
                          name="confirmPassword"
                          autoComplete="new-password"
                          visibilityIcon={passwordToggleIcons}
                          value={confirmPassword}
                          onBlur={() => setConfirmTouched(true)}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                        {mismatch ? (
                          <Field.ErrorText fontSize="xs">
                            Passwords do not match.
                          </Field.ErrorText>
                        ) : null}
                      </Field.Root>
                    );
                  }}
                </form.Subscribe>

                <Field.Root>
                  <Field.Label
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.default"
                  >
                    University / Institution
                  </Field.Label>
                  <Input
                    size="md"
                    name="institution"
                    placeholder="University name"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.default"
                  >
                    Academic role
                  </Field.Label>
                  <NativeSelect.Root size="md" w="full">
                    <NativeSelect.Field
                      value={academicRole}
                      onChange={(e) => setAcademicRole(e.target.value)}
                    >
                      <option value="">Select your role</option>
                      {ACADEMIC_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>

                <Checkbox.Root
                  size="sm"
                  gapX={2}
                  checked={acceptedTerms}
                  invalid={termsError && !acceptedTerms}
                  onCheckedChange={() => {
                    setAcceptedTerms((prev) => {
                      const next = !prev;
                      if (next) setTermsError(false);
                      return next;
                    });
                  }}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label fontSize="xs" color="fg.muted">
                    I accept the Terms and Conditions for this prototype.
                  </Checkbox.Label>
                </Checkbox.Root>
              </>
            ) : (
              <Flex justify="space-between" align="center" pt={0.5}>
                <Checkbox.Root
                  size="sm"
                  gapX={2}
                  checked={rememberMe}
                  onCheckedChange={() => setRememberMe((prev) => !prev)}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label fontSize="xs" color="fg.muted">
                    Remember me
                  </Checkbox.Label>
                </Checkbox.Root>
                <Box
                  asChild
                  fontSize="xs"
                  fontWeight="semibold"
                  color="accent"
                  cursor="pointer"
                  bg="transparent"
                  border="none"
                  p={0}
                  _hover={{ textDecoration: "underline" }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      toaster.create({
                        type: "info",
                        title: "Password reset",
                        description:
                          "Password reset is not available yet in this prototype.",
                      })
                    }
                  >
                    Forgot password?
                  </button>
                </Box>
              </Flex>
            )}

            <form.Subscribe selector={(state) => [state.isSubmitting]}>
              {([isSubmitting]) => (
                <Button
                  w="full"
                  type="submit"
                  variant="solid"
                  size="lg"
                  justifyContent="space-between"
                  px={4}
                  mt={1}
                  loading={isSubmitting}
                >
                  <span>{isSignUp ? "Create account" : "Log in"}</span>
                  <LuArrowRight size={16} />
                </Button>
              )}
            </form.Subscribe>
          </Fieldset.Root>
        </form>

        {/* Bottom Toggle Link */}
        <HStack justify="center" gap={1.5} flexWrap="wrap" pt={1}>
          <Text fontSize="xs" color="fg.muted">
            {isSignUp ? "Already have an account?" : "New to ScholarStream?"}
          </Text>
          <Link href={isSignUp ? "/sign-in" : "/sign-up"}>
            <Text
              as="span"
              fontSize="xs"
              fontWeight="semibold"
              color="accent"
              _hover={{ textDecoration: "underline" }}
            >
              {isSignUp ? "Log in" : "Create an account"}
            </Text>
          </Link>
        </HStack>
      </Stack>
    </Box>
  );
};

export default AuthForm;
