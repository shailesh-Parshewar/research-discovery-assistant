import { getCurrentUser } from "@/utils/auth.actions";
import { getRecentWorkspaces, type RecentWorkspace } from "@/utils/workspace.actions";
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
  LuBookOpen,
  LuCheck,
  LuClock,
  LuFolder,
  LuGitCompareArrows,
  LuSearch,
  LuUsers,
} from "react-icons/lu";

export const instant = false;

const statCards = [
  { label: "Saved Papers", value: "03", hint: "In your personal library", icon: LuBookOpen, href: "/my-collections", highlighted: true },
  { label: "My Collections", value: "03", hint: "Your ideas, organized", icon: LuFolder, href: "/my-collections", highlighted: false },
  { label: "Papers Compared", value: "06", hint: "Across sample comparisons", icon: LuGitCompareArrows, href: "/paper-comparison", highlighted: false },
  { label: "Recently Viewed", value: "03", hint: "In your reading history", icon: LuClock, href: "/search", highlighted: false },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatWorkspaceDate(iso: string): string {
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

const quickActions = [
  { title: "Search & Discovery", desc: "Find your next paper", href: "/search", icon: LuSearch },
  { title: "My Collections", desc: "Organize your research", href: "/my-collections", icon: LuFolder },
  { title: "Paper Comparison", desc: "Compare papers side by side", href: "/paper-comparison", icon: LuGitCompareArrows },
];

const page = async () => {
  const [user, recentWorkspaces] = await Promise.all([
    getCurrentUser(),
    getRecentWorkspaces(),
  ]);
  if (!user) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={6}>
      <Stack gap={6}>
        {/* Header / Greeting */}
        <Flex justify="space-between" align={{ base: "start", md: "end" }} direction={{ base: "column", md: "row" }} gap={2}>
          <Stack gap={1}>
            <Heading size="2xl" color="fg.default">
              Good afternoon, {user.username || "Researcher"}
            </Heading>
            <Text fontSize="sm" color="fg.muted">
              Your research journey, all in one place.
            </Text>
          </Stack>
          <Text fontSize="xs" color="fg.subtle">
            Personal overview
          </Text>
        </Flex>

        {/* Stat Cards */}
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href} prefetch={false}>
                <Box
                  layerStyle="surface"
                  h="full"
                  p={5}
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor="border"
                  _hover={{ borderColor: "border.hover", boxShadow: "elevated" }}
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
                  <Text fontSize="2xl" fontWeight="bold" color="fg.default">
                    {stat.value}
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" color="fg.default" mt={1}>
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
              {/* Continue Your Research */}
              <Box layerStyle="surface" p={5}>
                <Flex justify="space-between" align="center" mb={4}>
                  <Box>
                    <Heading size="md" color="fg.default">
                      Continue Your Research
                    </Heading>
                    <Text fontSize="xs" color="fg.muted">
                      Pick up where you recently left off.
                    </Text>
                  </Box>
                  <Badge variant="subtle">Recently viewed</Badge>
                </Flex>
                <Stack gap={3}>
                  {[1, 2, 3].map((item) => (
                    <Flex
                      key={item}
                      justify="space-between"
                      align="center"
                      p={3}
                      borderRadius="control"
                      border="1px solid"
                      borderColor="border.subtle"
                      bg="bg.canvas"
                    >
                      <Box>
                        <Text fontSize="sm" fontWeight="medium" color="fg.default">
                          Recent Paper {item}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          Paper summary and metadata placeholder
                        </Text>
                      </Box>
                      <Button size="sm" variant="outline">
                        Reopen <LuArrowRight />
                      </Button>
                    </Flex>
                  ))}
                </Stack>
              </Box>

              {/* My Research Collections */}
              <Box layerStyle="surface" p={5}>
                <Flex justify="space-between" align="center" mb={4}>
                  <Box>
                    <Heading size="md" color="fg.default">
                      My Research Collections
                    </Heading>
                    <Text fontSize="xs" color="fg.muted">
                      A little structure for your next big idea.
                    </Text>
                  </Box>
                  <Link href="/my-collections" prefetch={false}>
                    <Button size="sm" variant="ghost">
                      View all <LuArrowRight />
                    </Button>
                  </Link>
                </Flex>
                <Stack gap={3}>
                  {[1, 2, 3].map((col) => (
                    <Flex
                      key={col}
                      justify="space-between"
                      align="center"
                      p={3}
                      borderRadius="control"
                      border="1px solid"
                      borderColor="border.subtle"
                      bg="bg.canvas"
                    >
                      <HStack gap={3}>
                        <LuFolder />
                        <Text fontSize="sm" fontWeight="medium" color="fg.default">
                          Collection {col}
                        </Text>
                      </HStack>
                      <Text fontSize="xs" color="fg.muted">
                        -- papers
                      </Text>
                    </Flex>
                  ))}
                </Stack>
              </Box>
            </Stack>
          </GridItem>

          {/* Right Column */}
          <GridItem>
            <Stack gap={6}>
              {/* Research Goals */}
              <Box layerStyle="surface" p={5}>
                <Flex justify="space-between" align="center" mb={3}>
                  <Heading size="md" color="fg.default">
                    Research Goals
                  </Heading>
                  <Badge variant="subtle">This week</Badge>
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.default">
                  3 / 5 papers reviewed
                </Text>
                <Box w="full" h={2} bg="bg.subtle" borderRadius="full" my={3} overflow="hidden">
                  <Box w="60%" h="full" bg="accent" borderRadius="full" />
                </Box>
                <Flex justify="space-between" pt={1}>
                  {["M", "T", "W", "T", "F"].map((day, idx) => (
                    <Stack key={`${day}-${idx}`} align="center" gap={1}>
                      <Text fontSize="xs" color="fg.muted">
                        {day}
                      </Text>
                      <Flex
                        boxSize={6}
                        borderRadius="full"
                        align="center"
                        justify="center"
                        bg={idx < 3 ? "accent" : "bg.subtle"}
                        color={idx < 3 ? "white" : "fg.muted"}
                        fontSize="xs"
                      >
                        {idx < 3 ? <LuCheck size={12} /> : ""}
                      </Flex>
                    </Stack>
                  ))}
                </Flex>
              </Box>

              {/* Recent Activity */}
              <Box layerStyle="surface" p={5}>
                <Flex justify="space-between" align="center" mb={4}>
                  <Heading size="md" color="fg.default">
                    Recent Activity
                  </Heading>
                  <Badge variant="subtle">Sample</Badge>
                </Flex>
                <Stack gap={3}>
                  {[
                    "Saved a paper",
                    "Created a collection",
                    "Compared two papers",
                  ].map((activity) => (
                    <Box
                      key={activity}
                      p={3}
                      borderRadius="control"
                      border="1px solid"
                      borderColor="border.subtle"
                      bg="bg.canvas"
                    >
                      <Text fontSize="sm" color="fg.default">
                        {activity}
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Placeholder timestamp
                      </Text>
                    </Box>
                  ))}
                </Stack>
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
                  ws.role.charAt(0).toUpperCase() + ws.role.slice(1).toLowerCase();
                const previewMembers = (ws.members && ws.members.length > 0
                  ? ws.members
                  : [ws.owner]
                ).slice(0, 3);

                return (
                  <Flex
                    key={ws.id}
                    layerStyle="surface"
                    p={5}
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
                          <LuUsers size={18} />
                        </Flex>
                        <Badge
                          px={2.5}
                          py={0.5}
                          borderRadius="control"
                          fontSize="xs"
                          fontWeight="semibold"
                          {...getRoleBadgeProps(ws.role)}
                        >
                          {roleLabel}
                        </Badge>
                      </Flex>

                      <Box>
                        <Heading size="md" color="fg.default" lineClamp={2}>
                          {ws.name}
                        </Heading>
                        {ws.description ? (
                          <Text fontSize="sm" color="fg.muted" mt={1.5} lineClamp={3}>
                            {ws.description}
                          </Text>
                        ) : null}
                      </Box>
                    </Stack>

                    <Stack gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={3}>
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
                              {getInitials(ownerDisplay)}
                            </Flex>
                            <Text fontSize="xs" fontWeight="medium" color="fg.default" lineClamp={1}>
                              {ownerDisplay}
                            </Text>
                          </HStack>
                        </Box>

                        <Box textAlign="right">
                          <Text fontSize="xs" color="fg.subtle">
                            Team
                          </Text>
                          <Text fontSize="xs" fontWeight="medium" color="fg.default" mt={1}>
                            {ws.memberCount} {ws.memberCount === 1 ? "member" : "members"}
                          </Text>
                        </Box>
                      </Flex>

                      <Flex justify="space-between" align="center" gap={2}>
                        <Flex align="center">
                          {previewMembers.map((member, idx) => {
                            const palette = avatarPalette[idx % avatarPalette.length];
                            const memberName = member.name || member.username;
                            return (
                              <Flex
                                key={`${ws.id}-member-${member.id ?? idx}`}
                                boxSize={6}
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
                          <Text fontSize="xs" color="fg.muted">
                            {formatWorkspaceDate(ws.updatedAt)}
                          </Text>
                        </Box>
                      </Flex>

                      <Link href={`/shared-workspaces/${ws.id}`}>
                        <Button w="full" variant="solid" size="md">
                          Open Workspace
                        </Button>
                      </Link>
                    </Stack>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            <Flex
              layerStyle="surface"
              p={6}
              align="center"
              justify="space-between"
              direction={{ base: "column", sm: "row" }}
              gap={4}
              borderWidth="1px"
              borderStyle="solid"
              borderColor="border"
            >
              <HStack gap={4}>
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
                  <Text fontSize="sm" fontWeight="semibold" color="fg.default">
                    No recent workspaces yet
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    Workspaces you create or join will appear here once available.
                  </Text>
                </Box>
              </HStack>
              <Link href="/create-workspace">
                <Button size="sm" variant="solid">
                  Create Workspace
                </Button>
              </Link>
            </Flex>
          )}
        </Box>

        {/* Quick Actions */}
        <Box>
          <Heading size="sm" color="fg.default" mb={3}>
            Quick Actions
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.title} href={action.href}>
                  <Flex
                    layerStyle="surface"
                    p={4}
                    align="center"
                    justify="space-between"
                    borderWidth="1px"
                    borderStyle="solid"
                    borderColor="border"
                    _hover={{ borderColor: "border.hover", boxShadow: "elevated" }}
                    transition="border-color 150ms ease, box-shadow 150ms ease"
                  >
                    <HStack gap={3}>
                      <Icon size={18} />
                      <Box>
                        <Text fontSize="sm" fontWeight="medium" color="fg.default">
                          {action.title}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {action.desc}
                        </Text>
                      </Box>
                    </HStack>
                    <LuArrowRight size={14} />
                  </Flex>
                </Link>
              );
            })}
          </SimpleGrid>
        </Box>
      </Stack>
    </Box>
  );
};

export default page;
