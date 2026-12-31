import { Box, Flex, HStack, ScrollArea } from "@chakra-ui/react";
import { ReactNode, Suspense } from "react";
import { NavigationBar } from "./aside";
import { Breadcrumbs, SearchPapers } from "./(components)/components";
import { MobileNavDrawer } from "./(components)/mobile-nav-drawer";
import { NotificationsPanel } from "./(components)/notifications-panel";


const HomeLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      h={"dvh"}
      maxH={"dvh"}
      overflow={"hidden"}
      w={"full"}
      display={"flex"}
    >
      <Suspense
        fallback={
          <Box
            display={{ base: "none", lg: "block" }}
            w={{ lg: "272px", xl: "xs" }}
            flexShrink={0}
            bg={"bg.sidebar"}
            h={"full"}
          />
        }
      >
        <NavigationBar />
      </Suspense>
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
              borderBottomWidth={"1px"}
              borderColor={"border"}
              bg={"bg.panel"}
              justifyContent={"space-between"}
              alignItems={"center"}
              gap={3}
              px={{ base: 4, md: 8 }}
              py={2.5}
            >
              <HStack gap={2} flex={1} minW={0}>
                <MobileNavDrawer />
                <Suspense fallback={<Box w={{ base: "full", md: "md" }} h={10} />}>
                  <SearchPapers />
                </Suspense>
              </HStack>
              <Suspense fallback={<Box boxSize={8} />}>
                <NotificationsPanel />
              </Suspense>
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
