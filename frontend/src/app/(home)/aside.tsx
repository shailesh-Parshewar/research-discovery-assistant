import { Box, Container, Heading, Text } from "@chakra-ui/react";
import { ScholarStreamIcon } from "./icons";
import Link from "next/link";
import { ReactNode } from "react";
import { LuAppWindow, LuBrackets, LuLayoutDashboard, LuNutOff, LuSearch } from "react-icons/lu";
import { NavButton, NavButtonGroup } from "./(components)/components";

export const NavigationBar = () => {
  return (
    <Container
      as="aside"
      w={"xs"}
      bg={"bg.sidebar"}
      minH="full"
      overflowY={"auto"}
      overflowX={"hidden"}
    >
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
    </Container>
  );
};




