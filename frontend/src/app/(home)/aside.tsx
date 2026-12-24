import {
  Box,
  Button,
  Center,
  Container,
  Flex,
  Heading,
  Text,
} from "@chakra-ui/react";
import { ScholarStreamIcon } from "./icons";
import { NavButtonGroup } from "./(components)/components";
import { SignOutButtonComp } from "./(components)/components.server";
import { getCurrentUser } from "@/utils/auth.actions";
import { redirect } from "next/navigation";
import { LuArrowRight } from "react-icons/lu";
import Link from "next/link";

export const NavigationBar = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  console.log("user : ", user);
  return (
    <Container
      as="aside"
      w={"xs"}
      flexShrink={0}
      bg={"bg.sidebar"}
      h={"full"}
      maxH={"dvh"}
      overflowY={"auto"}
      overflowX={"hidden"}
      display={"flex"}
      flexDirection={"column"}
      justifyContent={"space-between"}
      p={4}
    >
      <Box>
        <Box display={"flex"} alignItems={"center"} gap={4} p={4}>
          <ScholarStreamIcon />

          <Heading
            color={"fg.inverted"}
            display={"flex"}
            alignItems={"flex-end"}
            py={0}
          >
            ScholarStream
            <Box
              bg={"fg.success"}
              p={0}
              boxSize={1}
              borderRadius={2}
              mb={1.5}
              ml={0.5}
            />
          </Heading>
        </Box>
        <NavButtonGroup />
      </Box>
      <Link href={"/profile"}>
        <Flex
          mb={4}
          alignItems={"center"}
          p={4}
          gapX={4}
          minH={16}
          _hover={{ bg: "whiteAlpha.50" }}
          borderRadius={8}
        >
          <Box
            borderRadius={"full"}
            borderColor={"border.emphasized"}
            borderWidth={3}
            bg={"yellow.100"}
            boxSize={8}
          ></Box>
          <Box>
            <Heading color={"fg.inverted"}>{user.username}</Heading>
            <Text color={"fg.subtle"} fontSize={"sm"}>
              Open profile
            </Text>
          </Box>

          <Center minH={"full"} ms={"auto"} alignContent={"end"}>
            <LuArrowRight color="gray" />
          </Center>
        </Flex>
        <SignOutButtonComp />
      </Link>
    </Container>
  );
};
