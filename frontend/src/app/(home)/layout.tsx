import { Box, Flex,ScrollArea } from "@chakra-ui/react";
import { ReactNode } from "react";
import { NavigationBar } from "./aside";
import { Breadcrumbs, SearchPapers } from "./(components)/components";


const HomeLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      h={"dvh"}
      maxH={"dvh"}
      overflow={"hidden"}
      w={"full"}
      display={"flex"}
    >
      <NavigationBar />
      <ScrollArea.Root
        flexDir={"column"}
        flex={1}
        minW={0}
        minH={0}
        h={"full"}
        maxH={"full"}
      >
        <ScrollArea.Viewport h={"full"}>
          <ScrollArea.Content
            display={"flex"}
            flexDirection="column"
            minH={"full"}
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
