import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LuBookOpen } from "react-icons/lu";

function ScholarStreamEmblem() {
  return (
    <Box
      position="relative"
      w="148px"
      h="88px"
      display="flex"
      alignItems="center"
      justifyContent="center"
      aria-hidden="true"
    >
      {/* Subtle orbital ring */}
      <Box
        position="absolute"
        w="122px"
        h="64px"
        borderRadius="full"
        borderWidth="1px"
        borderStyle="solid"
        borderColor="accent.muted"
        opacity={0.75}
        transform="rotate(-8deg)"
      />

      {/* Left tilted paper */}
      <Box
        position="absolute"
        left="14px"
        top="16px"
        w="38px"
        h="48px"
        bg="bg.panel"
        borderRadius="8px"
        borderWidth="1px"
        borderColor="border"
        boxShadow="card"
        transform="rotate(-14deg)"
        p="7px"
        display="flex"
        flexDirection="column"
        gap="5px"
      >
        <Box h="2px" w="70%" bg="border" borderRadius="full" />
        <Box h="2px" w="100%" bg="border" borderRadius="full" />
        <Box h="2px" w="85%" bg="border" borderRadius="full" />
      </Box>

      {/* Right tilted paper */}
      <Box
        position="absolute"
        right="14px"
        top="19px"
        w="38px"
        h="48px"
        bg="bg.panel"
        borderRadius="8px"
        borderWidth="1px"
        borderColor="border"
        boxShadow="card"
        transform="rotate(13deg)"
        p="7px"
        display="flex"
        flexDirection="column"
        gap="5px"
      >
        <Box h="2px" w="65%" bg="border" borderRadius="full" />
        <Box h="2px" w="100%" bg="border" borderRadius="full" />
        <Box h="2px" w="80%" bg="border" borderRadius="full" />
      </Box>

      {/* Center sage-tinted book badge */}
      <Flex
        position="relative"
        zIndex={1}
        boxSize="52px"
        borderRadius="14px"
        bg="accent.subtle"
        borderWidth="1px"
        borderColor="accent.muted"
        boxShadow="card"
        align="center"
        justify="center"
        color="accent"
      >
        <LuBookOpen size={24} />
      </Flex>
    </Box>
  );
}

const AuthLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Flex direction="column" minH="100dvh" w="full" bg="bg.canvas">
      {/* Top white header bar */}
      <Flex
        as="header"
        w="full"
        h="56px"
        px={{ base: 4, sm: 8 }}
        bg="bg.panel"
        borderBottomWidth="1px"
        borderStyle="solid"
        borderColor="border"
        align="center"
        justify="space-between"
        flexShrink={0}
      >
        <Link href="/">
          <HStack gap={2} align="center">
            <Box color="accent" flexShrink={0}>
              <LuBookOpen size={20} />
            </Box>
            <Text
              fontSize="md"
              fontWeight="bold"
              letterSpacing="tight"
              color="fg.default"
            >
              ScholarStream
              <Box as="span" color="accent">
                .
              </Box>
            </Text>
          </HStack>
        </Link>

        <Text
          fontSize="xs"
          color="fg.subtle"
          display={{ base: "none", sm: "block" }}
        >
          Research Discovery &amp; Relevance
        </Text>
      </Flex>

      {/* Centered single-column form area (same width for sign-in & sign-up) */}
      <Flex
        flex={1}
        direction="column"
        align="center"
        justify="center"
        px={4}
        py={{ base: 7, md: 10 }}
      >
        <ScholarStreamEmblem />

        <Text
          fontSize="2xs"
          fontWeight="semibold"
          letterSpacing="0.16em"
          textTransform="uppercase"
          color="fg.muted"
          mt={2}
          mb={5}
          textAlign="center"
        >
          A little curiosity. Endless possibilities.
        </Text>

        <Box w="full" maxW="420px">
          {children}
        </Box>

        <Text
          fontSize="xs"
          color="fg.subtle"
          mt={6}
          textAlign="center"
        >
          Discover the research that matters. Move knowledge forward.
        </Text>
      </Flex>
    </Flex>
  );
};

export default AuthLayout;
