"use client";

import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/utils/notification.actions";
import {
  Badge,
  Box,
  Button,
  Flex,
  IconButton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuBell, LuCheckCheck } from "react-icons/lu";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export const NotificationsPanel = () => {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    const items = await fetchNotifications();
    setNotifications(items);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchNotifications().then((items) => {
      if (active) setNotifications(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => n.status === "unread").length;

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      setIsLoading(true);
      void loadNotifications();
    }
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (item.status === "unread") {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id
            ? { ...n, status: "read", readAt: new Date().toISOString() }
            : n
        )
      );
      await markNotificationRead(item.id);
    }

    if (item.link) {
      setIsOpen(false);
      router.push(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) =>
        n.status === "unread" ? { ...n, status: "read", readAt: now } : n
      )
    );
    await markAllNotificationsRead();
  };

  return (
    <Box ref={containerRef} position="relative">
      <IconButton
        aria-label="Notifications"
        variant="ghost"
        size="sm"
        position="relative"
        color="fg.default"
        onClick={handleToggle}
      >
        <LuBell size={18} />
        {unreadCount > 0 ? (
          <Box
            position="absolute"
            top={1.5}
            right={1.5}
            boxSize={2}
            borderRadius="full"
            bg="accent"
            borderWidth="1.5px"
            borderColor="bg.panel"
          />
        ) : null}
      </IconButton>

      {isOpen ? (
        <Box
          position="absolute"
          right={0}
          top="calc(100% + 10px)"
          zIndex={50}
          w={{ base: "290px", sm: "340px" }}
          bg="bg.panel"
          borderWidth="1px"
          borderStyle="solid"
          borderColor="border"
          borderRadius="panel"
          boxShadow="elevated"
          overflow="hidden"
        >
          {notifications.length === 0 ? (
            <Box px={5} py={5}>
              <Text fontSize="sm" color="fg.default" lineHeight="tall">
                {isLoading
                  ? "Checking for research alerts..."
                  : "You're all caught up. New research alerts will appear here."}
              </Text>
            </Box>
          ) : (
            <Box>
              <Flex
                px={4}
                py={3}
                align="center"
                justify="space-between"
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2}>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.default">
                    Notifications
                  </Text>
                  {unreadCount > 0 ? (
                    <Badge
                      bg="accent.subtle"
                      color="accent"
                      borderRadius="full"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                    >
                      {unreadCount}
                    </Badge>
                  ) : null}
                </Flex>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0}
                >
                  <LuCheckCheck size={14} />
                  Mark all read
                </Button>
              </Flex>

              <Stack gap={0} maxH="360px" overflowY="auto">
                {notifications.map((item) => {
                  const isUnread = item.status === "unread";
                  return (
                    <Box
                      key={item.id}
                      asChild
                      textAlign="left"
                      w="full"
                      px={4}
                      py={3}
                      bg={isUnread ? "accent.subtle" : "bg.panel"}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: "bg.subtle" }}
                      transition="background 150ms ease"
                      onClick={() => void handleItemClick(item)}
                      cursor="pointer"
                    >
                      <button type="button">
                        <Flex justify="space-between" align="start" gap={2}>
                          <Flex align="center" gap={2} minW={0}>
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
                              lineClamp={1}
                            >
                              {item.title}
                            </Text>
                          </Flex>
                          <Text
                            fontSize="2xs"
                            color="fg.subtle"
                            flexShrink={0}
                          >
                            {formatTimestamp(item.createdAt)}
                          </Text>
                        </Flex>
                        <Text
                          fontSize="xs"
                          color="fg.muted"
                          mt={1}
                          lineClamp={2}
                        >
                          {item.message}
                        </Text>
                      </button>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          )}
        </Box>
      ) : null}
    </Box>
  );
};
