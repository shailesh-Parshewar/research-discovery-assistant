"use client";

import { toaster } from "@/components/ui/toaster";
import {
  Box,
  Button,
  Card,
  Field,
  Fieldset,
  Flex,
  Heading,
  HStack,
  Input,
  RadioGroup,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCirclePlus } from "react-icons/lu";
import z from "zod";

const emailSchema = z.string().email();

export const CreateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(100, "Workspace name cannot exceed 100 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Workspace description cannot exceed 1000 characters"),
  researchDomain: z
    .string()
    .trim()
    .max(150, "Research domain cannot exceed 150 characters"),
  visibility: z.enum(["private", "shared"]),
  inviteEmails: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const emails = val
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean);
        return emails.every((email) => emailSchema.safeParse(email).success);
      },
      { message: "Please enter valid comma-separated email addresses" },
    ),
});

export type CreateWorkspaceFormData = z.infer<typeof CreateWorkspaceSchema>;

export function CreateWorkspaceForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      name: "",
      description: "",
      researchDomain: "",
      visibility: "private",
      inviteEmails: "",
    } as CreateWorkspaceFormData,
    validators: {
      onSubmit: CreateWorkspaceSchema,
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null);
      const parsedEmails = value.inviteEmails
        .split(",")
        .map((email) => email.trim())
        .filter(Boolean);

      try {
        const res = await fetch("/api/workspaces/create", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: value.name.trim(),
            description: value.description.trim(),
            researchDomain: value.researchDomain.trim(),
            visibility: value.visibility,
            inviteEmails: parsedEmails,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          const message =
            data?.error || data?.message || "Failed to create workspace.";
          setSubmitError(message);
          toaster.create({
            type: "error",
            title: "Could not create workspace",
            description: message,
          });
          return;
        }

        toaster.create({
          type: "success",
          title: "Workspace created",
          description: `${value.name.trim()} is ready.`,
        });
        router.push("/shared-workspaces");
        router.refresh();
      } catch {
        const message = "Network error while creating workspace.";
        setSubmitError(message);
        toaster.create({
          type: "error",
          title: "Network error",
          description: message,
        });
      }
    },
  });

  return (
    <Box maxW="3xl" mx="auto" px={{ base: 4, md: 8 }} py={8}>
      <Stack gap={6}>
        {/* Page Header */}
        <Stack gap={1.5}>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="fg.muted"
          >
            COLLABORATE WITH PURPOSE.
          </Text>
          <Heading size="2xl" fontWeight="bold" color="fg.default">
            Create New Workspace
          </Heading>
          <Text fontSize="sm" color="fg.muted">
            Build a collaborative space for your academic research.
          </Text>
        </Stack>

        {/* Form Card */}
        <Card.Root
          variant="outline"
          bg="bg.panel"
          borderColor="border"
          borderRadius="card"
          boxShadow="card"
        >
          <Card.Body p={{ base: 5, md: 7 }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                form.handleSubmit();
              }}
            >
              <Fieldset.Root gap={5}>
                {submitError && (
                  <Box
                    px={3}
                    py={2}
                    borderRadius="control"
                    border="1px solid"
                    borderColor="danger"
                    bg="colors.danger.50"
                  >
                    <Text fontSize="xs" color="colors.danger.600">
                      {submitError}
                    </Text>
                  </Box>
                )}

                {/* Workspace Name */}
                <form.Field
                  name="name"
                  validators={{
                    onChange: CreateWorkspaceSchema.shape.name,
                    onBlur: CreateWorkspaceSchema.shape.name,
                  }}
                >
                  {(field) => (
                    <Field.Root invalid={field.state.meta.errors.length > 0}>
                      <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                        Workspace Name
                      </Field.Label>
                      <Input
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="e.g. AI Ethics Research Group"
                        size="lg"
                      />
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  )}
                </form.Field>

                {/* Workspace Description */}
                <form.Field
                  name="description"
                  validators={{
                    onChange: CreateWorkspaceSchema.shape.description,
                  }}
                >
                  {(field) => (
                    <Field.Root invalid={field.state.meta.errors.length > 0}>
                      <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                        Workspace Description
                      </Field.Label>
                      <Textarea
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Describe the goals and focus of this workspace."
                        rows={4}
                        minH="110px"
                        bg="bg.panel"
                        borderColor="border"
                        borderRadius="control"
                        px={3.5}
                        py={2.5}
                        fontSize="sm"
                        _placeholder={{ color: "fg.subtle" }}
                      />
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  )}
                </form.Field>

                {/* Research Domain */}
                <form.Field
                  name="researchDomain"
                  validators={{
                    onChange: CreateWorkspaceSchema.shape.researchDomain,
                  }}
                >
                  {(field) => (
                    <Field.Root invalid={field.state.meta.errors.length > 0}>
                      <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                        Research Domain
                      </Field.Label>
                      <Input
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="e.g. Responsible Artificial Intelligence"
                        size="lg"
                      />
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  )}
                </form.Field>

                {/* Workspace Visibility */}
                <form.Field name="visibility">
                  {(field) => (
                    <Box
                      position="relative"
                      border="1px solid"
                      borderColor="border"
                      borderRadius="control"
                      px={4}
                      py={4}
                      mt={2}
                    >
                      <Text
                        position="absolute"
                        top="-10px"
                        left="12px"
                        bg="bg.panel"
                        px={2}
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        Workspace Visibility
                      </Text>
                      <RadioGroup.Root
                        name={field.name}
                        value={field.state.value}
                        onValueChange={(details) => {
                          if (
                            details.value === "private" ||
                            details.value === "shared"
                          ) {
                            field.handleChange(details.value);
                          }
                        }}
                        colorPalette="blue"
                        size="sm"
                      >
                        <HStack gap={6} pt={1}>
                          <RadioGroup.Item value="private" cursor="pointer">
                            <RadioGroup.ItemHiddenInput />
                            <RadioGroup.ItemIndicator />
                            <RadioGroup.ItemText fontSize="sm" color="fg.default">
                              Private
                            </RadioGroup.ItemText>
                          </RadioGroup.Item>
                          <RadioGroup.Item value="shared" cursor="pointer">
                            <RadioGroup.ItemHiddenInput />
                            <RadioGroup.ItemIndicator />
                            <RadioGroup.ItemText fontSize="sm" color="fg.default">
                              Shared
                            </RadioGroup.ItemText>
                          </RadioGroup.Item>
                        </HStack>
                      </RadioGroup.Root>
                    </Box>
                  )}
                </form.Field>

                {/* Invite Team Members by Email */}
                <form.Field
                  name="inviteEmails"
                  validators={{
                    onBlur: CreateWorkspaceSchema.shape.inviteEmails,
                  }}
                >
                  {(field) => (
                    <Field.Root invalid={field.state.meta.errors.length > 0}>
                      <Field.Label fontSize="sm" fontWeight="semibold" color="fg.default">
                        Invite Team Members by Email
                      </Field.Label>
                      <Input
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="name@university.edu, colleague@college.edu"
                        size="lg"
                      />
                      <Field.HelperText fontSize="xs" color="fg.muted">
                        Optional. Separate multiple addresses with commas. No
                        invitations are sent in this prototype.
                      </Field.HelperText>
                      <Field.ErrorText fontSize="xs">
                        {field.state.meta.errors[0]?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  )}
                </form.Field>

                {/* Action Buttons */}
                <Flex justify="flex-end" gap={3} pt={2}>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => router.back()}
                  >
                    Cancel
                  </Button>
                  <form.Subscribe
                    selector={(state) => [state.canSubmit, state.isSubmitting]}
                  >
                    {([canSubmit, isSubmitting]) => (
                      <Button
                        type="submit"
                        variant="solid"
                        size="md"
                        disabled={!canSubmit}
                        loading={isSubmitting}
                      >
                        <LuCirclePlus />
                        Create Workspace
                      </Button>
                    )}
                  </form.Subscribe>
                </Flex>
              </Fieldset.Root>
            </form>
          </Card.Body>
        </Card.Root>
      </Stack>
    </Box>
  );
}
