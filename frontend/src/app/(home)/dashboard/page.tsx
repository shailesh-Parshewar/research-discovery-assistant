import { getCurrentUser } from "@/utils/auth.actions";
import { getDashboardData } from "@/utils/dashboard.actions";
import {
  getRecentWorkspaces,
  getUserWorkspaces,
  type RecentWorkspace,
} from "@/utils/workspace.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  LuArrowRight,
  LuBell,
  LuBookOpen,
  LuClock,
  LuFolder,
  LuGitCompareArrows,
  LuHistory,
  LuSearch,
  LuSparkles,
  LuUsers,
} from "react-icons/lu";

export const instant = false;

function formatCount(count: number): string {
  return String(count).padStart(2, "0");
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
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

const quickActions = [
  {
    title: "Search & Discovery",
    desc: "Find your next paper",
    href: "/search",
    icon: LuSearch,
  },
  {
    title: "My Collections",
    desc: "Organize saved papers",
    href: "/my-collections",
    icon: LuFolder,
  },
  {
    title: "Paper Comparison",
    desc: "Compare papers side by side",
    href: "/paper-comparison",
    icon: LuGitCompareArrows,
  },
  {
    title: "Search History",
    desc: "Revisit past queries",
    href: "/search-history",
    icon: LuHistory,
  },
];

const page = async () => {
  const [user, workspaces, recentWorkspaces, dashboardData] = await Promise.all([
    getCurrentUser(),
    getUserWorkspaces(),
    getRecentWorkspaces(),
    getDashboardData(),
  ]);
  if (!user) redirect("/sign-in");

  const { bookmarks, searchHistory, notifications } = dashboardData;
  const unreadNotifications = notifications.filter(
    (n) => n.status === "unread"
  ).length;

  const statCards = [
    {
      label: "Saved Papers",
      value: formatCount(bookmarks.length),
      hint: "In your personal library",
      icon: LuBookOpen,
      href: "/my-collections",
      highlighted: true,
    },
    {
      label: "Workspaces",
      value: formatCount(workspaces.length),
      hint: "Collaborative research spaces",
      icon: LuUsers,
      href: "/shared-workspaces",
      highlighted: false,
    },
    {
      label: "Recent Searches",
      value: formatCount(searchHistory.length),
      hint: "Queries in your history",
      icon: LuHistory,
      href: "/search-history",
      highlighted: false,
    },
    {
      label: "Unread Alerts",
      value: formatCount(unreadNotifications),
      hint: `${notifications.length} total notifications`,
      icon: LuBell,
      href: "/shared-workspaces",
      highlighted: false,
    },
  ];

  const recentQueries = searchHistory.slice(0, 4);
  const recentBookmarks = bookmarks.slice(0, 4);
  const recentAlerts = notifications.slice(0, 4);

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={10}>
      <Stack gap={7}>
        {/* Header / Greeting */}
        <Flex
          justify="space-between"
          align={{ base: "start", md: "end" }}
          direction={{ base: "column", md: "row" }}
          gap={2}
        >
          <Stack gap={1}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              letterSpacing="wider"
              textTransform="uppercase"
              color="fg.muted"
            >
              SMALL STEPS. MEANINGFUL DISCOVERIES.
            </Text>
            <Heading size="2xl" color="fg.default" fontWeight="bold">
              Welcome back, {user.username || "Researcher"}
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted">
              Your research journey, all in one place.
            </Text>
          </Stack>

          <HStack gap={2} color="fg.subtle" fontSize="xs">
            <Box boxSize={2} borderRadius="full" bg="accent" />
            <Text>Personal overview</Text>
          </HStack>
        </Flex>

        {/* Stat Cards */}
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href}>
                <Box
                  layerStyle="surface"
                  bg="bg.panel"
                  h="full"
                  p={5}
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor={stat.highlighted ? "accent.muted" : "border"}
                  _hover={{
                    borderColor: "border.hover",
                    boxShadow: "elevated",
                  }}
                  transition="border-color 150ms ease, box-shadow 150ms ease"
                >
                  <Flex justify="space-between" align="center" mb={4}>
                    <Flex
                      boxSize={9}
                      borderRadius="control"
                      align="center"
                      justify="center"
                      bg={stat.highlighted ? "accent.subtle" : "bg.subtle"}
                      color={stat.highlighted ? "accent" : "fg.muted"}
                    >
                      <Icon size={18} />
                    </Flex>
                    <Box color="fg.subtle">
                      <LuArrowRight size={14} />
                    </Box>
                  </Flex>
                  <Text fontSize="3xl" fontWeight="bold" color="fg.default">
                    {stat.value}
                  </Text>
                  <Text
                    fontSize="sm"
                    fontWeight="semibold"
                    color="fg.default"
                    mt={1}
                  >
                    {stat.label}
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    {stat.hint}
                  </Text>
                </Box>
              </Link>
            );
          })}
        </SimpleGrid>

        {/* Main Content Grid */}
        <Grid templateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={6}>
          {/* Left Column */}
          <GridItem>
            <Stack gap={6}>
              {/* Continue Your Research (Live Search History) */}
              <Box
                layerStyle="surface"
                bg="bg.panel"
                p={5}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Flex justify="space-between" align="center" mb={4} gap={2}>
                  <Box>
                    <Heading size="md" color="fg.default">
                      Continue Your Research
                    </Heading>
                    <Text fontSize="xs" color="fg.muted">
                      Pick up from your most recent queries.
                    </Text>
                  </Box>
                  <Link href="/search-history">
                    <Button size="xs" variant="ghost">
                      View all <LuArrowRight size={13} />
                    </Button>
                  </Link>
                </Flex>

                {recentQueries.length === 0 ? (
                  <Box
                    p={5}
                    borderRadius="control"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.canvas"
                    textAlign="center"
                  >
                    <Text fontSize="xs" color="fg.muted">
                      No searches yet. Try asking a research question in the
                      search bar above.
                    </Text>
                  </Box>
                ) : (
                  <Stack gap={2.5}>
                    {recentQueries.map((item) => {
                      const mode = item.filtersJson?.searchMode ?? "semantic";
                      return (
                        <Link key={item.id} href="/search-history">
                          <Flex
                            justify="space-between"
                            align={{ base: "start", sm: "center" }}
                            direction={{ base: "column", sm: "row" }}
                            gap={2}
                            p={3.5}
                            borderRadius="control"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            bg="bg.canvas"
                            _hover={{ borderColor: "border.hover" }}
                            transition="border-color 150ms ease"
                          >
                            <Box minW={0}>
                              <Text
                                fontSize="sm"
                                fontWeight="semibold"
                                color="fg.default"
                                lineClamp={1}
                              >
                                {item.queryText}
                              </Text>
                              <HStack
                                gap={2}
                                fontSize="xs"
                                color="fg.subtle"
                                mt={0.5}
                              >
                                <HStack gap={1}>
                                  <LuClock size={11} />
                                  <Text>{formatDate(item.createdAt)}</Text>
                                </HStack>
                                <Text>· {item.resultCount} results</Text>
                              </HStack>
                            </Box>
                            <Badge
                              bg={
                                mode === "semantic"
                                  ? "accent.subtle"
                                  : "bg.subtle"
                              }
                              color={mode === "semantic" ? "accent" : "fg.muted"}
                              borderRadius="control"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              flexShrink={0}
                            >
                              {mode === "semantic" ? (
                                <LuSparkles size={10} />
                              ) : null}
                              {mode === "semantic" ? "Semantic" : "Keyword"}
                            </Badge>
                          </Flex>
                        </Link>
                      );
                    })}
                  </Stack>
                )}
              </Box>

              {/* My Saved Papers (Live Bookmarks) */}
              <Box
                layerStyle="surface"
                bg="bg.panel"
                p={5}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Flex justify="space-between" align="center" mb={4} gap={2}>
                  <Box>
                    <Heading size="md" color="fg.default">
                      My Collections
                    </Heading>
                    <Text fontSize="xs" color="fg.muted">
                      Your most recently saved papers.
                    </Text>
                  </Box>
                  <Link href="/my-collections">
                    <Button size="xs" variant="ghost">
                      View all <LuArrowRight size={13} />
                    </Button>
                  </Link>
                </Flex>

                {recentBookmarks.length === 0 ? (
                  <Box
                    p={5}
                    borderRadius="control"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.canvas"
                    textAlign="center"
                  >
                    <Text fontSize="xs" color="fg.muted">
                      No saved papers yet. Bookmark papers from Search &amp;
                      Discovery to see them here.
                    </Text>
                  </Box>
                ) : (
                  <Stack gap={2.5}>
                    {recentBookmarks.map((paper) => (
                      <Link
                        key={paper.externalId}
                        href={paper.id ? `/paper?id=${paper.id}` : "/paper"}
                      >
                        <Flex
                          justify="space-between"
                          align="center"
                          gap={3}
                          p={3.5}
                          borderRadius="control"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.canvas"
                          _hover={{ borderColor: "border.hover" }}
                          transition="border-color 150ms ease"
                        >
                          <HStack gap={3} minW={0}>
                            <Flex
                              boxSize={8}
                              borderRadius="control"
                              align="center"
                              justify="center"
                              bg="accent.subtle"
                              color="accent"
                              flexShrink={0}
                            >
                              <LuBookOpen size={14} />
                            </Flex>
                            <Box minW={0}>
                              <Text
                                fontSize="sm"
                                fontWeight="semibold"
                                color="fg.default"
                                lineClamp={1}
                              >
                                {paper.title}
                              </Text>
                              <Text fontSize="xs" color="fg.subtle">
                                {[paper.venue, paper.publicationYear]
                                  .filter(Boolean)
                                  .join(" · ") || "Saved paper"}
                              </Text>
                            </Box>
                          </HStack>
                          <Box color="fg.subtle" flexShrink={0}>
                            <LuArrowRight size={14} />
                          </Box>
                        </Flex>
                      </Link>
                    ))}
                  </Stack>
                )}
              </Box>
            </Stack>
          </GridItem>

          {/* Right Column */}
          <GridItem>
            <Stack gap={6}>
              {/* Quick Actions */}
              <Box
                layerStyle="surface"
                bg="bg.panel"
                p={5}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Heading size="md" color="fg.default" mb={3.5}>
                  Quick Actions
                </Heading>
                <Stack gap={2.5}>
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <Link key={action.href} href={action.href}>
                        <Flex
                          align="center"
                          justify="space-between"
                          p={3}
                          borderRadius="control"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.canvas"
                          _hover={{
                            borderColor: "border.hover",
                            bg: "bg.panel",
                          }}
                          transition="all 150ms ease"
                        >
                          <HStack gap={3}>
                            <Flex
                              boxSize={8}
                              borderRadius="control"
                              align="center"
                              justify="center"
                              bg="bg.subtle"
                              color="fg.default"
                            >
                              <Icon size={15} />
                            </Flex>
                            <Box>
                              <Text
                                fontSize="xs"
                                fontWeight="semibold"
                                color="fg.default"
                              >
                                {action.title}
                              </Text>
                              <Text fontSize="2xs" color="fg.muted">
                                {action.desc}
                              </Text>
                            </Box>
                          </HStack>
                          <Box color="fg.subtle">
                            <LuArrowRight size={13} />
                          </Box>
                        </Flex>
                      </Link>
                    );
                  })}
                </Stack>
              </Box>

              {/* Recent Activity (Live Notifications) */}
              <Box
                layerStyle="surface"
                bg="bg.panel"
                p={5}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Flex justify="space-between" align="center" mb={4}>
                  <Heading size="md" color="fg.default">
                    Recent Activity
                  </Heading>
                  {unreadNotifications > 0 ? (
                    <Badge
                      bg="accent.subtle"
                      color="accent"
                      borderRadius="control"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                    >
                      {unreadNotifications} unread
                    </Badge>
                  ) : null}
                </Flex>

                {recentAlerts.length === 0 ? (
                  <Box
                    p={4}
                    borderRadius="control"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.canvas"
                    textAlign="center"
                  >
                    <Text fontSize="xs" color="fg.muted">
                      You&apos;re all caught up. Workspace invites and added
                      papers appear here.
                    </Text>
                  </Box>
                ) : (
                  <Stack gap={2.5}>
                    {recentAlerts.map((alert) => (
                      <Link
                        key={alert.id}
                        href={alert.link || "/shared-workspaces"}
                      >
                        <Box
                          p={3}
                          borderRadius="control"
                          borderWidth="1px"
                          borderColor={
                            alert.status === "unread"
                              ? "accent.muted"
                              : "border.subtle"
                          }
                          bg={
                            alert.status === "unread"
                              ? "accent.subtle"
                              : "bg.canvas"
                          }
                        >
                          <Text
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.default"
                          >
                            {alert.title}
                          </Text>
                          <Text
                            fontSize="2xs"
                            color="fg.muted"
                            mt={0.5}
                            lineClamp={2}
                          >
                            {alert.message}
                          </Text>
                        </Box>
                      </Link>
                    ))}
                  </Stack>
                )}
              </Box>
            </Stack>
          </GridItem>
        </Grid>

        {/* Recent Workspaces */}
        <Box>
          <Flex
            justify="space-between"
            align={{ base: "start", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap={3}
            mb={4}
          >
            <Box>
              <Heading size="lg" color="fg.default">
                Recent Workspaces
              </Heading>
              <Text fontSize="sm" color="fg.muted">
                Return to your latest collaborative research.
              </Text>
            </Box>
            <Link href="/shared-workspaces">
              <Button size="sm" variant="outline">
                View All Workspaces <LuArrowRight />
              </Button>
            </Link>
          </Flex>

          {recentWorkspaces.length > 0 ? (
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
              {recentWorkspaces.map((ws: RecentWorkspace) => {
                const ownerDisplay = ws.owner.name || ws.owner.username;
                const roleLabel =
                  ws.role.charAt(0).toUpperCase() +
                  ws.role.slice(1).toLowerCase();
                const previewMembers = (
                  ws.members && ws.members.length > 0
                    ? ws.members
                    : [ws.owner]
                ).slice(0, 3);

                return (
                  <Flex
                    key={ws.id}
                    layerStyle="surface"
                    bg="bg.panel"
                    p={5}
                    direction="column"
                    justify="space-between"
                    gap={4}
                    borderWidth="1px"
                    borderStyle="solid"
                    borderColor="border"
                    _hover={{
                      borderColor: "border.hover",
                      boxShadow: "elevated",
                    }}
                    transition="border-color 150ms ease, box-shadow 150ms ease"
                  >
                    <Stack gap={3}>
                      <Flex justify="space-between" align="center">
                        <Flex
                          boxSize={9}
                          borderRadius="control"
                          align="center"
                          justify="center"
                          bg="accent.subtle"
                          color="accent"
                        >
                          <LuUsers size={18} />
                        </Flex>
                        <Badge
                          px={2.5}
                          py={0.5}
                          borderRadius="control"
                          fontSize="xs"
                          fontWeight="medium"
                          {...getRoleBadgeProps(ws.role)}
                        >
                          {roleLabel}
                        </Badge>
                      </Flex>

                      <Box>
                        <Heading size="md" color="fg.default" lineClamp={1}>
                          {ws.name}
                        </Heading>
                        <Text
                          fontSize="xs"
                          color="fg.muted"
                          mt={1}
                          lineClamp={2}
                        >
                          {ws.description ||
                            "Collaborative research workspace."}
                        </Text>
                      </Box>
                    </Stack>

                    <Stack gap={3}>
                      <Flex
                        justify="space-between"
                        align="center"
                        pt={3}
                        borderTopWidth="1px"
                        borderColor="border.subtle"
                        fontSize="xs"
                        color="fg.muted"
                      >
                        <HStack gap={2} minW={0}>
                          <Flex
                            boxSize={6}
                            borderRadius="full"
                            align="center"
                            justify="center"
                            bg={avatarPalette[0].bg}
                            color={avatarPalette[0].color}
                            fontSize="2xs"
                            fontWeight="semibold"
                            flexShrink={0}
                          >
                            {getInitials(ownerDisplay)}
                          </Flex>
                          <Text lineClamp={1}>{ownerDisplay}</Text>
                        </HStack>
                        <Text flexShrink={0}>
                          {ws.memberCount}{" "}
                          {ws.memberCount === 1 ? "member" : "members"}
                        </Text>
                      </Flex>

                      <Flex justify="space-between" align="center">
                        <HStack gap={0}>
                          {previewMembers.map((member, idx) => {
                            const palette =
                              avatarPalette[idx % avatarPalette.length];
                            return (
                              <Flex
                                key={member.id ?? `${ws.id}-${idx}`}
                                boxSize={6}
                                borderRadius="full"
                                align="center"
                                justify="center"
                                bg={palette.bg}
                                color={palette.color}
                                borderWidth="1.5px"
                                borderColor="bg.panel"
                                fontSize="2xs"
                                fontWeight="semibold"
                                ml={idx === 0 ? 0 : -1.5}
                              >
                                {getInitials(member.name || member.username)}
                              </Flex>
                            );
                          })}
                        </HStack>
                        <Text fontSize="2xs" color="fg.subtle">
                          {formatDate(ws.updatedAt)}
                        </Text>
                      </Flex>

                      <Link href={`/shared-workspaces/${ws.id}`}>
                        <Button size="sm" variant="solid" w="full">
                          Open Workspace
                        </Button>
                      </Link>
                    </Stack>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            <Box
              layerStyle="surface"
              bg="bg.panel"
              p={8}
              textAlign="center"
              borderWidth="1px"
              borderColor="border"
            >
              <Text fontSize="sm" color="fg.muted" mb={3}>
                You haven&apos;t joined any workspaces yet.
              </Text>
              <Link href="/create-workspace">
                <Button size="sm" variant="solid">
                  Create Your First Workspace
                </Button>
              </Link>
            </Box>
          )}
        </Box>
      </Stack>
    </Box>
  );
};

export default page;
