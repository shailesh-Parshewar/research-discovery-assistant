import { getCurrentUser } from "@/utils/auth.actions";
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
} from "react-icons/lu";

export const instant = false;

const statCards = [
  { label: "Saved Papers", value: "03", hint: "In your personal library", icon: LuBookOpen, href: "/my-collections" },
  { label: "My Collections", value: "03", hint: "Your ideas, organized", icon: LuFolder, href: "/my-collections" },
  { label: "Papers Compared", value: "06", hint: "Across sample comparisons", icon: LuGitCompareArrows, href: "/paper-comparison" },
  { label: "Recently Viewed", value: "03", hint: "In your reading history", icon: LuClock, href: "/search" },
];

const quickActions = [
  { title: "Search & Discovery", desc: "Find your next paper", href: "/search", icon: LuSearch },
  { title: "My Collections", desc: "Organize your research", href: "/my-collections", icon: LuFolder },
  { title: "Paper Comparison", desc: "Compare papers side by side", href: "/paper-comparison", icon: LuGitCompareArrows },
];

const page = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} py={6}>
      <Stack gap={6}>
        {/* Header / Greeting */}
        <Flex justify="space-between" align={{ base: "start", md: "end" }} direction={{ base: "column", md: "row" }} gap={2}>
          <Stack gap={1}>
            <Text fontSize="xs" color="fg.muted">
              Workspace / Dashboard
            </Text>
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
              <Link key={stat.label} href={stat.href}>
                <Box
                  layerStyle="surface"
                  p={5}
                  _hover={{ borderColor: "accent" }}
                  transition="border-color 150ms ease"
                >
                  <Flex justify="space-between" align="center" mb={3} color="fg.muted">
                    <Icon size={18} />
                    <LuArrowRight size={14} />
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
                  <Link href="/my-collections">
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
                    _hover={{ borderColor: "accent" }}
                    transition="border-color 150ms ease"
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
