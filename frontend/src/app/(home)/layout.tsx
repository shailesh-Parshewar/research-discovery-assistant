import { Box, Flex, Heading, ScrollArea } from "@chakra-ui/react";
import { ReactNode } from "react";
import { SearchPapers } from "./(components)/components";
import { NavigationBar } from "./aside";

const HomeLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      h={"full"}
      maxH={"full"}
      overflowY={"scroll"}
      overflowX={"hidden"}
      w={"full"}
      display={"flex"}
    >
      <Box
        as="aside"
        w={"xs"}
        bg={"bg.sidebar"}
        minH="full"
        overflowY={"auto"}
        overflowX={"hidden"}
      >
        <Heading color="fg.inverted">Navbar</Heading>
      </Box>

      <ScrollArea.Root
        flexDir={"column"}
        flexGrow={1}
        maxH={"full"}
        overflowY="auto"
        overflowX="wrap"
      >
        <ScrollArea.Viewport>
          <ScrollArea.Content>
            <Flex
              w={"full"}
              h={"4rem"}
              borderColor={"border.info"}
              borderWidth={"thin"}
            >
              <Input placeholder="search" />
            </Flex>
            <Box flexGrow={1} minH={"100rem"}>{children}</Box>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar mr={2} my={2}>
          <ScrollArea.Thumb />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </Box>
  );
};

export default HomeLayout;
