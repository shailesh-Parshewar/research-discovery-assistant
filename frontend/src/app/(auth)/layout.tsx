import { Box, Flex } from "@chakra-ui/react";
import Link from "next/link";
import { ReactNode } from "react";
import { LuBookOpen } from "react-icons/lu";

const layout = ({ children }: { children: ReactNode }) => {
  return (
    <Flex
    alignItems={"center"}
    flexDir={"column"}
      minH={"100dvh"}
      bg="bg.canvas"
    >
      <Flex
      w={"full"}
        as={"header"}
        h={"56px"}
        bg={"bg.panel"}
        borderBottom={"1px solid"}
        borderColor={"border"}
      >
        <Link href={"/"}>
          <LuBookOpen />
          ScholarStream
        </Link>
      </Flex>
      <Box w={"420px"} pt={"42px"}>
        {children}
      </Box>
    </Flex>
  );
};

export default layout;
