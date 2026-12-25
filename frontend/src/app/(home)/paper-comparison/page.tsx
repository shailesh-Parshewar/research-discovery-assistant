import { getCurrentUser } from "@/utils/auth.actions";
import { Box, Heading, Stack, Text } from "@chakra-ui/react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PaperComparisonView } from "./paper-comparison-view";

export const instant = false;

const page = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return (
    <Box maxW="7xl" mx="auto" px={{ base: 4, md: 8 }} pt={3} pb={10}>
      <Stack gap={6}>
        <Stack gap={1.5}>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            letterSpacing="wider"
            textTransform="uppercase"
            color="fg.muted"
          >
            DIFFERENT PERSPECTIVES. DEEPER UNDERSTANDING.
          </Text>
          <Heading
            size="3xl"
            fontWeight="bold"
            color="fg.default"
            display="flex"
            alignItems="baseline"
          >
            Paper Comparison
            <Box as="span" color="accent" ml={0.5}>
              .
            </Box>
          </Heading>
          <Text fontSize="sm" color="fg.muted" maxW="xl">
            Explore objectives, methodologies, and findings across two research
            papers side by side.
          </Text>
        </Stack>

        <Suspense fallback={null}>
          <PaperComparisonView />
        </Suspense>
      </Stack>
    </Box>
  );
};

export default page;
