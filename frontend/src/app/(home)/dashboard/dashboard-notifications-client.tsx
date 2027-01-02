"use client";

import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
  type NotificationType,
} from "@/utils/notification.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LuArrowRight,
  LuBell,
  LuBookOpen,
  LuCheck,
  LuCheckCheck,
  LuClock,
  LuMailOpen,
  LuX,
} from "react-icons/lu";

function formatCount(count: number): string {
  return String(count).padStart(2, "0");
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getNotificationTypeMeta(type: NotificationType) {
  switch (type) {
    case "paper_added":
      return {
        label: "Paper added",
        bg: "accent.subtle",
        color: "accent",
        icon: LuBookOpen,
      };
    case "workspace_invite":
      return {
        label: "Invite",
        bg: "info.subtle",
        color: "info",
        icon: LuMailOpen,
      };
    case "workspace_accepted":
      return {
        label: "Accepted",
        bg: "accent.subtle",
        color: "accent",
        icon: LuCheck,
      };
    default:
      return {
        label: "System",
        bg: "bg.subtle",
        color: "fg.muted",
        icon: LuBell,
      };
  }
}

type DashboardAlertsContextValue = {
  notifications: NotificationItem[];
  unreadCount: number;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  handleMarkRead: (item: NotificationItem, navigate?: boolean) => Promise<void>;
  handleMarkAllRead: () => Promise<void>;
};

const DashboardAlertsContext = createContext<DashboardAlertsContextValue | null>(
  null
);

function useDashboardAlerts() {
  const ctx = useContext(DashboardAlertsContext);
  if (!ctx) {
    throw new Error(
      "useDashboardAlerts must be used inside DashboardAlertsProvider"
    );
  }
  return ctx;
}

export function DashboardAlertsProvider({
  initialNotifications,
  children,
}: {
  initialNotifications: NotificationItem[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.status === "unread").length,
    [notifications]
  );

  const refreshNotifications = useCallback(async () => {
    setIsRefreshing(true);
    const items = await fetchNotifications();
    setNotifications(items);
    setIsRefreshing(false);
  }, []);

  const openModal = useCallback(() => {
    setIsModalOpen(true);
    void refreshNotifications();
  }, [refreshNotifications]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  const handleMarkRead = useCallback(
    async (item: NotificationItem, navigate = false) => {
      if (item.status === "unread") {
        const now = new Date().toISOString();
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === item.id ? { ...n, status: "read", readAt: now } : n
          )
        );
        await markNotificationRead(item.id);
      }

      if (navigate && item.link) {
        setIsModalOpen(false);
        router.push(item.link);
      }
    },
    [router]
  );

  const handleMarkAllRead = useCallback(async () => {
    if (unreadCount === 0) return;
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) =>
        n.status === "unread" ? { ...n, status: "read", readAt: now } : n
      )
    );
    await markAllNotificationsRead();
  }, [unreadCount]);

  const visibleNotifications = useMemo(
    () =>
      filterMode === "unread"
        ? notifications.filter((n) => n.status === "unread")
        : notifications,
    [notifications, filterMode]
  );

  const value = useMemo<DashboardAlertsContextValue>(
    () => ({
      notifications,
      unreadCount,
      isModalOpen,
      openModal,
      closeModal,
      handleMarkRead,
      handleMarkAllRead,
    }),
    [
      notifications,
      unreadCount,
      isModalOpen,
      openModal,
      closeModal,
      handleMarkRead,
      handleMarkAllRead,
    ]
  );

  return (
    <DashboardAlertsContext.Provider value={value}>
      {children}

      {isModalOpen ? (
        <Flex
          position="fixed"
          inset={0}
          zIndex={60}
          bg="blackAlpha.600"
          align="center"
          justify="center"
          p={4}
          onClick={closeModal}
        >
          <Box
            layerStyle="surface"
            bg="bg.panel"
            w="full"
            maxW="2xl"
            maxH="85dvh"
            display="flex"
            flexDirection="column"
            p={6}
            borderWidth="1px"
            borderColor="border"
            boxShadow="elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <Flex justify="space-between" align="start" gap={3} mb={4}>
              <HStack gap={3} align="start">
                <Flex
                  boxSize={10}
                  borderRadius="control"
                  align="center"
                  justify="center"
                  bg="accent.subtle"
                  color="accent"
                  flexShrink={0}
                >
                  <LuBell size={18} />
                </Flex>
                <Box>
                  <HStack gap={2}>
                    <Heading size="md" color="fg.default">
                      Notifications
                    </Heading>
                    {unreadCount > 0 ? (
                      <Badge
                        bg="accent.subtle"
                        color="accent"
                        borderRadius="full"
                        px={2}
                        py={0.5}
                        fontSize="2xs"
                      >
                        {unreadCount} unread
                      </Badge>
                    ) : null}
                  </HStack>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Workspace invitations, accepted invites, added papers, and
                    system alerts.
                  </Text>
                </Box>
              </HStack>

              <Button
                size="xs"
                variant="ghost"
                aria-label="Close notifications modal"
                onClick={closeModal}
              >
                <LuX size={16} />
              </Button>
            </Flex>

            <Flex
              justify="space-between"
              align="center"
              gap={2}
              mb={3.5}
              flexWrap="wrap"
            >
              <HStack gap={1.5}>
                <Button
                  size="xs"
                  variant={filterMode === "all" ? "solid" : "outline"}
                  onClick={() => setFilterMode("all")}
                >
                  All ({notifications.length})
                </Button>
                <Button
                  size="xs"
                  variant={filterMode === "unread" ? "solid" : "outline"}
                  onClick={() => setFilterMode("unread")}
                >
                  Unread ({unreadCount})
                </Button>
              </HStack>

              <Button
                size="xs"
                variant="ghost"
                disabled={unreadCount === 0}
                onClick={() => void handleMarkAllRead()}
              >
                <LuCheckCheck size={14} />
                Mark all read
              </Button>
            </Flex>

            <Stack gap={2.5} overflowY="auto" flex={1} pr={1}>
              {visibleNotifications.length === 0 ? (
                <Box
                  p={6}
                  borderRadius="control"
                  bg="bg.canvas"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  textAlign="center"
                >
                  <Text fontSize="xs" color="fg.muted">
                    {isRefreshing
                      ? "Loading notifications..."
                      : filterMode === "unread"
                        ? "You have no unread notifications."
                        : "You're all caught up. Workspace invites and added papers will appear here."}
                  </Text>
                </Box>
              ) : (
                visibleNotifications.map((item) => {
                  const isUnread = item.status === "unread";
                  const meta = getNotificationTypeMeta(item.type);
                  const TypeIcon = meta.icon;

                  return (
                    <Box
                      key={item.id}
                      p={3.5}
                      borderRadius="control"
                      borderWidth="1px"
                      borderColor={isUnread ? "accent.muted" : "border.subtle"}
                      bg={isUnread ? "accent.subtle" : "bg.canvas"}
                      _hover={{ borderColor: "border.hover" }}
                      transition="border-color 150ms ease"
                    >
                      <Flex
                        justify="space-between"
                        align={{ base: "start", sm: "center" }}
                        direction={{ base: "column", sm: "row" }}
                        gap={2}
                        mb={1.5}
                      >
                        <HStack gap={2} flexWrap="wrap">
                          <Badge
                            bg={meta.bg}
                            color={meta.color}
                            borderRadius="control"
                            px={2}
                            py={0.5}
                            fontSize="2xs"
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                          >
                            <TypeIcon size={11} />
                            {meta.label}
                          </Badge>
                          {isUnread ? (
                            <Box
                              boxSize={2}
                              borderRadius="full"
                              bg="accent"
                              flexShrink={0}
                            />
                          ) : null}
                          <Text
                            fontSize="xs"
                            fontWeight={isUnread ? "semibold" : "medium"}
                            color="fg.default"
                          >
                            {item.title}
                          </Text>
                        </HStack>

                        <HStack gap={1} fontSize="2xs" color="fg.subtle">
                          <LuClock size={11} />
                          <Text>{formatDate(item.createdAt)}</Text>
                        </HStack>
                      </Flex>

                      <Text fontSize="xs" color="fg.muted" lineHeight="short">
                        {item.message}
                      </Text>

                      <HStack gap={2} mt={2.5} justify="end">
                        {isUnread ? (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => void handleMarkRead(item, false)}
                          >
                            Mark read
                          </Button>
                        ) : null}
                        {item.link ? (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => void handleMarkRead(item, true)}
                          >
                            Open <LuArrowRight size={12} />
                          </Button>
                        ) : null}
                      </HStack>
                    </Box>
                  );
                })
              )}
            </Stack>

            <Flex
              justify="end"
              pt={3}
              mt={3}
              borderTopWidth="1px"
              borderColor="border.subtle"
            >
              <Button size="sm" variant="ghost" onClick={closeModal}>
                Close
              </Button>
            </Flex>
          </Box>
        </Flex>
      ) : null}
    </DashboardAlertsContext.Provider>
  );
}

export function UnreadAlertsStatCard() {
  const { notifications, unreadCount, openModal } = useDashboardAlerts();

  return (
    <Box
      asChild
      layerStyle="surface"
      bg="bg.panel"
      h="full"
      w="full"
      p={5}
      textAlign="left"
      cursor="pointer"
      borderWidth="1px"
      borderStyle="solid"
      borderColor={unreadCount > 0 ? "accent.muted" : "border"}
      _hover={{
        borderColor: "border.hover",
        boxShadow: "elevated",
      }}
      transition="border-color 150ms ease, box-shadow 150ms ease"
    >
      <button type="button" onClick={openModal}>
        <Flex justify="space-between" align="center" mb={4}>
          <Flex
            boxSize={9}
            borderRadius="control"
            align="center"
            justify="center"
            bg={unreadCount > 0 ? "accent.subtle" : "bg.subtle"}
            color={unreadCount > 0 ? "accent" : "fg.muted"}
          >
            <LuBell size={18} />
          </Flex>
          <Box color="fg.subtle">
            <LuArrowRight size={14} />
          </Box>
        </Flex>
        <Text fontSize="3xl" fontWeight="bold" color="fg.default">
          {formatCount(unreadCount)}
        </Text>
        <Text fontSize="sm" fontWeight="semibold" color="fg.default" mt={1}>
          Unread Alerts
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {notifications.length} total notifications
        </Text>
      </button>
    </Box>
  );
}

export function RecentActivityCard() {
  const { notifications, unreadCount, openModal, handleMarkRead } =
    useDashboardAlerts();
  const recentAlerts = notifications.slice(0, 4);

  return (
    <Box
      layerStyle="surface"
      bg="bg.panel"
      p={5}
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border"
    >
      <Flex justify="space-between" align="center" mb={4} gap={2}>
        <HStack gap={2}>
          <Heading size="md" color="fg.default">
            Recent Activity
          </Heading>
          {unreadCount > 0 ? (
            <Badge
              bg="accent.subtle"
              color="accent"
              borderRadius="control"
              px={2}
              py={0.5}
              fontSize="2xs"
            >
              {unreadCount} unread
            </Badge>
          ) : null}
        </HStack>

        <Button size="xs" variant="ghost" onClick={openModal}>
          View all <LuArrowRight size={13} />
        </Button>
      </Flex>

      {recentAlerts.length === 0 ? (
        <Box
          p={4}
          borderRadius="control"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.canvas"
          textAlign="center"
        >
          <Text fontSize="xs" color="fg.muted">
            You&apos;re all caught up. Workspace invites and added papers appear
            here.
          </Text>
        </Box>
      ) : (
        <Stack gap={2.5}>
          {recentAlerts.map((alert) => {
            const isUnread = alert.status === "unread";
            return (
              <Box
                key={alert.id}
                asChild
                w="full"
                textAlign="left"
                p={3}
                cursor="pointer"
                borderRadius="control"
                borderWidth="1px"
                borderColor={isUnread ? "accent.muted" : "border.subtle"}
                bg={isUnread ? "accent.subtle" : "bg.canvas"}
                _hover={{ borderColor: "border.hover" }}
                transition="border-color 150ms ease"
              >
                <button
                  type="button"
                  onClick={() => void handleMarkRead(alert, true)}
                >
                  <Text fontSize="xs" fontWeight="semibold" color="fg.default">
                    {alert.title}
                  </Text>
                  <Text
                    fontSize="2xs"
                    color="fg.muted"
                    mt={0.5}
                    lineClamp={2}
                  >
                    {alert.message}
                  </Text>
                </button>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
