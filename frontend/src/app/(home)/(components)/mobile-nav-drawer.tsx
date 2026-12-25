"use client";

import { Box, Flex, Heading, IconButton, Stack, Text } from "@chakra-ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuArrowRight, LuCircleHelp, LuMenu, LuX } from "react-icons/lu";
import { ScholarStreamIcon } from "../icons";
import { NavButtonGroup } from "./components";

export function MobileNavDrawer() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <IconButton
        aria-label="Open navigation menu"
        variant="ghost"
        size="sm"
        display={{ base: "inline-flex", lg: "none" }}
        flexShrink={0}
        onClick={() => setIsOpen(true)}
      >
        <LuMenu size={20} />
      </IconButton>

      {isOpen ? (
        <Box
          position="fixed"
          inset={0}
          zIndex={70}
          bg="blackAlpha.600"
          display={{ base: "flex", lg: "none" }}
          onClick={() => setIsOpen(false)}
        >
          <Box
            as="nav"
            aria-label="Mobile navigation"
            w="280px"
            maxW="85vw"
            h="full"
            bg="bg.sidebar"
            p={4}
            overflowY="auto"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            boxShadow="elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <Box>
              <Flex align="center" justify="space-between" px={2} py={3}>
                <Link href="/dashboard">
                  <Flex align="center" gap={3}>
                    <ScholarStreamIcon />
                    <Heading
                      color="fg.inverse"
                      size="lg"
                      fontWeight="bold"
                      display="flex"
                      alignItems="flex-end"
                    >
                      ScholarStream
                      <Box
                        bg="#82C99C"
                        boxSize={1.5}
                        borderRadius="full"
                        mb={1.5}
                        ml={0.5}
                      />
                    </Heading>
                  </Flex>
                </Link>
                <IconButton
                  aria-label="Close navigation menu"
                  variant="ghost"
                  size="xs"
                  color="slate.300"
                  _hover={{ bg: "whiteAlpha.100", color: "fg.inverse" }}
                  onClick={() => setIsOpen(false)}
                >
                  <LuX size={18} />
                </IconButton>
              </Flex>

              <NavButtonGroup />
            </Box>

            <Stack gap={2} pt={4} borderTopWidth="1px" borderColor="whiteAlpha.150">
              <Link href="/help">
                <Flex
                  align="center"
                  justify="space-between"
                  px={3}
                  py={2.5}
                  borderRadius="control"
                  color="slate.300"
                  _hover={{ bg: "whiteAlpha.100", color: "fg.inverse" }}
                >
                  <Flex align="center" gap={3}>
                    <LuCircleHelp size={17} />
                    <Text fontSize="sm" fontWeight="medium">
                      Help &amp; resources
                    </Text>
                  </Flex>
                  <LuArrowRight size={14} />
                </Flex>
              </Link>
              <Link href="/profile">
                <Flex
                  align="center"
                  justify="space-between"
                  px={3}
                  py={2.5}
                  borderRadius="control"
                  color="slate.300"
                  _hover={{ bg: "whiteAlpha.100", color: "fg.inverse" }}
                >
                  <Text fontSize="sm" fontWeight="medium">
                    Profile &amp; Account
                  </Text>
                  <LuArrowRight size={14} />
                </Flex>
              </Link>
            </Stack>
          </Box>
        </Box>
      ) : null}
    </>
  );
}
