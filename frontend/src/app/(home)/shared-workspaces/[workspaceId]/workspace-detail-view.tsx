"use client";

import { Can } from "@/components/ui/can";
import { toaster } from "@/components/ui/toaster";
import { saveActivePaperForView } from "@/utils/paper-view";
import { PermissionDeniedError, withPermission } from "@/utils/rbac";
import type {
  WorkspaceDetail,
  WorkspacePaperItem,
} from "@/utils/workspace.actions";
import {
  inviteMembersToWorkspace,
  removeWorkspaceMember,
  stageCitationInWorkspace,
  updateWorkspaceMemberRole,
  type StagedCitationItem,
} from "@/utils/workspace.client";
import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuBookOpen,
  LuCirclePlus,
  LuFolder,
  LuTrash2,
  LuUsers,
  LuX,
} from "react-icons/lu";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type MergedWorkspaceResource = {
  key: string;
  paperId?: number;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  paperUrl?: string | null;
  pdfUrl?: string | null;
};

function mergeWorkspaceResources(
  citations: StagedCitationItem[],
  papers: WorkspacePaperItem[]
): MergedWorkspaceResource[] {
  const byKey = new Map<string, MergedWorkspaceResource>();
  const keyFor = (paperId?: number, title?: string) => {
    if (typeof paperId === "number" && paperId > 0) return `pid:${paperId}`;
    return `title:${(title ?? "").trim().toLowerCase()}`;
  };

  for (const paper of papers) {
    const key = keyFor(paper.paperId, paper.title);
    const metaParts = [
      paper.venue,
      paper.publicationYear ? String(paper.publicationYear) : null,
      paper.authors && paper.authors.length > 0
        ? paper.authors.slice(0, 3).join(", ")
        : null,
    ].filter(Boolean);
    byKey.set(key, {
      key: `paper-${paper.paperId}`,
      paperId: paper.paperId,
      title: paper.title,
      subtitle: paper.notes ?? null,
      meta: metaParts.length > 0 ? metaParts.join(" · ") : null,
      paperUrl: paper.url ?? null,
      pdfUrl: paper.pdfUrl ?? null,
    });
  }

  for (const cit of citations) {
    const byPidKey =
      typeof cit.paperId === "number" && cit.paperId > 0
        ? `pid:${cit.paperId}`
        : null;
    const byTitleKey = `title:${cit.title.trim().toLowerCase()}`;
    const existing =
      (byPidKey ? byKey.get(byPidKey) : undefined) ??
      Array.from(byKey.values()).find(
        (entry) => entry.title.trim().toLowerCase() === cit.title.trim().toLowerCase()
      );

    if (existing) {
      if (!existing.subtitle && cit.quotedText) {
        existing.subtitle = cit.quotedText;
      }
      if (!existing.paperUrl && cit.paperUrl) {
        existing.paperUrl = cit.paperUrl;
      }
    } else {
      byKey.set(byPidKey ?? byTitleKey, {
        key: `citation-${cit.id}`,
        title: cit.title,
        subtitle: cit.quotedText,
        paperUrl: cit.paperUrl ?? null,
        pdfUrl: null,
      });
    }
  }

  return Array.from(byKey.values());
}

export function WorkspaceDetailView({
  workspace,
}: {
  workspace: WorkspaceDetail;
}) {
  const router = useRouter();
  const [citations, setCitations] = useState<StagedCitationItem[]>(
    workspace.citations ?? []
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [citationTitle, setCitationTitle] = useState("");
  const [citationUrl, setCitationUrl] = useState("");
  const [citationNote, setCitationNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmailsInput, setInviteEmailsInput] = useState("");
  const [inviteRole, setInviteRole] = useState<"viewer" | "researcher">(
    "viewer"
  );
  const [isInviting, setIsInviting] = useState(false);
  const [members, setMembers] = useState(workspace.members ?? []);
  const [updatingMemberId, setUpdatingMemberId] = useState<number | null>(null);

  const papers = workspace.papers ?? [];
  const mergedResources = useMemo(
    () => mergeWorkspaceResources(citations, papers),
    [citations, papers]
  );

  const handleMemberRoleChange = async (
    memberId: number,
    nextRole: "viewer" | "researcher"
  ) => {
    setUpdatingMemberId(memberId);
    try {
      const res = await updateWorkspaceMemberRole(
        workspace.id,
        memberId,
        nextRole
      );
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not update role",
          description: res.error ?? "Please try again.",
        });
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m))
      );
      router.refresh();
      toaster.create({
        type: "success",
        title: "Member role updated",
        description: `Role changed to ${nextRole}.`,
      });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleRemoveMember = async (memberId: number, username: string) => {
    setUpdatingMemberId(memberId);
    try {
      const res = await removeWorkspaceMember(workspace.id, memberId);
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not remove member",
          description: res.error ?? "Please try again.",
        });
        return;
      }
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      router.refresh();
      toaster.create({
        type: "success",
        title: "Member removed",
        description: `${username} has been removed from this workspace.`,
      });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleInviteMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    const emails = inviteEmailsInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (emails.length === 0) return;

    setIsInviting(true);
    try {
      const guardedInvite = withPermission(
        workspace.role,
        "members:manage",
        () => inviteMembersToWorkspace(workspace.id, emails, inviteRole),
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

      const res = await guardedInvite();
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not send invitations",
          description: res.error ?? "Please check the email addresses.",
        });
        return;
      }

      const invitedCount = res.invited?.length ?? 0;
      const skippedCount = res.skipped?.length ?? 0;
      setInviteEmailsInput("");
      setShowInviteForm(false);
      router.refresh();
      toaster.create({
        type: invitedCount > 0 ? "success" : "info",
        title:
          invitedCount > 0
            ? `Invited ${invitedCount} member${invitedCount === 1 ? "" : "s"}`
            : "No new invitations sent",
        description:
          skippedCount > 0
            ? `${skippedCount} already invited or already a member.`
            : undefined,
      });
    } catch (err) {
      if (!(err instanceof PermissionDeniedError)) {
        toaster.create({
          type: "error",
          title: "Failed to send invitations",
          description: "Unexpected error while inviting members.",
        });
      }
    } finally {
      setIsInviting(false);
    }
  };

  const handleAddCitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citationTitle.trim() || !citationUrl.trim()) return;

    setIsSaving(true);
    try {
      const guardedStage = withPermission(
        workspace.role,
        "citations:stage",
        () =>
          stageCitationInWorkspace(workspace.id, {
            title: citationTitle.trim(),
            paperUrl: citationUrl.trim(),
            quotedText:
              citationNote.trim() || `Reference link: ${citationUrl.trim()}`,
          }),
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

      const res = await guardedStage();
      if (!res.ok) {
        toaster.create({
          type: "error",
          title: "Could not add citation",
          description: res.error ?? "Please try again.",
        });
        return;
      }

      const created: StagedCitationItem = res.data ?? {
        id: Date.now(),
        workspaceId: workspace.id,
        title: citationTitle.trim(),
        paperUrl: citationUrl.trim(),
        quotedText:
          citationNote.trim() || `Reference link: ${citationUrl.trim()}`,
        createdAt: new Date().toISOString(),
      };

      setCitations((prev) => [created, ...prev]);
      setCitationTitle("");
      setCitationUrl("");
      setCitationNote("");
      setShowAddForm(false);
      router.refresh();
      toaster.create({
        type: "success",
        title: "Citation added",
        description: `"${created.title}" is now available in this workspace.`,
      });
    } catch (err) {
      if (!(err instanceof PermissionDeniedError)) {
        toaster.create({
          type: "error",
          title: "Failed to add citation",
          description: "Unexpected error while saving citation.",
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Stack gap={6}>
      {/* Workspace Overview & Team Members */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
        <Box
          layerStyle="surface"
          p={6}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
        >
          <HStack gap={3} mb={4}>
            <Flex
              boxSize={10}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
            >
              <LuUsers size={19} />
            </Flex>
            <Heading size="md" color="fg.default">
              Workspace Overview
            </Heading>
          </HStack>

          <Stack gap={3}>
            <Flex justify="space-between">
              <Text fontSize="sm" color="fg.muted">
                Owner
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {workspace.ownerName || "Workspace Owner"}
              </Text>
            </Flex>
            <Flex justify="space-between">
              <Text fontSize="sm" color="fg.muted">
                Team members
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {members.length || 1}
              </Text>
            </Flex>
            <Flex justify="space-between">
              <Text fontSize="sm" color="fg.muted">
                Visibility
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {workspace.visibility === "shared" ? "Shared" : "Private"}
              </Text>
            </Flex>
            <Flex justify="space-between">
              <Text fontSize="sm" color="fg.muted">
                Available citations &amp; papers
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {citations.length + papers.length}
              </Text>
            </Flex>
            <Flex justify="space-between">
              <Text fontSize="sm" color="fg.muted">
                Last updated
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {formatDate(workspace.updatedAt)}
              </Text>
            </Flex>
          </Stack>
        </Box>

        <Box
          layerStyle="surface"
          p={6}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
          gap={4}
        >
          <Box>
            <Flex justify="space-between" align="center" mb={4}>
              <Heading size="md" color="fg.default">
                Team Members
              </Heading>
              <Badge
                bg="bg.subtle"
                color="fg.muted"
                borderWidth="1px"
                borderColor="border"
                borderRadius="control"
                px={2}
                py={0.5}
                fontSize="xs"
              >
                {members.length || 1}
              </Badge>
            </Flex>

            {members.length > 0 ? (
              <Stack gap={3}>
                {members.map((member) => (
                  <Flex
                    key={member.id}
                    justify="space-between"
                    align="center"
                    gap={3}
                  >
                    <HStack gap={3}>
                      <Flex
                        boxSize={8}
                        borderRadius="full"
                        align="center"
                        justify="center"
                        bg="warning.subtle"
                        color="warning"
                        fontSize="xs"
                        fontWeight="semibold"
                      >
                        {getInitials(member.username)}
                      </Flex>
                      <Box>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.default"
                        >
                          {member.username}
                        </Text>
                        {member.email ? (
                          <Text fontSize="xs" color="fg.muted">
                            {member.email}
                          </Text>
                        ) : null}
                      </Box>
                    </HStack>
                    <Badge
                      bg="bg.subtle"
                      color="fg.muted"
                      borderRadius="control"
                      px={2}
                      py={0.5}
                      fontSize="xs"
                    >
                      {member.role}
                    </Badge>
                  </Flex>
                ))}
              </Stack>
            ) : (
              <Text fontSize="sm" color="fg.muted">
                You are viewing this workspace with{" "}
                <Text as="span" fontWeight="semibold" color="fg.default">
                  {workspace.role}
                </Text>{" "}
                permissions.
              </Text>
            )}
          </Box>

          <Can role={workspace.role} perform="members:manage">
            <Button
              size="sm"
              variant="outline"
              w="full"
              onClick={() => setShowInviteForm(true)}
            >
              <LuUsers size={15} />
              Manage Members
            </Button>
          </Can>
        </Box>
      </SimpleGrid>

      {/* Available Citations & Shared Papers */}
      <Box
        layerStyle="surface"
        p={6}
        borderWidth="1px"
        borderStyle="solid"
        borderColor="border"
      >
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
          mb={5}
        >
          <Box>
            <Heading size="md" color="fg.default">
              Available Citations &amp; Shared Papers
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Papers and reference links added by team members for this
              workspace.
            </Text>
          </Box>

          <HStack gap={2}>
            <Can role={workspace.role} perform="citations:stage">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                <LuCirclePlus size={15} />
                {showAddForm ? "Cancel" : "Add Citation Link"}
              </Button>
            </Can>
            <Link href={`/search?workspaceId=${workspace.id}`}>
              <Button size="sm" variant="solid">
                Discover Research <LuArrowRight size={14} />
              </Button>
            </Link>
          </HStack>
        </Flex>

        {showAddForm ? (
          <Box
            p={4}
            mb={5}
            borderRadius="control"
            bg="bg.canvas"
            borderWidth="1px"
            borderColor="border"
          >
            <form onSubmit={(e) => void handleAddCitation(e)}>
              <Stack gap={3}>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Paper Title
                    </Field.Label>
                    <Input
                      size="sm"
                      required
                      value={citationTitle}
                      onChange={(e) => setCitationTitle(e.target.value)}
                      placeholder="e.g. Attention Is All You Need"
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label fontSize="xs" fontWeight="semibold">
                      Paper URL
                    </Field.Label>
                    <Input
                      type="url"
                      size="sm"
                      required
                      value={citationUrl}
                      onChange={(e) => setCitationUrl(e.target.value)}
                      placeholder="https://arxiv.org/abs/1706.03762"
                    />
                  </Field.Root>
                </SimpleGrid>
                <Field.Root>
                  <Field.Label fontSize="xs" fontWeight="semibold">
                    Note / Citation Context (Optional)
                  </Field.Label>
                  <Input
                    size="sm"
                    value={citationNote}
                    onChange={(e) => setCitationNote(e.target.value)}
                    placeholder="Why this paper is relevant to the workspace"
                  />
                </Field.Root>
                <Flex justify="flex-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="solid"
                    loading={isSaving}
                  >
                    Save Citation Link
                  </Button>
                </Flex>
              </Stack>
            </form>
          </Box>
        ) : null}

        {mergedResources.length === 0 ? (
          <Flex
            p={8}
            direction="column"
            align="center"
            textAlign="center"
            gap={3}
            borderRadius="control"
            bg="bg.canvas"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Flex
              boxSize={11}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
            >
              <LuFolder size={20} />
            </Flex>
            <Heading size="sm" color="fg.default">
              No citations or papers added yet
            </Heading>
            <Text fontSize="xs" color="fg.muted" maxW="md">
              Search for papers in Search &amp; Discovery and add them to this
              workspace, or paste a paper link directly above.
            </Text>
          </Flex>
        ) : (
          <Stack gap={3}>
            {mergedResources.map((item) => {
              const showPdf = Boolean(item.pdfUrl);
              const showPaperUrl =
                Boolean(item.paperUrl) && item.paperUrl !== item.pdfUrl;

              return (
                <Flex
                  key={item.key}
                  p={4}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  cursor={item.paperId ? "pointer" : undefined}
                  _hover={
                    item.paperId
                      ? { borderColor: "border.hover", boxShadow: "elevated" }
                      : undefined
                  }
                  transition="border-color 150ms ease, box-shadow 150ms ease"
                  onClick={() => {
                    if (item.paperId) {
                      saveActivePaperForView(
                        {
                          source: "openalex",
                          externalId: `db:${item.paperId}`,
                          doi: null,
                          title: item.title,
                          abstract: null,
                          authors: [],
                          publicationYear: null,
                          venue: null,
                          url: item.paperUrl ?? null,
                          pdfUrl: item.pdfUrl ?? null,
                          citationCount: null,
                          openAccess: Boolean(item.pdfUrl),
                        },
                        { sourcePage: "workspace" }
                      );
                      router.push(`/paper?id=${item.paperId}`);
                    }
                  }}
                  justify="space-between"
                  align={{ base: "start", sm: "center" }}
                  direction={{ base: "column", sm: "row" }}
                  gap={3}
                >
                  <HStack gap={3} align="start">
                    <Flex
                      boxSize={8}
                      borderRadius="control"
                      align="center"
                      justify="center"
                      bg="accent.subtle"
                      color="accent"
                      flexShrink={0}
                    >
                      <LuBookOpen size={15} />
                    </Flex>
                    <Box>
                      <Text
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        {item.paperId ? (
                          <Link
                            href={`/paper?id=${item.paperId}`}
                            onClick={() =>
                              saveActivePaperForView(
                                {
                                  source: "openalex",
                                  externalId: `db:${item.paperId}`,
                                  doi: null,
                                  title: item.title,
                                  abstract: null,
                                  authors: [],
                                  publicationYear: null,
                                  venue: null,
                                  url: item.paperUrl ?? null,
                                  pdfUrl: item.pdfUrl ?? null,
                                  citationCount: null,
                                  openAccess: Boolean(item.pdfUrl),
                                },
                                { sourcePage: "workspace" }
                              )
                            }
                          >
                            <Box
                              as="span"
                              _hover={{
                                color: "accent",
                                textDecoration: "underline",
                              }}
                            >
                              {item.title}
                            </Box>
                          </Link>
                        ) : (
                          item.title
                        )}
                      </Text>
                      {item.meta ? (
                        <Text fontSize="2xs" color="fg.subtle" mt={0.5}>
                          {item.meta}
                        </Text>
                      ) : null}
                      {item.subtitle ? (
                        <Text fontSize="xs" color="fg.muted" mt={0.5}>
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </Box>
                  </HStack>

                  <HStack
                    gap={2}
                    flexShrink={0}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {showPdf ? (
                      <a href={item.pdfUrl!} target="_blank" rel="noreferrer">
                        <Button size="xs" variant="outline">
                          Read PDF <LuArrowUpRight size={13} />
                        </Button>
                      </a>
                    ) : null}
                    {showPaperUrl ? (
                      <a href={item.paperUrl!} target="_blank" rel="noreferrer">
                        <Button size="xs" variant="solid">
                          Open Paper <LuArrowUpRight size={13} />
                        </Button>
                      </a>
                    ) : null}
                  </HStack>
                </Flex>
              );
            })}
          </Stack>
        )}
      </Box>

      {showInviteForm ? (
        <Flex
          position="fixed"
          inset={0}
          zIndex={60}
          bg="blackAlpha.600"
          align="center"
          justify="center"
          p={4}
          onClick={() => setShowInviteForm(false)}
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
            <Flex justify="space-between" align="start" gap={3} mb={5}>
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
                  <LuUsers size={18} />
                </Flex>
                <Box>
                  <Heading size="md" color="fg.default">
                    Manage Team Members
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                    {workspace.name} · {members.length} member
                    {members.length === 1 ? "" : "s"}
                  </Text>
                </Box>
              </HStack>

              <Button
                size="xs"
                variant="ghost"
                aria-label="Close modal"
                onClick={() => setShowInviteForm(false)}
              >
                <LuX size={16} />
              </Button>
            </Flex>

            <Stack gap={5}>
              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  mb={2}
                >
                  Current Members
                </Text>
                <ScrollArea.Root
                  maxH="200px"
                  borderRadius="control"
                  borderWidth="1px"
                  borderColor="border"
                  bg="bg.canvas"
                >
                  <ScrollArea.Viewport p={3}>
                    <ScrollArea.Content>
                      <Stack gap={2.5}>
                        {members.map((member) => (
                          <Flex
                            key={`modal-member-${member.id}`}
                            justify="space-between"
                            align="center"
                            gap={3}
                          >
                            <HStack gap={2.5}>
                              <Flex
                                boxSize={7}
                                borderRadius="full"
                                align="center"
                                justify="center"
                                bg="warning.subtle"
                                color="warning"
                                fontSize="2xs"
                                fontWeight="semibold"
                              >
                                {getInitials(member.username)}
                              </Flex>
                              <Box>
                                <Text
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  color="fg.default"
                                >
                                  {member.username}
                                </Text>
                                {member.email ? (
                                  <Text fontSize="2xs" color="fg.muted">
                                    {member.email}
                                  </Text>
                                ) : null}
                              </Box>
                            </HStack>
                            {member.role.toLowerCase() === "owner" ? (
                              <Badge
                                bg="accent.subtle"
                                color="accent"
                                borderRadius="control"
                                px={2}
                                py={0.5}
                                fontSize="2xs"
                              >
                                owner
                              </Badge>
                            ) : (
                              <HStack gap={1.5}>
                                <NativeSelect.Root
                                  size="xs"
                                  w="110px"
                                  disabled={updatingMemberId === member.id}
                                >
                                  <NativeSelect.Field
                                    aria-label={`Role for ${member.username}`}
                                    value={member.role.toLowerCase()}
                                    onChange={(e) =>
                                      void handleMemberRoleChange(
                                        member.id,
                                        e.target.value as
                                          | "viewer"
                                          | "researcher"
                                      )
                                    }
                                  >
                                    <option value="viewer">Viewer</option>
                                    <option value="researcher">Researcher</option>
                                  </NativeSelect.Field>
                                  <NativeSelect.Indicator />
                                </NativeSelect.Root>
                                <IconButton
                                  size="xs"
                                  variant="ghost"
                                  color="fg.error"
                                  aria-label={`Remove ${member.username}`}
                                  loading={updatingMemberId === member.id}
                                  onClick={() =>
                                    void handleRemoveMember(
                                      member.id,
                                      member.username
                                    )
                                  }
                                >
                                  <LuTrash2 size={13} />
                                </IconButton>
                              </HStack>
                            )}
                          </Flex>
                        ))}
                      </Stack>
                    </ScrollArea.Content>
                  </ScrollArea.Viewport>
                  <ScrollArea.Scrollbar orientation="vertical">
                    <ScrollArea.Thumb />
                  </ScrollArea.Scrollbar>
                </ScrollArea.Root>
              </Box>

              <form onSubmit={(e) => void handleInviteMembers(e)}>
                <Stack gap={3}>
                  <Flex justify="space-between" align="center">
                    <Text
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.default"
                    >
                      Invite New Members
                    </Text>
                    <NativeSelect.Root size="xs" w="130px">
                      <NativeSelect.Field
                        aria-label="Invited member role"
                        value={inviteRole}
                        onChange={(e) =>
                          setInviteRole(
                            e.target.value as "viewer" | "researcher"
                          )
                        }
                      >
                        <option value="viewer">Viewer role</option>
                        <option value="researcher">Researcher role</option>
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Flex>
                  <Field.Root>
                    <Input
                      size="sm"
                      required
                      value={inviteEmailsInput}
                      onChange={(e) => setInviteEmailsInput(e.target.value)}
                      placeholder="alice@uni.edu, bob@lab.org"
                    />
                    <Field.HelperText fontSize="2xs" color="fg.muted">
                      Enter one or more comma-separated email addresses.
                    </Field.HelperText>
                  </Field.Root>
                  <Flex justify="flex-end" gap={2} pt={1}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowInviteForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      variant="solid"
                      loading={isInviting}
                    >
                      Send Invitations
                    </Button>
                  </Flex>
                </Stack>
              </form>
            </Stack>
          </Box>
        </Flex>
      ) : null}
    </Stack>
  );
}
