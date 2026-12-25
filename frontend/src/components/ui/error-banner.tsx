"use client";

import { Box, Text } from "@chakra-ui/react";

export function ErrorBanner({
  title,
  message,
  hint,
}: {
  title?: string;
  message: string;
  hint?: string;
}) {
  return (
    <Box
      role="alert"
      px={4}
      py={3}
      borderRadius="control"
      borderWidth="1px"
      borderStyle="solid"
      borderColor="border.error"
      bgColor="bg.error"
    >
      {title ? (
        <Text fontSize="xs" fontWeight="semibold" color="fg.error">
          {title}
        </Text>
      ) : null}
      <Text fontSize="xs" color="fg.error" mt={title ? 0.5 : 0}>
        {message}
      </Text>
      {hint ? (
        <Text fontSize="2xs" color="fg.muted" mt={1}>
          {hint}
        </Text>
      ) : null}
    </Box>
  );
}
