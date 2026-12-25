import { getCurrentUser } from "@/utils/auth.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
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
  LuCircleHelp,
  LuFolder,
  LuGitCompareArrows,
  LuHistory,
  LuSearch,
  LuShieldCheck,
  LuSparkles,
  LuUsers,
} from "react-icons/lu";

export const instant = false;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Discover Papers",
    desc: "Ask a natural-language research question in the top search bar. Toggle between Semantic (hybrid vector + full-text) and Keyword search in the filters sidebar.",
    icon: LuSearch,
    href: "/search",
    cta: "Open Search",
  },
  {
    step: "02",
    title: "Inspect Relevance & Full Text",
    desc: "Click any paper card to open its detail view. Papers opened from Search & Discovery include a % match badge and an AI relevance breakdown probed from the paper.",
    icon: LuSparkles,
    href: "/search-history",
    cta: "View History",
  },
  {
    step: "03",
    title: "Compare Two Papers",
    desc: "Select up to two papers from Search & Discovery using the comparison checkboxes, then launch a side-by-side comparison covering methodology, strengths, and limitations.",
    icon: LuGitCompareArrows,
    href: "/paper-comparison",
    cta: "Compare Papers",
  },
  {
    step: "04",
    title: "Save & Collaborate",
    desc: "Bookmark papers to My Collections for personal screening, or add them with shared citations into a collaborative workspace with your team.",
    icon: LuUsers,
    href: "/shared-workspaces",
    cta: "Open Workspaces",
  },
];

const ROLES = [
  {
    name: "Owner / Lead",
    badgeBg: "accent.subtle",
    badgeColor: "accent",
    permissions: [
      "Create workspaces and invite new members by email",
      "View all workspace papers, citations, and team members",
      "Add shared papers and stage citation links",
    ],
  },
  {
    name: "Researcher / Member",
    badgeBg: "info.subtle",
    badgeColor: "info",
    permissions: [
      "View workspace details, papers, citations, and members",
      "Add shared papers from Search & Discovery or Collections",
      "Stage reference links and citation notes",
    ],
  },
  {
    name: "Viewer",
    badgeBg: "bg.subtle",
    badgeColor: "fg.muted",
    permissions: [
      "Accept or decline pending workspace invitations",
      "Read workspace details, shared papers, and staged citations",
      "Read-only access (cannot modify workspace content)",
    ],
  },
];

const FAQS = [
  {
    q: "How do Semantic and Keyword search differ?",
    a: "Semantic mode combines 1024-dim pgvector embeddings with PostgreSQL full-text search (contentFts) and LLM query planning to find conceptually related papers. Keyword mode skips LLM planning and matches exact terms directly.",
  },
  {
    q: "Why does the AI relevance card only show from Search & Discovery?",
    a: "Relevance explanations are tied to the search query you just ran. When opening a paper from My Collections or a Workspace there is no active search query, so the match score and relevance panel are hidden.",
  },
  {
    q: "Why do some paper comparisons fail with 403 Forbidden?",
    a: "Some publishers block automated full-text downloads (paywalls or anti-bot checks). Open-access URLs such as arXiv, Europe PMC, or direct PDFs work best.",
  },
  {
    q: "Why can't I edit my email address on the Profile page?",
    a: "Your email address serves as your unique account identifier for login and workspace invitations, so it stays locked while your display name can be updated anytime.",
  },
];

const page = async () => {
  if (!(await getCurrentUser())) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={12}>
      <Stack gap={8}>
        {/* Header */}
        <Flex
          justify="space-between"
          align={{ base: "start", sm: "end" }}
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
              DOCUMENTATION &amp; GUIDES.
            </Text>
            <Heading
              size="3xl"
              fontWeight="bold"
              color="fg.default"
              display="flex"
              alignItems="baseline"
            >
              Help &amp; Resources
              <Box as="span" color="accent" ml={0.5}>
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="fg.muted" maxW="xl">
              Learn how to discover academic literature, interpret relevance
              scores, compare papers, and collaborate safely with workspace roles.
            </Text>
          </Stack>

          <Link href="/search">
            <Button variant="solid" size="md">
              <LuSearch size={15} />
              Start Searching
            </Button>
          </Link>
        </Flex>

        {/* Core Workflow Steps */}
        <Box>
          <Heading size="lg" color="fg.default" mb={4}>
            Research Workflow
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Flex
                  key={item.step}
                  layerStyle="surface"
                  bg="bg.panel"
                  p={6}
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor="border"
                  direction="column"
                  justify="space-between"
                  gap={4}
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
                        <Icon size={18} />
                      </Flex>
                      <Badge
                        bg="bg.subtle"
                        color="fg.muted"
                        borderRadius="control"
                        px={2}
                        py={0.5}
                        fontSize="xs"
                      >
                        Step {item.step}
                      </Badge>
                    </Flex>
                    <Heading size="md" color="fg.default">
                      {item.title}
                    </Heading>
                    <Text fontSize="sm" color="fg.muted" lineHeight="tall">
                      {item.desc}
                    </Text>
                  </Stack>

                  <Box>
                    <Link href={item.href}>
                      <Button size="sm" variant="outline">
                        {item.cta} <LuArrowRight size={14} />
                      </Button>
                    </Link>
                  </Box>
                </Flex>
              );
            })}
          </SimpleGrid>
        </Box>

        {/* Workspace Roles & Permissions */}
        <Box>
          <HStack gap={2} mb={4}>
            <LuShieldCheck size={20} />
            <Heading size="lg" color="fg.default">
              Workspace Roles &amp; Permissions
            </Heading>
          </HStack>
          <SimpleGrid columns={{ base: 1, lg: 3 }} gap={5}>
            {ROLES.map((role) => (
              <Box
                key={role.name}
                layerStyle="surface"
                bg="bg.panel"
                p={5}
                borderWidth="1px"
                borderStyle="solid"
                borderColor="border"
              >
                <Badge
                  bg={role.badgeBg}
                  color={role.badgeColor}
                  borderRadius="control"
                  px={2.5}
                  py={1}
                  fontSize="xs"
                  fontWeight="semibold"
                  mb={3}
                >
                  {role.name}
                </Badge>
                <Stack gap={2} pl={4} as="ul" listStyleType="disc">
                  {role.permissions.map((perm) => (
                    <Box
                      as="li"
                      key={perm}
                      fontSize="xs"
                      color="fg.muted"
                      lineHeight="tall"
                    >
                      {perm}
                    </Box>
                  ))}
                </Stack>
              </Box>
            ))}
          </SimpleGrid>
        </Box>

        {/* FAQs + Quick Links */}
        <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6} alignItems="start">
          <Box
            gridColumn={{ lg: "span 2" }}
            layerStyle="surface"
            bg="bg.panel"
            p={6}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <HStack gap={2} mb={4}>
              <LuCircleHelp size={18} />
              <Heading size="md" color="fg.default">
                Frequently Asked Questions
              </Heading>
            </HStack>
            <Stack gap={4}>
              {FAQS.map((faq) => (
                <Box
                  key={faq.q}
                  p={4}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Text
                    fontSize="sm"
                    fontWeight="semibold"
                    color="fg.default"
                    mb={1}
                  >
                    {faq.q}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" lineHeight="tall">
                    {faq.a}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Box>

          <Box
            layerStyle="surface"
            bg="bg.panel"
            p={5}
            borderWidth="1px"
            borderStyle="solid"
            borderColor="border"
          >
            <HStack gap={2} mb={3}>
              <LuBookOpen size={16} />
              <Heading size="sm" color="fg.default">
                Quick Shortcuts
              </Heading>
            </HStack>
            <Stack gap={2}>
              {[
                { label: "Search & Discovery", href: "/search", icon: LuSearch },
                { label: "Search History", href: "/search-history", icon: LuHistory },
                { label: "My Collections", href: "/my-collections", icon: LuFolder },
                { label: "Shared Workspaces", href: "/shared-workspaces", icon: LuUsers },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link key={link.href} href={link.href}>
                    <Button
                      size="sm"
                      variant="outline"
                      w="full"
                      justifyContent="space-between"
                    >
                      <HStack gap={2}>
                        <Icon size={14} />
                        <Text>{link.label}</Text>
                      </HStack>
                      <LuArrowRight size={13} />
                    </Button>
                  </Link>
                );
              })}
            </Stack>
          </Box>
        </SimpleGrid>
      </Stack>
    </Box>
  );
};

export default page;
