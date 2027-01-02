"use client";
import { fetchBookmarks } from "@/utils/bookmark.actions";
import {
  getActiveSearchWorkspaceId,
  usePaperSearch,
} from "@/utils/use-paper-search";
import {
  Box,
  Breadcrumb,
  Button,
  Container,
  IconButton,
  Input,
  InputGroup,
  Spinner,
  Text,
} from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import {
  LuCirclePlus,
  LuCornerDownLeft,
  LuFolder,
  LuLayoutGrid,
  LuLogOut,
  LuSearch,
  LuSlidersVertical,
  LuUsers,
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
      bg={"transparent"}
      borderWidth={"1px"}
      borderStyle={"solid"}
      borderColor={"whiteAlpha.200"}
      borderRadius={"control"}
      color={"fg.inverse"}
      outline={"none"}
      _hover={{
        bg: "whiteAlpha.100",
        borderColor: "whiteAlpha.300",
      }}
      w={"full"}
      h={11}
      px={4}
      gap={3}
      fontSize={"sm"}
      fontWeight={"medium"}
      loading={!isSignedIn}
      onClick={signOut}
      display={"flex"}
      alignItems={"center"}
      justifyContent={"start"}
    >
      <LuLogOut size={16} /> Log out
    </Button>
  );
};

export const SearchPapers = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { activeParams, submitSearch, isFetching } = usePaperSearch();
  const [queryText, setQueryText] = useState(activeParams?.query ?? "");

  useEffect(() => {
    const handleEditQuery = (event: Event) => {
      const detail = (event as CustomEvent<{ query?: string }>).detail;
      const nextQuery = detail?.query ?? activeParams?.query ?? "";
      setQueryText(nextQuery);
      requestAnimationFrame(() => {
        const el = document.getElementById(
          "global-paper-search"
        ) as HTMLInputElement | null;
        if (el) {
          el.focus();
          el.setSelectionRange(nextQuery.length, nextQuery.length);
        }
      });
    };

    window.addEventListener("scholarstream:edit-search-query", handleEditQuery);
    return () => {
      window.removeEventListener(
        "scholarstream:edit-search-query",
        handleEditQuery
      );
    };
  }, [activeParams?.query]);

  const runSearch = () => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    const scopedWorkspaceId = getActiveSearchWorkspaceId();
    const { workspaceId: _ignored, ...restActive } = activeParams ?? {
      query: trimmed,
    };
    submitSearch({
      ...restActive,
      query: trimmed,
      ...(scopedWorkspaceId ? { workspaceId: scopedWorkspaceId } : {}),
    });
    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : pathname;
    if (currentPath !== "/search") {
      router.push("/search");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch();
    }
  };

  return (
    <Box asChild w={{ base: "full", md: "md" }}>
      <form onSubmit={handleSearchSubmit}>
        <InputGroup
          w={"full"}
          startElement={<LuSearch />}
          endElement={
            <IconButton
              type="submit"
              aria-label="Search papers"
              size="2xs"
              variant="ghost"
            >
              {isFetching ? (
                <Spinner size="xs" color="accent" />
              ) : (
                <LuCornerDownLeft size={14} />
              )}
            </IconButton>
          }
        >
          <Input
            id="global-paper-search"
            bg={"bg.muted"}
            borderColor={{ _hover: "border.emphasized" }}
            placeholder="Ask a research question in plain language..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            aria-label="Search papers"
          />
        </InputGroup>
      </form>
    </Box>
  );
};

export function CollectionsCountBadge() {
  const { data: count } = useQuery({
    queryKey: ["collections-count"],
    queryFn: async () => (await fetchBookmarks()).length,
    staleTime: 60 * 1000,
  });

  if (typeof count !== "number") return null;

  return (
    <Box
      px={2}
      py={0.5}
      borderRadius={"control"}
      bg={"whiteAlpha.150"}
      color={"slate.300"}
      fontSize={"xs"}
      fontWeight={"medium"}
      lineHeight={"short"}
    >
      {count}
    </Box>
  );
}

export const NavButtonGroup = () => {
  const path = usePathname();
  return (
    <Container
      color={"slate.300"}
      display={"flex"}
      flexDirection={"column"}
      gap={1.5}
      px={0}
      mt={2}
    >
      <NavButton
        title="Dashboard"
        href="/dashboard"
        icon={<LuLayoutGrid size={18} />}
        active={path.includes("/dashboard")}
      />
      <NavButton
        title="Search & Discovery"
        href="/search"
        icon={<LuSearch size={18} />}
        active={path.includes("/search")}
      />
      <NavButton
        title="Paper Comparison"
        href="/paper-comparison"
        icon={<LuSlidersVertical size={18} />}
        active={path.includes("/paper-comparison")}
      />
      <NavButton
        title="My Collections"
        href="/my-collections"
        icon={<LuFolder size={18} />}
        active={path.includes("/my-collections")}
        badge={<CollectionsCountBadge />}
      />
      <NavButton
        title="Shared Workspaces"
        href="/shared-workspaces"
        icon={<LuUsers size={18} />}
        active={path.includes("/shared-workspaces")}
        badge={
          <Box boxSize={1.5} borderRadius={"full"} bg={"#82C99C"} />
        }
      />
      <NavButton
        title="Create Workspace"
        href="/create-workspace"
        icon={<LuCirclePlus size={18} />}
        active={path.includes("/create-workspace")}
      />
    </Container>
  );
};

export const NavButton = ({
  title,
  href,
  icon,
  active = false,
  badge,
}: {
  title: string;
  href: string;
  active?: boolean;
  icon: ReactNode;
  badge?: ReactNode;
}) => {
  return (
    <Link href={href}>
      <Box
        position={"relative"}
        px={4}
        py={3}
        borderRadius={"control"}
        _hover={{
          bg: active ? "whiteAlpha.200" : "whiteAlpha.100",
          color: "fg.inverse",
        }}
        color={active ? "fg.inverse" : "slate.300"}
        bg={active ? "whiteAlpha.150" : "transparent"}
        display={"flex"}
        justifyContent={"space-between"}
        alignItems={"center"}
        transition={"background 150ms ease, color 150ms ease"}
      >
        {active ? (
          <Box
            position={"absolute"}
            left={0}
            top={1.5}
            bottom={1.5}
            w={"3px"}
            borderRadius={"full"}
            bg={"#82C99C"}
          />
        ) : null}
        <Box display={"flex"} gap={3.5} alignItems={"center"}>
          <Box color={active ? "#82C99C" : "slate.400"} display={"flex"}>
            {icon}
          </Box>
          <Text fontSize={"sm"} fontWeight={active ? "semibold" : "medium"}>
            {title}
          </Text>
        </Box>
        {badge ? <Box display={"flex"} alignItems={"center"}>{badge}</Box> : null}
      </Box>
    </Link>
  );
};

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  search: "Search & Discovery",
  "search-history": "Search History",
  paper: "Paper Details",
  "paper-comparison": "Paper Comparison",
  "my-collections": "My Collections",
  "shared-workspaces": "Shared Workspaces",
  "create-workspace": "Create Workspace",
  help: "Help & Resources",
  profile: "Profile",
};

const formatSegment = (segment: string) =>
  ROUTE_LABELS[segment] ??
  segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const Breadcrumbs = () => {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={6} pb={1}>
      <Breadcrumb.Root size="sm">
        <Breadcrumb.List gap={2}>
          <Breadcrumb.Item>
            <Breadcrumb.Link
              asChild
              color="fg.subtle"
              fontSize="xs"
              _hover={{ color: "fg.default", textDecoration: "none" }}
            >
              <Link href="/dashboard">Workspace</Link>
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          {segments.map((segment, index) => {
            const href = "/" + segments.slice(0, index + 1).join("/");
            const isLast = index === segments.length - 1;
            const label = formatSegment(segment);

            return (
              <Box key={href} display="contents">
                <Breadcrumb.Separator color="fg.subtle" fontSize="xs">
                  /
                </Breadcrumb.Separator>
                <Breadcrumb.Item>
                  {isLast ? (
                    <Breadcrumb.CurrentLink
                      color="fg.default"
                      fontSize="xs"
                      fontWeight="medium"
                    >
                      {label}
                    </Breadcrumb.CurrentLink>
                  ) : (
                    <Breadcrumb.Link
                      asChild
                      color="fg.subtle"
                      fontSize="xs"
                      _hover={{ color: "fg.default", textDecoration: "none" }}
                    >
                      <Link href={href}>{label}</Link>
                    </Breadcrumb.Link>
                  )}
                </Breadcrumb.Item>
              </Box>
            );
          })}
        </Breadcrumb.List>
      </Breadcrumb.Root>
    </Box>
  );
};
