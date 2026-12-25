"use client";

import { Can } from "@/components/ui/can";
import { toaster } from "@/components/ui/toaster";
import type {
  RecentWorkspace,
  UserWorkspaceMembership,
  WorkspaceInvitationItem,
} from "@/utils/workspace.actions";
import { respondToWorkspaceInvite } from "@/utils/workspace.client";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCirclePlus, LuSlidersHorizontal, LuUsers } from "react-icons/lu";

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

function getRoleBadgeProps(role: string) {
  const normalized = role.toLowerCase();
  if (normalized === "owner") {
    return {
      bg: "accent.subtle",
      color: "accent",
      borderWidth: "1px",
      borderColor: "accent.muted",
    };
  }
  if (normalized === "editor" || normalized === "researcher") {
    return {
      bg: "info.subtle",
      color: "info",
      borderWidth: "1px",
      borderColor: "border",
    };
  }
  return {
    bg: "bg.subtle",
    color: "fg.muted",
    borderWidth: "1px",
    borderColor: "border",
  };
}

const avatarPalette = [
  { bg: "warning.subtle", color: "warning" },
  { bg: "accent.subtle", color: "accent" },
  { bg: "info.subtle", color: "info" },
];

type WorkspaceCardProps = {
  id: number;
  name: string;
  description?: string | null;
  role: string;
  ownerName: string;
  memberCount?: number;
  memberNames?: string[];
  updatedAt: string;
  showManage?: boolean;
};

function WorkspaceHubCard({
  id,
  name,
  description,
  role,
  ownerName,
  memberCount,
  memberNames,
  updatedAt,
  showManage = false,
}: WorkspaceCardProps) {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
  const avatars = (memberNames && memberNames.length > 0
    ? memberNames
    : [ownerName]
  ).slice(0, 3);

  return (
    <Flex
      layerStyle="surface"
      p={6}
      direction="column"
      justify="space-between"
      gap={4}
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
      _hover={{ borderColor: "border.hover", boxShadow: "elevated" }}
      transition="border-color 150ms ease, box-shadow 150ms ease"
    >
      <Stack gap={3}>
        <Flex justify="space-between" align="center">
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
          <Badge
            px={2.5}
            py={0.5}
            borderRadius="control"
            fontSize="xs"
            fontWeight="semibold"
            {...getRoleBadgeProps(role)}
          >
            {roleLabel}
          </Badge>
        </Flex>

        <Box>
          <Heading size="md" color="fg.default" lineClamp={2}>
            {name}
          </Heading>
          <Text fontSize="sm" color="fg.muted" mt={1.5} lineClamp={2}>
            {description || "Collaborative academic research workspace."}
          </Text>
        </Box>
      </Stack>

      <Stack gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={3.5}>
        <Flex justify="space-between" align="start" gap={2}>
          <Box>
            <Text fontSize="xs" color="fg.subtle">
              Owner
            </Text>
            <HStack gap={1.5} mt={1}>
              <Flex
                boxSize={5}
                borderRadius="full"
                align="center"
                justify="center"
                bg="warning.subtle"
                color="warning"
                fontSize="2xs"
                fontWeight="semibold"
                flexShrink={0}
              >
                {getInitials(ownerName)}
              </Flex>
              <Text fontSize="sm" fontWeight="medium" color="fg.default">
                {ownerName}
              </Text>
            </HStack>
          </Box>

          {typeof memberCount === "number" ? (
            <Box textAlign="right">
              <Text fontSize="xs" color="fg.subtle">
                Team
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.default" mt={1}>
                {memberCount} {memberCount === 1 ? "member" : "members"}
              </Text>
            </Box>
          ) : null}
        </Flex>

        <Flex justify="space-between" align="center" gap={2}>
          <Flex align="center">
            {avatars.map((memberName, idx) => {
              const palette = avatarPalette[idx % avatarPalette.length];
              return (
                <Flex
                  key={`${id}-avatar-${idx}`}
                  boxSize={7}
                  borderRadius="full"
                  align="center"
                  justify="center"
                  bg={palette.bg}
                  color={palette.color}
                  fontSize="2xs"
                  fontWeight="semibold"
                  borderWidth="2px"
                  borderColor="bg.panel"
                  ml={idx === 0 ? 0 : -1.5}
                >
                  {getInitials(memberName)}
                </Flex>
              );
            })}
          </Flex>

          <Box textAlign="right">
            <Text fontSize="xs" color="fg.subtle">
              Last activity
            </Text>
            <Text fontSize="xs" fontWeight="medium" color="fg.default">
              {formatDate(updatedAt)}
            </Text>
          </Box>
        </Flex>

        <HStack gap={2.5} pt={1}>
          <Link href={`/shared-workspaces/${id}`}>
            <Button variant="solid" size="md">
              Open Workspace
            </Button>
          </Link>
          {showManage ? (
            <Can role={role} perform="members:manage">
              <Link href={`/shared-workspaces/${id}?manage=members`}>
                <Button variant="outline" size="md">
                  Manage Members
                </Button>
              </Link>
            </Can>
          ) : null}
        </HStack>
      </Stack>
    </Flex>
  );
}

export function SharedWorkspacesList({
  workspaces,
  recentWorkspaces,
  initialInvitations,
  currentUsername,
}: {
  workspaces: UserWorkspaceMembership[];
  recentWorkspaces: RecentWorkspace[];
  initialInvitations: WorkspaceInvitationItem[];
  currentUsername: string;
}) {
  const router = useRouter();
  const [invitations, setInvitations] =
    useState<WorkspaceInvitationItem[]>(initialInvitations);
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [roleFilter, setRoleFilter] = useState<"all" | "owner" | "shared">(
    "all"
  );

  const pendingCount = invitations.filter((i) => i.status === "pending").length;
  const filteredWorkspaces = workspaces.filter((ws) => {
    const r = ws.role.toLowerCase();
    if (roleFilter === "owner") return r === "owner";
    if (roleFilter === "shared") return r !== "owner";
    return true;
  });

  const handleInvitationResponse = async (
    invitation: WorkspaceInvitationItem,
    action: "accept" | "decline"
  ) => {
    if (!invitation.token) {
      toaster.create({
        type: "error",
        title: "Missing invitation token",
        description: "Please refresh the page and try again.",
      });
      return;
    }

    setRespondingId(invitation.id);
    try {
      const result = await respondToWorkspaceInvite(invitation.token, action);
      if (!result.ok) {
        toaster.create({
          type: "error",
          title: result.error ?? `Failed to ${action} invitation`,
        });
        return;
      }

      const nextStatus = action === "accept" ? "accepted" : "declined";
      setInvitations((prev) =>
        prev.map((item) =>
          item.id === invitation.id ? { ...item, status: nextStatus } : item
        )
      );

      toaster.create({
        type: "success",
        title:
          action === "accept" ? "Invitation accepted" : "Invitation declined",
        description:
          invitation.workspaceName ??
          (invitation.workspaceId
            ? `Workspace #${invitation.workspaceId}`
            : undefined),
      });

      if (action === "accept") {
        router.refresh();
      }
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <Stack gap={8}>
      <Flex
        justify="space-between"
        align={{ base: "start", sm: "start" }}
        direction={{ base: "column", sm: "row" }}
        gap={4}
      >
        <Stack gap={1.5}>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="fg.muted"
          >
            GREAT RESEARCH IS A SHARED JOURNEY.
          </Text>
          <Heading
            size="3xl"
            fontWeight="bold"
            color="fg.default"
            display="flex"
            alignItems="baseline"
          >
            Shared Workspaces
            <Box as="span" color="accent" ml={0.5}>
              .
            </Box>
          </Heading>
          <Text fontSize="sm" color="fg.muted" maxW="xl">
            Manage the academic research spaces you own, contribute to, and
            visit most recently.
          </Text>
        </Stack>

        <HStack gap={2} flexShrink={0}>
          <Link href="/create-workspace">
            <Button variant="solid" size="md">
              <LuCirclePlus />
              Create Workspace
            </Button>
          </Link>
          <IconButton
            aria-label="Filter workspaces"
            aria-pressed={showFilters}
            variant={showFilters ? "solid" : "outline"}
            size="md"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <LuSlidersHorizontal size={16} />
          </IconButton>
        </HStack>
      </Flex>

      {showFilters ? (
        <Flex
          layerStyle="surface"
          p={3.5}
          align="center"
          justify="space-between"
          flexWrap="wrap"
          gap={3}
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
        >
          <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
            Filter workspaces by role:
          </Text>
          <HStack gap={2}>
            {(
              [
                { id: "all", label: "All" },
                { id: "owner", label: "Owned by me" },
                { id: "shared", label: "Shared with me" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                size="xs"
                variant={roleFilter === opt.id ? "solid" : "outline"}
                onClick={() => setRoleFilter(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </HStack>
        </Flex>
      ) : null}

      {/* My Workspaces */}
      <Box id="my-workspaces-heading">
        <Flex align="center" gap={2.5} mb={1}>
          <Heading size="xl" color="fg.default">
            My Workspaces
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
            {filteredWorkspaces.length}
          </Badge>
        </Flex>
        <Text fontSize="sm" color="fg.muted" mb={5}>
          All workspaces you own or have joined.
        </Text>

        {filteredWorkspaces.length === 0 ? (
          <Flex
            layerStyle="surface"
            p={8}
            direction="column"
            align="center"
            textAlign="center"
            gap={3}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Flex
              boxSize={12}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
            >
              <LuUsers size={22} />
            </Flex>
            <Heading size="md" color="fg.default">
              No workspaces yet
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="md">
              Create your first collaborative workspace to organize papers,
              notes, and team members.
            </Text>
            <Link href="/create-workspace">
              <Button size="sm" variant="solid" mt={1}>
                <LuCirclePlus />
                Create Workspace
              </Button>
            </Link>
          </Flex>
        ) : (
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
            {filteredWorkspaces.map(({ role, workSpace }) => (
              <WorkspaceHubCard
                key={workSpace.id}
                id={workSpace.id}
                name={workSpace.name}
                description={workSpace.description}
                role={role}
                ownerName={
                  role.toLowerCase() === "owner" ? currentUsername : "Team Owner"
                }
                updatedAt={workSpace.updatedAt}
                showManage
              />
            ))}
          </SimpleGrid>
        )}
      </Box>

      {/* Recent Workspaces */}
      {recentWorkspaces.length > 0 ? (
        <Box>
          <Flex
            justify="space-between"
            align={{ base: "start", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap={3}
            mb={5}
          >
            <Box>
              <Heading size="xl" color="fg.default">
                Recent Workspaces
              </Heading>
              <Text fontSize="sm" color="fg.muted" mt={1}>
                Your most recently accessed and updated collaborative spaces.
              </Text>
            </Box>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                document
                  .getElementById("my-workspaces-heading")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              View All Workspaces
            </Button>
          </Flex>

          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
            {recentWorkspaces.slice(0, 4).map((ws) => (
              <WorkspaceHubCard
                key={`recent-${ws.id}`}
                id={ws.id}
                name={ws.name}
                description={ws.description}
                role={ws.role}
                ownerName={ws.owner.name || ws.owner.username}
                memberCount={ws.memberCount}
                memberNames={ws.members?.map((m) => m.name || m.username)}
                updatedAt={ws.updatedAt}
              />
            ))}
          </SimpleGrid>
        </Box>
      ) : null}

      {/* Workspace Invitations */}
      <Box>
        <Flex align="center" gap={2.5} mb={1}>
          <Heading size="xl" color="fg.default">
            Workspace Invitations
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
            {pendingCount}
          </Badge>
        </Flex>
        <Text fontSize="sm" color="fg.muted" mb={5}>
          Review pending invitations to academic research teams.
        </Text>

        {invitations.length === 0 ? (
          <Flex
            layerStyle="surface"
            p={5}
            align="center"
            gap={3}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <Flex
              boxSize={9}
              borderRadius="control"
              align="center"
              justify="center"
              bg="accent.subtle"
              color="accent"
              flexShrink={0}
            >
              <LuUsers size={17} />
            </Flex>
            <Text fontSize="sm" color="fg.muted">
              No pending workspace invitations right now.
            </Text>
          </Flex>
        ) : (
          <Stack gap={3}>
            {invitations.map((invitation) => {
              const roleLabel =
                invitation.role.charAt(0).toUpperCase() +
                invitation.role.slice(1).toLowerCase();
              const isPending = invitation.status === "pending";

              return (
                <Flex
                  key={invitation.id}
                  layerStyle="surface"
                  p={4}
                  align={{ base: "start", sm: "center" }}
                  justify="space-between"
                  direction={{ base: "column", sm: "row" }}
                  gap={4}
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor="border"
                >
                  <HStack gap={3.5}>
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
                      <Text
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.default"
                      >
                        {invitation.workspaceName ??
                          (invitation.workspaceId
                            ? `Workspace #${invitation.workspaceId}`
                            : "Shared Workspace")}
                      </Text>
                      <Text fontSize="xs" color="fg.muted" mt={0.5}>
                        Invited by{" "}
                        {invitation.invitedByName ?? "Workspace owner"}
                        {typeof invitation.memberCount === "number"
                          ? ` · ${invitation.memberCount} members`
                          : ""}
                        {` · ${roleLabel} role`}
                      </Text>
                    </Box>
                  </HStack>

                  {isPending ? (
                    <HStack gap={2} flexShrink={0}>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={respondingId === invitation.id}
                        onClick={() =>
                          void handleInvitationResponse(invitation, "decline")
                        }
                      >
                        Decline
                      </Button>
                      <Button
                        size="sm"
                        variant="solid"
                        loading={respondingId === invitation.id}
                        onClick={() =>
                          void handleInvitationResponse(invitation, "accept")
                        }
                      >
                        Accept
                      </Button>
                    </HStack>
                  ) : (
                    <Badge
                      px={2.5}
                      py={1}
                      borderRadius="control"
                      fontSize="xs"
                      bg={
                        invitation.status === "accepted"
                          ? "accent.subtle"
                          : "bg.subtle"
                      }
                      color={
                        invitation.status === "accepted" ? "accent" : "fg.muted"
                      }
                    >
                      {invitation.status === "accepted"
                        ? "Accepted"
                        : "Declined"}
                    </Badge>
                  )}
                </Flex>
              );
            })}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
