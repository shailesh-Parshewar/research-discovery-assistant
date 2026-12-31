import { Box, Flex, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  LuBookOpen,
  LuDatabase,
  LuShieldCheck,
  LuSparkles,
  LuUsers,
} from "react-icons/lu";

const HIGHLIGHTS = [
  {
    icon: LuSparkles,
    title: "AI-guided hybrid discovery",
    description:
      "Ask questions in plain language and get ranked papers with reproducible native database queries.",
  },
  {
    icon: LuDatabase,
    title: "Full-text paper comparison",
    description:
      "Compare methodology, strengths, and limitations side by side from open-access PDFs and HTML.",
  },
  {
    icon: LuUsers,
    title: "Collaborative workspaces",
    description:
      "Organize collections, stage formatted citations, and review papers with role-based access.",
  },
];

const SOURCES = [
  "OpenAlex",
  "Semantic Scholar",
  "arXiv",
  "Crossref",
  "Europe PMC",
  "DBLP",
];

const AuthLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Flex minH="100dvh" w="full" bg="bg.canvas" direction={{ base: "column", lg: "row" }}>
      {/* Mobile / Tablet Compact Header */}
      <Flex
        as="header"
        display={{ base: "flex", lg: "none" }}
        w="full"
        h="60px"
        px={{ base: 4, sm: 6 }}
        bg="bg.sidebar"
        align="center"
        justify="space-between"
        flexShrink={0}
      >
        <Link href="/">
          <HStack gap={2.5} color="white">
            <Box color="accent.400" flexShrink={0}>
              <LuBookOpen size={20} />
            </Box>
            <Text fontSize="lg" fontWeight="bold" letterSpacing="tight">
              ScholarStream
              <Box as="span" color="accent.400">
                .
              </Box>
            </Text>
          </HStack>
        </Link>
      </Flex>

      {/* Desktop Left Brand Panel */}
      <Flex
        display={{ base: "none", lg: "flex" }}
        w={{ lg: "46%", xl: "48%" }}
        bg="bg.sidebar"
        color="white"
        direction="column"
        justify="space-between"
        p={{ lg: 10, xl: 14 }}
        position="relative"
        overflow="hidden"
        flexShrink={0}
      >
        {/* Subtle Ambient Glows */}
        <Box
          position="absolute"
          top="-120px"
          right="-100px"
          boxSize="360px"
          borderRadius="full"
          pointerEvents="none"
          style={{
            background:
              "radial-gradient(circle, rgba(104, 158, 126, 0.20) 0%, rgba(104, 158, 126, 0) 70%)",
          }}
        />
        <Box
          position="absolute"
          bottom="-140px"
          left="-80px"
          boxSize="380px"
          borderRadius="full"
          pointerEvents="none"
          style={{
            background:
              "radial-gradient(circle, rgba(93, 129, 157, 0.18) 0%, rgba(93, 129, 157, 0) 70%)",
          }}
        />

        {/* Brand Mark */}
        <Box position="relative" zIndex={1}>
          <Link href="/">
            <HStack gap={2.5} w="fit-content">
              <Flex
                boxSize={9}
                borderRadius="control"
                align="center"
                justify="center"
                bg="rgba(130, 180, 151, 0.14)"
                color="accent.400"
                borderWidth="1px"
                borderColor="rgba(130, 180, 151, 0.28)"
              >
                <LuBookOpen size={18} />
              </Flex>
              <Text
                fontSize="xl"
                fontWeight="bold"
                letterSpacing="tight"
                color="white"
              >
                ScholarStream
                <Box as="span" color="accent.400">
                  .
                </Box>
              </Text>
            </HStack>
          </Link>
        </Box>

        {/* Center Editorial Pitch & Feature Cards */}
        <Stack gap={7} maxW="460px" position="relative" zIndex={1} my={8}>
          <Stack gap={3}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              letterSpacing="widest"
              textTransform="uppercase"
              color="accent.300"
            >
              Small steps. Meaningful discoveries.
            </Text>
            <Heading
              size="3xl"
              lineHeight="1.15"
              letterSpacing="tight"
              color="white"
            >
              Your research journey, all in one place
              <Box as="span" color="accent.400">
                .
              </Box>
            </Heading>
            <Text fontSize="sm" color="slate.300" lineHeight="relaxed">
              Search across trusted scholarly databases, inspect why each paper
              matches your question, and collaborate with your research team.
            </Text>
          </Stack>

          <Stack gap={3}>
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <HStack
                  key={item.title}
                  align="start"
                  gap={3.5}
                  p={3.5}
                  borderRadius="card"
                  borderWidth="1px"
                  borderColor="rgba(255, 255, 255, 0.08)"
                  bg="rgba(255, 255, 255, 0.04)"
                >
                  <Flex
                    boxSize={8}
                    borderRadius="control"
                    align="center"
                    justify="center"
                    bg="rgba(130, 180, 151, 0.14)"
                    color="accent.300"
                    flexShrink={0}
                    mt={0.5}
                  >
                    <Icon size={16} />
                  </Flex>
                  <Box>
                    <Text fontSize="sm" fontWeight="semibold" color="white">
                      {item.title}
                    </Text>
                    <Text
                      fontSize="xs"
                      color="slate.300"
                      lineHeight="short"
                      mt={0.5}
                    >
                      {item.description}
                    </Text>
                  </Box>
                </HStack>
              );
            })}
          </Stack>
        </Stack>

        {/* Bottom Source Strip */}
        <Stack gap={2} position="relative" zIndex={1}>
          <Text
            fontSize="2xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="slate.400"
          >
            Federated academic sources
          </Text>
          <Flex gap={2} flexWrap="wrap">
            {SOURCES.map((source) => (
              <Box
                key={source}
                px={2.5}
                py={1}
                borderRadius="control"
                fontSize="2xs"
                fontWeight="medium"
                color="slate.200"
                bg="rgba(255, 255, 255, 0.05)"
                borderWidth="1px"
                borderColor="rgba(255, 255, 255, 0.08)"
              >
                {source}
              </Box>
            ))}
          </Flex>
        </Stack>
      </Flex>

      {/* Right Form Panel */}
      <Flex
        flex={1}
        direction="column"
        align="center"
        justify="center"
        px={{ base: 4, sm: 6, md: 10 }}
        py={{ base: 8, lg: 12 }}
        bg="bg.canvas"
      >
        <Box w="full" maxW="440px">
          {children}

          <HStack
            justify="center"
            gap={1.5}
            mt={5}
            color="fg.subtle"
            fontSize="xs"
          >
            <LuShieldCheck size={14} />
            <Text>Encrypted cookie-based session authentication</Text>
          </HStack>
        </Box>
      </Flex>
    </Flex>
  );
};

export default AuthLayout;
