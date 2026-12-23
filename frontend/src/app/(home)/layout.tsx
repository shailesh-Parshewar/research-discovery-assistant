import { Box, Flex,ScrollArea } from "@chakra-ui/react";
import { ReactNode } from "react";
import { NavigationBar } from "./aside";
import { Breadcrumbs, SearchPapers } from "./(components)/components";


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
      <NavigationBar />
      <ScrollArea.Root
        flexDir={"column"}
        flexGrow={1}
        overflowY="auto"
        overflowX="wrap"
      >
        <ScrollArea.Viewport>
          <ScrollArea.Content
            display={"flex"}
            flexDirection="column"
            minH={"svh"}
          >
            <Flex
              w={"full"}
              borderWidth={"thin"}
              justifyContent={"space-between"}
              px={8}
              py={2}
            >
              <SearchPapers />
            </Flex>
            <Box flexGrow={1}  bg={"bg.muted"}>
              <Breadcrumbs />
              {children}
            </Box>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar mr={2} my={16}>
          <ScrollArea.Thumb />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </Box>
  );
};

export default HomeLayout;
