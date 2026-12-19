"use client";
import {
  Box,
  Button,
  Container,
  Input,
  InputGroup,
  Text,
} from "@chakra-ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import {
  LuCornerDownLeft,
  LuLayoutDashboard,
  LuLogOut,
  LuNutOff,
  LuSearch,
} from "react-icons/lu";

export const signOut = async () => {
  try {
    const res = await fetch("/api/auth/sign-out", {
      method: "POST",
    });
    console.log(res);
    if (res.ok) {
      console.log("should redirect now");
      // this here forcefully clears all cache and forces a full reload on the site

      window.location.href = "/sign-in";
    }
  } catch (error) {
    console.log("error : ", error);
  }
};

export const SignOutButton = ({ isSignedIn }: { isSignedIn: boolean }) => {
  return (
    <Button
      border={"1px solid border.emphasized"}
      color={"fg.inverted"}
      outline={"none"}
      _hover={{
        bg: "whiteAlpha.300"
      }}
      w={"full"}
      py={6}
      loading={!isSignedIn}
      onClick={signOut}
      display={"flex"}
      alignItems={"center"}
      justifyContent={"start"}
    >
      <LuLogOut /> Log out
    </Button>
  );
};

export const SearchPapers = () => {
  return (
    <InputGroup
      w={"md"}
      startElement={<LuSearch />}
      endElement={<LuCornerDownLeft />}
    >
      <Input
        bg={"bg.muted"}
        borderColor={{ _hover: "border.emphasized" }}
        placeholder="search"
      />
    </InputGroup>
  );
};

export const NavButtonGroup = () => {
  const path = usePathname();
  return (
    <Container
      color={"fg.subtle"}
      display={"flex"}
      flexDirection={"column"}
      gap={4}
      px={0}
    >
      <NavButton
        title="Dashboard"
        href="/dashboard"
        icon={<LuLayoutDashboard />}
        active={path.includes("/dashboard")}
      />
      <NavButton
        title="Search & Discovery"
        href="/search"
        icon={<LuSearch />}
        active={path.includes("/search")}
      />
      <NavButton
        title="Paper comparison"
        href="/paper-comparison"
        icon={<LuNutOff />}
        active={path.includes("/paper-comparison")}
      />
      <NavButton
        title="My Collections"
        href="/my-collections"
        icon={<LuNutOff />}
        active={path.includes("/my-collections")}
      />
      <NavButton
        title="Shared Workspaces"
        href="/shared-workspaces"
        icon={<LuNutOff />}
        active={path.includes("/shared-workspaces")}
      />
    </Container>
  );
};

export const NavButton = ({
  title,
  href,
  icon,
  active = false,
}: {
  title: string;
  href: string;
  active?: boolean;
  icon: ReactNode;
}) => {
  return (
    <Link href={href}>
      <Box
        p={4}
        borderRadius={8}
        _hover={{
          bg: "#253249",
          color: "fg.inverted",
        }}
        color={active ? "fg.inverted" : ""}
        bg={active ? "whiteAlpha.200" : "transparent"}
        boxShadow={active ? "-3px 0px lightgreen" : ""}
        display={"flex"}
        gap={4}
        alignItems={"center"}
      >
        {icon}
        <Text fontSize={"lgx"}>{title}</Text>
      </Box>
    </Link>
  );
};
