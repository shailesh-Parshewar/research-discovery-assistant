"use client";

import { ErrorBanner } from "@/components/ui/error-banner";
import { toaster } from "@/components/ui/toaster";
import type { User } from "@/utils/auth.actions";
import { updateProfileApi } from "@/utils/auth.client";
import { fetchBookmarks } from "@/utils/bookmark.actions";
import {
  Badge,
  Box,
  Button,
  Center,
  Field,
  Flex,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  LuArrowRight,
  LuBookmark,
  LuLock,
  LuLogOut,
  LuMail,
  LuShieldCheck,
  LuUser,
  LuUsers,
} from "react-icons/lu";
import z from "zod";

export const EditProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(50, "Display name must be at most 50 characters."),
});

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileView({
  user,
  workspacesCount,
}: {
  user: User;
  workspacesCount: number;
}) {
  const router = useRouter();
  const [displayUsername, setDisplayUsername] = useState(user.username);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const { data: collectionsCount } = useQuery({
    queryKey: ["collections-count"],
    queryFn: async () => (await fetchBookmarks()).length,
    staleTime: 60 * 1000,
  });

  const form = useForm({
    defaultValues: {
      username: user.username,
    },
    validators: {
      onSubmit: EditProfileSchema,
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null);
      const trimmed = value.username.trim();
      const res = await updateProfileApi(trimmed);
      if (!res.ok) {
        setSubmitError(res.error ?? "Failed to update profile.");
        return;
      }

      setDisplayUsername(res.data?.username ?? trimmed);
      router.refresh();
      toaster.create({
        type: "success",
        title: "Profile updated",
        description: "Your researcher display name has been saved.",
      });
    },
  });

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", {
        method: "POST",
        credentials: "include",
      });
      router.push("/sign-in");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
      <Stack gap={8}>
        {/* Page Header */}
        <Stack gap={1.5}>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="fg.muted"
          >
            ACCOUNT &amp; RESEARCHER IDENTITY.
          </Text>
          <Heading
            size="3xl"
            fontWeight="bold"
            color="fg.default"
            display="flex"
            alignItems="baseline"
          >
            Profile
            <Box as="span" color="accent" ml={0.5}>
              .
            </Box>
          </Heading>
          <Text fontSize="sm" color="fg.muted" maxW="xl">
            Manage your researcher display name, verified email details, and
            workspace activity overview.
          </Text>
        </Stack>

        {/* Identity Banner Card */}
        <Flex
          layerStyle="surface"
          p={6}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
          justify="space-between"
          align={{ base: "start", md: "center" }}
          direction={{ base: "column", md: "row" }}
          gap={5}
        >
          <HStack gap={4} align="center">
            <Center
              boxSize={16}
              borderRadius="full"
              bg="warning.subtle"
              color="warning"
              borderWidth="2px"
              borderColor="border"
              fontSize="xl"
              fontWeight="bold"
              flexShrink={0}
            >
              {getInitials(displayUsername)}
            </Center>
            <Box>
              <HStack gap={2.5} flexWrap="wrap">
                <Heading size="lg" color="fg.default">
                  {displayUsername}
                </Heading>
                <Badge
                  bg="accent.subtle"
                  color="accent"
                  borderRadius="control"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  Active researcher
                </Badge>
              </HStack>
              <HStack gap={1.5} color="fg.muted" mt={1}>
                <LuMail size={14} />
                <Text fontSize="sm">{user.email}</Text>
              </HStack>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap">
            <Link href="/shared-workspaces">
              <Button size="sm" variant="outline">
                <LuUsers size={15} />
                Shared Workspaces
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              loading={isSigningOut}
              onClick={() => void handleSignOut()}
            >
              <LuLogOut size={15} />
              Sign out
            </Button>
          </HStack>
        </Flex>

        {/* Main 2-Column Content */}
        <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6} alignItems="start">
          {/* Edit Profile Form */}
          <Box
            gridColumn={{ lg: "span 2" }}
            layerStyle="surface"
            p={6}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Stack gap={1} mb={6}>
              <Heading size="md" color="fg.default">
                Edit Profile
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Update how your name appears to collaborators across workspaces.
              </Text>
            </Stack>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void form.handleSubmit();
              }}
            >
              <Stack gap={5}>
                {submitError ? <ErrorBanner message={submitError} /> : null}

                <form.Field
                  name="username"
                  children={(field) => (
                    <Field.Root invalid={field.state.meta.errors.length > 0}>
                      <Field.Label fontSize="xs" fontWeight="semibold">
                        <HStack gap={1.5}>
                          <LuUser size={13} />
                          <Text>Display Name</Text>
                        </HStack>
                      </Field.Label>
                      <Input
                        size="md"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="e.g. Dr. Elena Vance"
                      />
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  )}
                />

                <Field.Root disabled>
                  <Field.Label fontSize="xs" fontWeight="semibold">
                    <HStack gap={1.5}>
                      <LuLock size={13} />
                      <Text>Email Address</Text>
                    </HStack>
                  </Field.Label>
                  <Input
                    size="md"
                    type="email"
                    value={user.email}
                    readOnly
                    disabled
                    bg="bg.subtle"
                    color="fg.muted"
                    cursor="not-allowed"
                  />
                  <Field.HelperText fontSize="2xs" color="fg.muted">
                    Email address is tied to your account and cannot be edited.
                  </Field.HelperText>
                </Field.Root>

                <Flex
                  justify="space-between"
                  align="center"
                  pt={3}
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  flexWrap="wrap"
                  gap={3}
                >
                  <HStack gap={1.5} color="fg.subtle" fontSize="xs">
                    <LuShieldCheck size={14} />
                    <Text>Authenticated via JWT session</Text>
                  </HStack>

                  <form.Subscribe
                    selector={(state) => [state.isSubmitting, state.isDirty]}
                    children={([isSubmitting, isDirty]) => (
                      <Button
                        type="submit"
                        size="md"
                        variant="solid"
                        loading={Boolean(isSubmitting)}
                        disabled={!isDirty}
                      >
                        Save Changes
                      </Button>
                    )}
                  />
                </Flex>
              </Stack>
            </form>
          </Box>

          {/* Account Summary Sidebar */}
          <Stack gap={5}>
            <Box
              layerStyle="surface"
              p={5}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <Heading size="sm" color="fg.default" mb={4}>
                Research Activity
              </Heading>
              <Stack gap={3}>
                <Flex
                  p={3.5}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  justify="space-between"
                  align="center"
                >
                  <HStack gap={2.5}>
                    <Center
                      boxSize={8}
                      borderRadius="control"
                      bg="accent.subtle"
                      color="accent"
                    >
                      <LuUsers size={15} />
                    </Center>
                    <Text fontSize="xs" fontWeight="medium" color="fg.default">
                      Workspaces
                    </Text>
                  </HStack>
                  <Text fontSize="md" fontWeight="bold" color="fg.default">
                    {workspacesCount}
                  </Text>
                </Flex>

                <Flex
                  p={3.5}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  justify="space-between"
                  align="center"
                >
                  <HStack gap={2.5}>
                    <Center
                      boxSize={8}
                      borderRadius="control"
                      bg="info.subtle"
                      color="info"
                    >
                      <LuBookmark size={15} />
                    </Center>
                    <Text fontSize="xs" fontWeight="medium" color="fg.default">
                      Saved Papers
                    </Text>
                  </HStack>
                  <Text fontSize="md" fontWeight="bold" color="fg.default">
                    {typeof collectionsCount === "number"
                      ? collectionsCount
                      : "—"}
                  </Text>
                </Flex>
              </Stack>
            </Box>

            <Box
              layerStyle="surface"
              p={5}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <Heading size="sm" color="fg.default" mb={3}>
                Quick Shortcuts
              </Heading>
              <Stack gap={2}>
                <Link href="/my-collections">
                  <Button
                    size="sm"
                    variant="outline"
                    w="full"
                    justifyContent="space-between"
                  >
                    My Collections
                    <LuArrowRight size={14} />
                  </Button>
                </Link>
                <Link href="/search">
                  <Button
                    size="sm"
                    variant="outline"
                    w="full"
                    justifyContent="space-between"
                  >
                    Search &amp; Discovery
                    <LuArrowRight size={14} />
                  </Button>
                </Link>
              </Stack>
            </Box>
          </Stack>
        </SimpleGrid>
      </Stack>
    </Box>
  );
}
