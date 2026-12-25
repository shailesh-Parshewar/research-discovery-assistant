import {
  Box,
  Center,
  Container,
  Flex,
  Heading,
  Stack,
  Text,
} from "@chakra-ui/react";
import { ScholarStreamIcon } from "./icons";
import { NavButtonGroup } from "./(components)/components";
import { SignOutButtonComp } from "./(components)/components.server";
import { getCurrentUser } from "@/utils/auth.actions";
import { redirect } from "next/navigation";
import { LuArrowRight, LuCircleHelp } from "react-icons/lu";
import Link from "next/link";

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "R";
}

export const NavigationBar = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return (
    <Container
      as="aside"
      w={{ lg: "272px", xl: "xs" }}
      flexShrink={0}
      bg={"bg.sidebar"}
      h={"full"}
      maxH={"dvh"}
      overflowY={"auto"}
      overflowX={"hidden"}
      display={{ base: "none", lg: "flex" }}
      flexDirection={"column"}
      justifyContent={"space-between"}
      p={4}
    >
      <Box>
        <Link href={"/dashboard"}>
          <Box display={"flex"} alignItems={"center"} gap={3} px={3} py={4}>
            <ScholarStreamIcon />

            <Heading
              color={"fg.inverse"}
              size={"lg"}
              fontWeight={"bold"}
              display={"flex"}
              alignItems={"flex-end"}
              py={0}
            >
              ScholarStream
              <Box
                bg={"#82C99C"}
                p={0}
                boxSize={1.5}
                borderRadius={"full"}
                mb={1.5}
                ml={0.5}
              />
            </Heading>
          </Box>
        </Link>
        <NavButtonGroup />
      </Box>

      <Stack gap={3} pt={4}>
        <Link href={"/help"}>
          <Flex
            alignItems={"center"}
            justifyContent={"space-between"}
            px={3}
            py={2.5}
            borderRadius={"control"}
            color={"slate.300"}
            _hover={{ bg: "whiteAlpha.100", color: "fg.inverse" }}
            transition={"background 150ms ease, color 150ms ease"}
          >
            <Flex alignItems={"center"} gap={3}>
              <Box color={"slate.400"} display={"flex"}>
                <LuCircleHelp size={17} />
              </Box>
              <Text fontSize={"sm"} fontWeight={"medium"}>
                Help &amp; resources
              </Text>
            </Flex>
            <LuArrowRight size={14} />
          </Flex>
        </Link>

        <Box borderTopWidth={"1px"} borderColor={"whiteAlpha.150"} pt={3}>
          <Link href={"/profile"}>
            <Flex
              mb={3}
              alignItems={"center"}
              px={2.5}
              py={2.5}
              gapX={3}
              _hover={{ bg: "whiteAlpha.100" }}
              borderRadius={"control"}
              transition={"background 150ms ease"}
            >
              <Center
                borderRadius={"full"}
                borderColor={"whiteAlpha.400"}
                borderWidth={"2px"}
                bg={"warning.subtle"}
                color={"fg.default"}
                boxSize={10}
                fontSize={"sm"}
                fontWeight={"semibold"}
                flexShrink={0}
              >
                {getInitial(user.username || "Researcher")}
              </Center>
              <Box minW={0}>
                <Text
                  color={"fg.inverse"}
                  fontSize={"sm"}
                  fontWeight={"semibold"}
                  lineClamp={1}
                >
                  {user.username}
                </Text>
                <Text color={"slate.400"} fontSize={"xs"}>
                  Open profile
                </Text>
              </Box>

              <Center ms={"auto"} color={"slate.400"}>
                <LuArrowRight size={14} />
              </Center>
            </Flex>
          </Link>
          <SignOutButtonComp />
        </Box>
      </Stack>
    </Container>
  );
};
