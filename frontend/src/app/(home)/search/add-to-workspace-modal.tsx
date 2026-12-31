"use client";

import { toaster } from "@/components/ui/toaster";
import { hasPermission, PermissionDeniedError, withPermission } from "@/utils/rbac";
import type { NormalizedPaper } from "@/utils/search.actions";
import type { UserWorkspaceMembership } from "@/utils/workspace.actions";
import {
  addPaperToWorkspace,
  stageCitationInWorkspace,
} from "@/utils/workspace.client";
import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  HStack,
  Input,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCheck, LuFolderPlus, LuLock, LuX } from "react-icons/lu";

export function AddToWorkspaceModal({
  paper,
  workspaces,
  onClose,
}: {
  paper: NormalizedPaper | null;
  workspaces: UserWorkspaceMembership[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [addedWorkspaceIds, setAddedWorkspaceIds] = useState<number[]>([]);

  if (!paper) return null;

  const writableWorkspaces = workspaces.filter((w) =>
    hasPermission(w.role, "citations:stage")
  );
  const readOnlyWorkspaces = workspaces.filter(
    (w) => !hasPermission(w.role, "citations:stage")
  );

  const paperLink = paper.url ?? paper.pdfUrl ?? "";

  const handleAdd = async (membership: UserWorkspaceMembership) => {
    const wsId = membership.workSpace.id;
    setSubmittingId(wsId);
    try {
      const guardedAdd = withPermission(
        membership.role,
        "citations:stage",
        async () => {
          const [paperRes, citationRes] = await Promise.all([
            addPaperToWorkspace(wsId, {
              title: paper.title,
              url: paper.url,
              pdfUrl: paper.pdfUrl,
              doi: paper.doi,
              authors: paper.authors,
              publicationYear: paper.publicationYear,
              venue: paper.venue,
              abstract: paper.abstract,
              ...(note.trim() ? { notes: note.trim() } : {}),
            }),
            stageCitationInWorkspace(wsId, {
              title: paper.title,
              paperUrl: paperLink || null,
              quotedText:
                note.trim() ||
                (paperLink
                  ? `Reference link: ${paperLink}`
                  : "Added from Search & Discovery"),
            }),
          ]);
          return { paperRes, citationRes };
        },
        {
          onDenied: (err) => {
            toaster.create({
              type: "error",
              title: "Permission denied",
              description: err.message,
            });
          },
        }
      );

      const { paperRes, citationRes } = await guardedAdd();
      if (!paperRes.ok && !citationRes.ok) {
        toaster.create({
          type: "error",
          title: "Could not add to workspace",
          description:
            citationRes.error || paperRes.error || "Please try again.",
        });
        return;
      }

      setAddedWorkspaceIds((prev) => [...prev, wsId]);
      router.refresh();
      toaster.create({
        type: "success",
        title: "Added as available citation",
        description: `"${paper.title}" was added to ${membership.workSpace.name}.`,
      });
    } catch (err) {
      if (!(err instanceof PermissionDeniedError)) {
        toaster.create({
          type: "error",
          title: "Error",
          description: "Unexpected error while adding paper to workspace.",
        });
      }
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      bg="blackAlpha.600"
      align="center"
      justify="center"
      p={4}
      onClick={onClose}
    >
      <Box
        layerStyle="surface"
        bg="bg.panel"
        w="full"
        maxW="lg"
        p={6}
        borderWidth="1px"
        borderColor="border"
        boxShadow="elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <Flex justify="space-between" align="start" gap={3} mb={4}>
          <HStack gap={3}>
            <Flex
              boxSize={10}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
              flexShrink={0}
            >
              <LuFolderPlus size={18} />
            </Flex>
            <Box>
              <Heading size="md" color="fg.default">
                Add to Workspace
              </Heading>
              <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                {paper.title}
              </Text>
            </Box>
          </HStack>

          <Button
            size="xs"
            variant="ghost"
            aria-label="Close modal"
            onClick={onClose}
          >
            <LuX size={16} />
          </Button>
        </Flex>

        <Stack gap={4}>
          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="semibold">
              Shared Notes (Optional)
            </Field.Label>
            <Textarea
              size="sm"
              rows={3}
              resize="vertical"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Key baseline for literature review — compare Section 3 methodology."
            />
            <Field.HelperText fontSize="2xs" color="fg.muted">
              Shown to workspace members alongside this paper.
            </Field.HelperText>
          </Field.Root>

          {writableWorkspaces.length === 0 ? (
            <Box
              p={4}
              borderRadius="control"
              bg="bg.canvas"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                No writable workspaces available
              </Text>
              <Text fontSize="xs" color="fg.muted" mt={1}>
                You need Owner, Researcher, or Editor permissions in a workspace
                to add papers and citations.
              </Text>
              <Link href="/create-workspace">
                <Button size="xs" variant="solid" mt={3}>
                  Create Workspace
                </Button>
              </Link>
            </Box>
          ) : (
            <Stack gap={2} maxH="260px" overflowY="auto">
              {writableWorkspaces.map((membership) => {
                const ws = membership.workSpace;
                const isAdded = addedWorkspaceIds.includes(ws.id);
                return (
                  <Flex
                    key={ws.id}
                    p={3}
                    borderRadius="control"
                    bg="bg.canvas"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    justify="space-between"
                    align="center"
                    gap={3}
                  >
                    <Box minW={0}>
                      <Text
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.default"
                        lineClamp={1}
                      >
                        {ws.name}
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Role: {membership.role}
                      </Text>
                    </Box>

                    <Button
                      size="xs"
                      variant={isAdded ? "outline" : "solid"}
                      disabled={isAdded}
                      loading={submittingId === ws.id}
                      onClick={() => void handleAdd(membership)}
                      flexShrink={0}
                    >
                      {isAdded ? (
                        <>
                          <LuCheck size={13} /> Added
                        </>
                      ) : (
                        "Add Citation"
                      )}
                    </Button>
                  </Flex>
                );
              })}
            </Stack>
          )}

          {readOnlyWorkspaces.length > 0 ? (
            <Box borderTopWidth="1px" borderColor="border.subtle" pt={3}>
              <Text fontSize="xs" color="fg.subtle" mb={2}>
                Read-only workspaces (Viewer role)
              </Text>
              <Stack gap={1.5}>
                {readOnlyWorkspaces.map((membership) => (
                  <Flex
                    key={membership.workSpace.id}
                    justify="space-between"
                    align="center"
                    px={2}
                    py={1}
                  >
                    <Text fontSize="xs" color="fg.muted">
                      {membership.workSpace.name}
                    </Text>
                    <Badge
                      bg="bg.subtle"
                      color="fg.subtle"
                      fontSize="2xs"
                      display="inline-flex"
                      alignItems="center"
                      gap={1}
                    >
                      <LuLock size={10} /> View only
                    </Badge>
                  </Flex>
                ))}
              </Stack>
            </Box>
          ) : null}
        </Stack>
      </Box>
    </Flex>
  );
}
