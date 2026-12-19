
import { ColorModeButton } from "@/components/ui/color-mode";
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Box,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  CloseButton,
  Code,
  Container,
  Field,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Link,
  Menu,
  NativeSelect,
  Progress,
  RadioGroup,
  Separator,
  SimpleGrid,
  Skeleton,
  Slider,
  Spinner,
  Stack,
  Switch,
  Table,
  Tabs,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Stack gap="4" id={title.toLowerCase().replaceAll(" ", "-")}>
      <Stack gap="1">
        <Heading size="lg">{title}</Heading>
        <Text color="fg.muted" fontSize="sm">
          {description}
        </Text>
      </Stack>
      {children}
    </Stack>
  );
}

function Example({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Stack
      gap="3"
      p="4"
      bg="bg.panel"
      border="1px solid"
      borderColor="border"
      borderRadius="card"
      minW="0"
    >
      <Text fontWeight="semibold" fontSize="sm">
        {title}
      </Text>
      {children}
    </Stack>
  );
}

export default function DesignSystemPage() {
  return (
    <Container maxW="1440px" py="10" px={{ base: "4", md: "8" }}>
      <Stack gap="10">

        {/* HEADER */}

        <Flex
          justify="space-between"
          align={{ base: "start", md: "center" }}
          direction={{ base: "column", md: "row" }}
          gap="4"
        >
          <Stack gap="2">
            <Badge colorPalette="green" width="fit-content">
              Developer reference
            </Badge>
            <Heading size="2xl">
              Component Showcase
            </Heading>
            <Text color="fg.muted" maxW="650px">
              A visual catalogue of Chakra UI components,
              variants, sizes and interaction patterns used
              throughout ScholarStream.
            </Text>
          </Stack>

          <HStack>
            <Badge variant="outline">Chakra UI</Badge>
            <Badge variant="outline">Theme v1</Badge>
            <ColorModeButton />
          </HStack>
        </Flex>

        <Separator />

        {/* NAVIGATION */}

        <Card.Root variant="outline">
          <Card.Body>
            <Flex gap="2" wrap="wrap">
              {[
                "Colors",
                "Backgrounds",
                "Foregrounds",
                "Borders",
                "Typography",
                "Buttons",
                "Forms",
                "Feedback",
                "Data Display",
                "Navigation",
                "Layout",
              ].map((item) => (
                <Button
                  key={item}
                  asChild
                  variant="ghost"
                  size="sm"
                >
                  <a href={`#${item.toLowerCase().replaceAll(" ", "-")}`}>
                    {item}
                  </a>
                </Button>
              ))}
            </Flex>
          </Card.Body>
        </Card.Root>

        {/* COLORS */}

        <Section
          title="Colors"
          description="Semantic tokens, full brand/accent/slate scales, status palettes, and collaborator avatar tints from the ScholarStream screens."
        >
          <Example title="Semantic theme colors">
            <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap="3">
              {[
                ["Canvas", "bg.canvas", "App backdrop"],
                ["Panel", "bg.panel", "Cards & auth sheet"],
                ["Subtle", "bg.subtle", "Tag chips & nested rows"],
                ["Sidebar", "bg.sidebar", "Navigation rail"],
                ["Primary", "primary", "Dark CTAs & brand navy"],
                ["Accent", "accent", "Sage links & active borders"],
                ["Success", "success", "Match badges & goals"],
                ["Warning", "warning", "Pending & owner states"],
                ["Danger", "danger", "Errors & destructive states"],
                ["Information", "info", "Notices & distinct pills"],
              ].map(([label, token, usage]) => (
                <Stack
                  key={token}
                  bg="bg.panel"
                  border="1px solid"
                  borderColor="border"
                  borderRadius="card"
                  overflow="hidden"
                  gap="2"
                  pb="3"
                >
                  <Stack
                    bg={token}
                    h="56px"
                    borderBottom="1px solid"
                    borderColor="border"
                  />
                  <Stack px="3" gap="0">
                    <Text fontWeight="medium" fontSize="sm">
                      {label}
                    </Text>
                    <Code fontSize="xs" width="fit-content" variant="plain" px="0">
                      {token}
                    </Code>
                    <Text color="fg.subtle" fontSize="xs">
                      {usage}
                    </Text>
                  </Stack>
                </Stack>
              ))}
            </SimpleGrid>
          </Example>

          <Example title="Palette scales (brand, accent, slate & status)">
            <Stack gap="5">
              {[
                {
                  name: "Brand (Navy / Primary)",
                  prefix: "brand",
                  steps: [
                    ["50", "#EFF4F7"],
                    ["100", "#DFE9F0"],
                    ["200", "#C4D4E1"],
                    ["300", "#A4BDCE"],
                    ["400", "#809FB8"],
                    ["500", "#5D819D"],
                    ["600", "#426782"],
                    ["700", "#304E67"],
                    ["800", "#1D344C"],
                    ["900", "#172A3E"],
                    ["950", "#101D2C"],
                  ],
                },
                {
                  name: "Accent (Sage Green / Exploration & Match)",
                  prefix: "accent",
                  steps: [
                    ["50", "#F0F7F2"],
                    ["100", "#E3EFE7"],
                    ["200", "#C6DECE"],
                    ["300", "#A4C9B2"],
                    ["400", "#82B497"],
                    ["500", "#689E7E"],
                    ["600", "#548C72"],
                    ["700", "#3F7259"],
                    ["800", "#315A47"],
                    ["900", "#234334"],
                  ],
                },
                {
                  name: "Slate (Neutral Surfaces, Borders & Text)",
                  prefix: "slate",
                  steps: [
                    ["50", "#F8FAFC"],
                    ["100", "#EDF2F7"],
                    ["200", "#DCE4EC"],
                    ["300", "#C5D0DC"],
                    ["400", "#9AA9BA"],
                    ["500", "#718096"],
                    ["600", "#566579"],
                    ["700", "#405065"],
                    ["800", "#2E3D51"],
                    ["900", "#263548"],
                    ["950", "#182536"],
                  ],
                },
              ].map((scale) => (
                <Stack key={scale.prefix} gap="2">
                  <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                    {scale.name}
                  </Text>
                  <SimpleGrid columns={{ base: 4, sm: 6, md: 11 }} gap="2">
                    {scale.steps.map(([step, hex]) => (
                      <Stack key={step} gap="1">
                        <Stack
                          h="40px"
                          bg={`${scale.prefix}.${step}`}
                          borderRadius="control"
                          border="1px solid"
                          borderColor="border"
                        />
                        <Text fontSize="xs" fontWeight="medium" lineHeight="1.1">
                          {scale.prefix}.{step}
                        </Text>
                        <Text fontSize="2xs" color="fg.subtle" lineHeight="1.1">
                          {hex}
                        </Text>
                      </Stack>
                    ))}
                  </SimpleGrid>
                </Stack>
              ))}

              <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap="4">
                {[
                  {
                    name: "Success",
                    prefix: "success",
                    steps: [
                      ["50", "#EAF5EE"],
                      ["100", "#D4EBDD"],
                      ["500", "#39805B"],
                      ["600", "#2F6C4C"],
                      ["700", "#24583D"],
                    ],
                  },
                  {
                    name: "Warning",
                    prefix: "warning",
                    steps: [
                      ["50", "#FFF7E8"],
                      ["100", "#FCEBCB"],
                      ["500", "#B77936"],
                      ["600", "#965F28"],
                    ],
                  },
                  {
                    name: "Danger",
                    prefix: "danger",
                    steps: [
                      ["50", "#FEF0F0"],
                      ["100", "#FBDDDD"],
                      ["500", "#C45353"],
                      ["600", "#A83F3F"],
                    ],
                  },
                  {
                    name: "Info",
                    prefix: "info",
                    steps: [
                      ["50", "#EEF5FA"],
                      ["100", "#DCEAF5"],
                      ["500", "#477B9F"],
                      ["600", "#356581"],
                    ],
                  },
                ].map((status) => (
                  <Stack key={status.prefix} gap="2">
                    <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                      {status.name}
                    </Text>
                    <Flex gap="2" wrap="wrap">
                      {status.steps.map(([step, hex]) => (
                        <Stack key={step} gap="1" minW="54px">
                          <Stack
                            h="34px"
                            bg={`${status.prefix}.${step}`}
                            borderRadius="control"
                            border="1px solid"
                            borderColor="border"
                          />
                          <Text fontSize="2xs" fontWeight="medium">
                            {status.prefix}.{step}
                          </Text>
                          <Text fontSize="2xs" color="fg.subtle">
                            {hex}
                          </Text>
                        </Stack>
                      ))}
                    </Flex>
                  </Stack>
                ))}
              </SimpleGrid>
            </Stack>
          </Example>

          <Example title="Collaborator & workspace avatar tints (Shared Workspaces)">
            <Flex gap="4" wrap="wrap" align="center">
              {[
                { initials: "AC", name: "Alex Chen · Owner", bg: "warning.100", fg: "warning.600", border: "warning.500" },
                { initials: "SP", name: "Sarah Patel · Researcher", bg: "accent.100", fg: "accent.700", border: "accent.300" },
                { initials: "RS", name: "Rohit Sharma · Researcher", bg: "info.100", fg: "info.600", border: "info.500" },
                { initials: "EW", name: "Emma Wilson · Viewer", bg: "slate.100", fg: "slate.700", border: "slate.300" },
              ].map((member) => (
                <HStack
                  key={member.initials}
                  gap="2.5"
                  px="3"
                  py="2"
                  bg="bg.canvas"
                  border="1px solid"
                  borderColor="border"
                  borderRadius="card"
                >
                  <Flex
                    w="32px"
                    h="32px"
                    borderRadius="full"
                    bg={member.bg}
                    color={member.fg}
                    border="1px solid"
                    borderColor={member.border}
                    align="center"
                    justify="center"
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    {member.initials}
                  </Flex>
                  <Stack gap="0">
                    <Text fontSize="xs" fontWeight="medium">
                      {member.name}
                    </Text>
                    <Text fontSize="2xs" color="fg.subtle">
                      bg: {member.bg} · fg: {member.fg}
                    </Text>
                  </Stack>
                </HStack>
              ))}
            </Flex>
          </Example>
        </Section>

        <Separator />

        {/* BACKGROUNDS */}

        <Section
          title="Backgrounds"
          description="All bg variants used across app shells, sidebars, tinted banners, badges, and interactive states."
        >
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="4">
            {[
              {
                token: "bg.canvas",
                title: "Canvas (bg.canvas)",
                desc: "Main workspace backdrop behind cards, search results, and auth screen.",
                fg: "fg.default",
                border: "border",
              },
              {
                token: "bg.panel",
                title: "Panel (bg.panel)",
                desc: "Elevated white surface for top header, stat cards, paper cards, and forms.",
                fg: "fg.default",
                border: "border",
              },
              {
                token: "bg.subtle",
                title: "Subtle (bg.subtle)",
                desc: "Nested paper rows, filter pill tracks, topic chips, and muted icon boxes.",
                fg: "fg.default",
                border: "border.subtle",
              },
              {
                token: "bg.muted",
                title: "Muted (bg.muted)",
                desc: "Soft neutral fill for search input bars, secondary pills, and inactive tracks.",
                fg: "fg.default",
                border: "border",
              },
              {
                token: "bg.emphasized",
                title: "Emphasized (bg.emphasized)",
                desc: "Stronger neutral hover/pressed background for controls and chips.",
                fg: "fg.default",
                border: "border.emphasized",
              },
              {
                token: "bg.sidebar",
                title: "Sidebar (bg.sidebar)",
                desc: "Persistent dark navy left navigation rail and brand chrome.",
                fg: "fg.inverse",
                border: "transparent",
              },
              {
                token: "accent.50",
                title: "Exploration Tint (accent.50)",
                desc: "Soft sage surface for the Search & Discovery prompt banner and promo cards.",
                fg: "accent.900",
                border: "accent.200",
              },
              {
                token: "success.50",
                title: "Success Tint (success.50 / bg.success)",
                desc: "Match percentage pills (98% Match), saved indicators, and completed goal days.",
                fg: "success.700",
                border: "success.100",
              },
              {
                token: "info.50",
                title: "Info Tint (info.50 / bg.info)",
                desc: "Informational notices, distinct-approach comparison pills, and workspace tips.",
                fg: "info.600",
                border: "info.100",
              },
              {
                token: "warning.50",
                title: "Warning Tint (warning.50 / bg.warning)",
                desc: "Owner badges, review reminders, and caution callouts.",
                fg: "warning.600",
                border: "warning.100",
              },
              {
                token: "danger.50",
                title: "Danger Tint (danger.50 / bg.error)",
                desc: "Form validation error banner and destructive alert containers.",
                fg: "danger.600",
                border: "danger.100",
              },
              {
                token: "primary",
                title: "Primary Solid (primary)",
                desc: "High-emphasis CTA buttons (Log in, Compare Selected Papers, Create Collection).",
                fg: "fg.inverse",
                border: "transparent",
              },
            ].map((item) => (
              <Stack
                key={item.token}
                bg={item.token}
                color={item.fg}
                border="1px solid"
                borderColor={item.border}
                borderRadius="card"
                p="4"
                gap="1.5"
              >
                <Flex justify="space-between" align="center" gap="2">
                  <Text fontWeight="semibold" fontSize="sm">
                    {item.title}
                  </Text>
                  <Badge variant="outline" size="sm" bg="bg.panel" color="fg.default">
                    {item.token}
                  </Badge>
                </Flex>
                <Text fontSize="xs" opacity={0.85}>
                  {item.desc}
                </Text>
              </Stack>
            ))}
          </SimpleGrid>

          <Example title="Surface hierarchy & sidebar overlay backgrounds">
            <SimpleGrid columns={{ base: 1, lg: 3 }} gap="4">
              <Stack bg="bg.sidebar" p="4" borderRadius="card" gap="2">
                <Text fontSize="xs" color="whiteAlpha.600" fontWeight="semibold">
                  SIDEBAR OVERLAYS (bg.sidebar)
                </Text>
                <Box
                  px="3"
                  py="2"
                  borderRadius="control"
                  bg="whiteAlpha.200"
                  color="white"
                  fontSize="sm"
                  fontWeight="semibold"
                >
                  Active nav (whiteAlpha.200)
                </Box>
                <Box
                  px="3"
                  py="2"
                  borderRadius="control"
                  bg="whiteAlpha.100"
                  color="whiteAlpha.800"
                  fontSize="sm"
                >
                  Hover nav (whiteAlpha.100)
                </Box>
                <Box
                  px="3"
                  py="2"
                  borderRadius="control"
                  border="1px solid"
                  borderColor="whiteAlpha.100"
                  color="whiteAlpha.700"
                  fontSize="xs"
                >
                  User footer & divider (whiteAlpha.100)
                </Box>
              </Stack>

              <Stack
                gridColumn={{ lg: "span 2" }}
                bg="bg.canvas"
                p="4"
                borderRadius="card"
                border="1px solid"
                borderColor="border"
                gap="3"
              >
                <Text fontSize="xs" color="fg.subtle" fontWeight="semibold">
                  LAYERED WORKSPACE CANVAS (bg.canvas)
                </Text>
                <Stack
                  bg="bg.panel"
                  border="1px solid"
                  borderColor="border"
                  p="4"
                  borderRadius="card"
                  gap="3"
                >
                  <Flex justify="space-between" align="center" wrap="wrap" gap="2">
                    <Heading size="sm">Paper Card (bg.panel)</Heading>
                    <Badge bg="success.50" color="success.700" border="1px solid" borderColor="success.100">
                      98% Match (success.50)
                    </Badge>
                  </Flex>
                  <Box
                    bg="accent.50"
                    border="1px solid"
                    borderColor="accent.200"
                    p="3"
                    borderRadius="control"
                  >
                    <Text fontSize="xs" color="accent.900">
                      Exploration banner / AI prompt highlight using accent.50 + accent.200
                    </Text>
                  </Box>
                  <BoxPlaceholder />
                </Stack>
              </Stack>
            </SimpleGrid>
          </Example>
        </Section>

        <Separator />

        {/* FOREGROUNDS */}

        <Section
          title="Foregrounds"
          description="Text, icon, and link fg variants across light panels, tinted pills, and dark sidebar surfaces."
        >
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Example title="Core & semantic foreground tokens">
              <Stack gap="3">
                {[
                  {
                    token: "fg.default",
                    sample: "Good afternoon, Researcher — Primary heading & paper titles",
                    bg: "bg.canvas",
                  },
                  {
                    token: "fg.muted",
                    sample: "Patrick Lewis, Ethan Perez, Aleksandra Piktus, et al. — Authors & abstracts",
                    bg: "bg.canvas",
                  },
                  {
                    token: "fg.subtle",
                    sample: "SMALL STEPS, MEANINGFUL DISCOVERIES. — Eyebrows, breadcrumbs & timestamps",
                    bg: "bg.canvas",
                  },
                  {
                    token: "fg.inverse",
                    sample: "Log in / Compare Selected Papers — Text on primary & dark surfaces",
                    bg: "primary",
                  },
                  {
                    token: "accent",
                    sample: "Create an account · View all collections → — Interactive links & active icons",
                    bg: "bg.canvas",
                  },
                  {
                    token: "success",
                    sample: "98% Match · Saved to Collection · Shared focus: Quantum Computing",
                    bg: "success.50",
                  },
                  {
                    token: "warning",
                    sample: "Pending metadata · Owner role · Weekly goal reminder",
                    bg: "warning.50",
                  },
                  {
                    token: "danger",
                    sample: "Check highlighted fields before proceeding — Validation & error copy",
                    bg: "danger.50",
                  },
                  {
                    token: "info",
                    sample: "Distinct approach · 200M+ papers indexed · Workspace notice",
                    bg: "info.50",
                  },
                ].map((item) => (
                  <Flex
                    key={item.token}
                    justify="space-between"
                    align="center"
                    gap="3"
                    p="2.5"
                    borderRadius="control"
                    bg={item.bg}
                    border="1px solid"
                    borderColor="border.subtle"
                    wrap="wrap"
                  >
                    <Text color={item.token} fontSize="sm" fontWeight="medium" flex="1" minW="200px">
                      {item.sample}
                    </Text>
                    <Badge variant="outline" size="sm" bg="bg.panel" color="fg.default">
                      {item.token}
                    </Badge>
                  </Flex>
                ))}
              </Stack>
            </Example>

            <Example title="Typography & foreground pairing from ScholarStream UI">
              <Stack gap="4">
                <Stack
                  p="4"
                  bg="bg.canvas"
                  border="1px solid"
                  borderColor="border"
                  borderRadius="card"
                  gap="1.5"
                >
                  <Text fontSize="2xs" color="fg.subtle" letterSpacing="0.08em" fontWeight="semibold">
                    WORKSPACE / SEARCH &amp; DISCOVERY
                  </Text>
                  <Text fontSize="2xs" color="fg.subtle" letterSpacing="0.1em" textTransform="uppercase">
                    A little curiosity. Endless possibilities.
                  </Text>
                  <Heading size="xl" color="fg.default">
                    Find your next breakthrough.
                  </Heading>
                  <Text fontSize="sm" color="fg.muted">
                    Discover the research that matters. Connect ideas. Move knowledge forward.
                  </Text>
                  <HStack pt="1" gap="4">
                    <Text fontSize="xs" fontWeight="semibold" color="accent">
                      Why this matches →
                    </Text>
                    <Text fontSize="xs" fontWeight="medium" color="success">
                      ✓ Saved to Collection
                    </Text>
                    <Text fontSize="xs" color="fg.subtle">
                      13,640 citations
                    </Text>
                  </HStack>
                </Stack>

                <Stack bg="bg.sidebar" p="4" borderRadius="card" gap="2">
                  <Text fontSize="2xs" color="whiteAlpha.600" letterSpacing="0.08em" textTransform="uppercase">
                    Dark Sidebar Foreground Hierarchy
                  </Text>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.inverse">
                    ScholarStream · Active Dashboard (fg.inverse)
                  </Text>
                  <Text fontSize="sm" color="whiteAlpha.800">
                    Search &amp; Discovery · Paper Comparison (whiteAlpha.800)
                  </Text>
                  <Text fontSize="xs" color="whiteAlpha.600">
                    Demo account · Help &amp; resources (whiteAlpha.600)
                  </Text>
                </Stack>
              </Stack>
            </Example>
          </SimpleGrid>
        </Section>

        <Separator />

        {/* BORDERS */}

        <Section
          title="Borders"
          description="All border colors, widths, dashed/solid styles, radii, and elevation shadows seen in the ScholarStream mockups."
        >
          <Example title="Border colors & semantic highlights">
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="4">
              {[
                {
                  name: "Default Border (border)",
                  token: "border",
                  width: "1px",
                  style: "solid",
                  bg: "bg.panel",
                  desc: "Standard card outlines, header dividers, table cells, and inputs.",
                },
                {
                  name: "Subtle Border (border.subtle)",
                  token: "border.subtle",
                  width: "1px",
                  style: "solid",
                  bg: "bg.panel",
                  desc: "Inner paper rows, activity feed dividers, and topic chips.",
                },
                {
                  name: "Emphasized Border (border.emphasized)",
                  token: "border.emphasized",
                  width: "1px",
                  style: "solid",
                  bg: "bg.panel",
                  desc: "Hover state on search inputs, outline buttons, and filter controls.",
                },
                {
                  name: "Active Accent Border (accent)",
                  token: "accent",
                  width: "1.5px",
                  style: "solid",
                  bg: "bg.panel",
                  desc: "Selected stat cards (My Collections) and selected paper comparison cards.",
                },
                {
                  name: "Soft Accent Border (accent.200)",
                  token: "accent.200",
                  width: "1px",
                  style: "solid",
                  bg: "accent.50",
                  desc: "Research exploration banner, match badges, and shared-focus pills.",
                },
                {
                  name: "Dashed Empty / Invite Border (slate.300)",
                  token: "slate.300",
                  width: "1.5px",
                  style: "dashed",
                  bg: "bg.canvas",
                  desc: "Create a collection slot, + Invite Member button, and open goal days.",
                },
                {
                  name: "Success Border (success.500)",
                  token: "success.500",
                  width: "1px",
                  style: "solid",
                  bg: "success.50",
                  desc: "Completed weekly goal indicators and positive status outlines.",
                },
                {
                  name: "Info Border (info.500)",
                  token: "info.500",
                  width: "1px",
                  style: "solid",
                  bg: "info.50",
                  desc: "Informational alerts and researcher/workspace callout borders.",
                },
                {
                  name: "Error / Danger Border (border.error)",
                  token: "border.error",
                  width: "1px",
                  style: "solid",
                  bg: "danger.50",
                  desc: "Invalid form inputs and error alert containers.",
                },
              ].map((b) => (
                <Stack
                  key={b.name}
                  p="4"
                  bg={b.bg}
                  borderWidth={b.width}
                  borderStyle={b.style}
                  borderColor={b.token}
                  borderRadius="card"
                  gap="1.5"
                >
                  <Flex justify="space-between" align="center" gap="2" wrap="wrap">
                    <Text fontWeight="semibold" fontSize="sm">
                      {b.name}
                    </Text>
                    <Code fontSize="2xs">{`${b.width} ${b.style} ${b.token}`}</Code>
                  </Flex>
                  <Text fontSize="xs" color="fg.muted">
                    {b.desc}
                  </Text>
                </Stack>
              ))}
            </SimpleGrid>
          </Example>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Example title="Border radii tokens">
              <SimpleGrid columns={{ base: 2, sm: 4 }} gap="3">
                {[
                  { token: "control", px: "6px", usage: "Inputs, buttons, pills" },
                  { token: "card", px: "9px", usage: "Stat & paper cards" },
                  { token: "panel", px: "12px", usage: "Auth card & tables" },
                  { token: "full", px: "9999px", usage: "Avatars & goal dots" },
                ].map((r) => (
                  <Stack
                    key={r.token}
                    p="3"
                    bg="bg.canvas"
                    border="1px solid"
                    borderColor="border"
                    borderRadius={r.token}
                    align="center"
                    textAlign="center"
                    gap="1"
                  >
                    <Text fontSize="sm" fontWeight="semibold">
                      {r.token}
                    </Text>
                    <Code fontSize="xs">{r.px}</Code>
                    <Text fontSize="2xs" color="fg.subtle">
                      {r.usage}
                    </Text>
                  </Stack>
                ))}
              </SimpleGrid>
            </Example>

            <Example title="Elevation & directional dividers">
              <Stack gap="3">
                <SimpleGrid columns={{ base: 1, sm: 3 }} gap="3">
                  <Stack
                    p="3"
                    bg="bg.panel"
                    border="1px solid"
                    borderColor="border"
                    borderRadius="card"
                    boxShadow="none"
                  >
                    <Text fontSize="xs" fontWeight="semibold">Flat / Outline</Text>
                    <Code fontSize="2xs">{'boxShadow="none"'}</Code>
                  </Stack>
                  <Stack
                    p="3"
                    bg="bg.panel"
                    border="1px solid"
                    borderColor="border"
                    borderRadius="card"
                    boxShadow="card"
                  >
                    <Text fontSize="xs" fontWeight="semibold">Card Shadow</Text>
                    <Code fontSize="2xs">{'boxShadow="card"'}</Code>
                  </Stack>
                  <Stack
                    p="3"
                    bg="bg.panel"
                    border="1px solid"
                    borderColor="border"
                    borderRadius="panel"
                    boxShadow="elevated"
                  >
                    <Text fontSize="xs" fontWeight="semibold">Elevated Shadow</Text>
                    <Code fontSize="2xs">{'boxShadow="elevated"'}</Code>
                  </Stack>
                </SimpleGrid>

                <Flex
                  justify="space-between"
                  align="center"
                  p="3"
                  bg="bg.panel"
                  borderTop="1px solid"
                  borderBottom="1px solid"
                  borderColor="border"
                >
                  <Text fontSize="xs" color="fg.muted">
                    Directional bar divider (borderTop / borderBottom used in topbar, comparison sticky bar &amp; table rows)
                  </Text>
                  <Badge variant="outline" size="sm">1px border</Badge>
                </Flex>
              </Stack>
            </Example>
          </SimpleGrid>
        </Section>

        <Separator />

        {/* TYPOGRAPHY */}

        <Section
          title="Typography"
          description="Chakra heading levels, text sizes and text treatments."
        >
          <Example title="Headings">
            <Stack gap="3">
              <Heading size="4xl">Display heading</Heading>
              <Heading size="3xl">Heading 1</Heading>
              <Heading size="2xl">Heading 2</Heading>
              <Heading size="xl">Heading 3</Heading>
              <Heading size="lg">Heading 4</Heading>
              <Heading size="md">Heading 5</Heading>
              <Heading size="sm">Heading 6</Heading>
            </Stack>
          </Example>

          <Example title="Text variants">
            <Stack gap="3">
              <Text fontSize="lg">
                Large body text for introductions and summaries.
              </Text>
              <Text fontSize="md">
                Regular body text for application content.
              </Text>
              <Text fontSize="sm">
                Small text for descriptions and metadata.
              </Text>
              <Text fontSize="xs" color="fg.muted">
                Extra small text for labels and timestamps.
              </Text>
              <Text fontWeight="bold">Bold text</Text>
              <Text color="fg.muted">Muted text</Text>
              <Text textDecoration="underline">Underlined text</Text>
              <Code>const research = "ScholarStream";</Code>
              <Link color="accent" href="#">
                Example link
              </Link>
            </Stack>
          </Example>
        </Section>

        <Separator />

        {/* BUTTONS */}

        <Section
          title="Buttons"
          description="Default Chakra button variants, sizes and states."
        >
          <Example title="Variants">
            <Flex gap="3" wrap="wrap">
              <Button variant="solid">Solid</Button>
              <Button variant="subtle">Subtle</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="plain">Plain</Button>
            </Flex>
          </Example>

          <Example title="Sizes">
            <HStack align="center" wrap="wrap">
              <Button size="2xs">2XS</Button>
              <Button size="xs">XS</Button>
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="xl">XL</Button>
            </HStack>
          </Example>

          <Example title="States and colors">
            <Flex gap="3" wrap="wrap">
              <Button>Enabled</Button>
              <Button disabled>Disabled</Button>
              <Button loading>Loading</Button>
              <Button colorPalette="green">Green</Button>
              <Button colorPalette="red">Red</Button>
              <Button colorPalette="blue">Blue</Button>
            </Flex>
          </Example>

          <Example title="Icon buttons">
            <HStack>
              <IconButton aria-label="Close">
                <CloseButton />
              </IconButton>
              <IconButton aria-label="Search">
                Search
              </IconButton>
            </HStack>
          </Example>
        </Section>

        <Separator />

        {/* FORMS */}

        <Section
          title="Forms"
          description="Inputs, fields, selection controls and sliders."
        >
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Example title="Text inputs">
              <Stack gap="3">
                <Field.Root>
                  <Field.Label>Email address</Field.Label>
                  <Input placeholder="researcher@example.com" />
                  <Field.HelperText>
                    Enter your registered email.
                  </Field.HelperText>
                </Field.Root>

                <Field.Root>
                  <Field.Label>Disabled input</Field.Label>
                  <Input placeholder="Unavailable" disabled />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Invalid input</Field.Label>
                  <Input placeholder="Invalid value" aria-invalid="true" />
                  <Field.ErrorText>
                    This field contains an error.
                  </Field.ErrorText>
                </Field.Root>
              </Stack>
            </Example>

            <Example title="Textarea and select">
              <Stack gap="3">
                <Field.Root>
                  <Field.Label>Research description</Field.Label>
                  <Textarea
                    placeholder="Describe your research..."
                    rows={4}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Research category</Field.Label>
                  <NativeSelect.Root>
                    <NativeSelect.Field>
                      <option value="">Select category</option>
                      <option value="ml">Machine Learning</option>
                      <option value="nlp">Natural Language Processing</option>
                      <option value="quantum">Quantum Computing</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
              </Stack>
            </Example>

            <Example title="Checkboxes">
              <Stack gap="3">
                <Checkbox.Root defaultChecked>
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    Save paper to collection
                  </Checkbox.Label>
                </Checkbox.Root>

                <Checkbox.Root>
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    Share with workspace
                  </Checkbox.Label>
                </Checkbox.Root>

                <Checkbox.Root disabled>
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    Disabled option
                  </Checkbox.Label>
                </Checkbox.Root>
              </Stack>
            </Example>

            <Example title="Radio groups">
              <RadioGroup.Root defaultValue="relevance">
                <Stack gap="3">
                  {[
                    ["relevance", "Relevance"],
                    ["date", "Publication date"],
                    ["citations", "Citation count"],
                  ].map(([value, label]) => (
                    <RadioGroup.Item key={value} value={value}>
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemIndicator />
                      <RadioGroup.ItemText>
                        {label}
                      </RadioGroup.ItemText>
                    </RadioGroup.Item>
                  ))}
                </Stack>
              </RadioGroup.Root>
            </Example>

            <Example title="Switches">
              <Stack gap="3">
                <Switch.Root defaultChecked>
                  <Switch.HiddenInput />
                  <Switch.Control />
                  <Switch.Label>Enable notifications</Switch.Label>
                </Switch.Root>

                <Switch.Root>
                  <Switch.HiddenInput />
                  <Switch.Control />
                  <Switch.Label>Public collection</Switch.Label>
                </Switch.Root>
              </Stack>
            </Example>

            <Example title="Slider">
              <Slider.Root defaultValue={[60]} max={100}>
                <Slider.Label>Relevance threshold</Slider.Label>
                <Slider.Control>
                  <Slider.Track>
                    <Slider.Range />
                  </Slider.Track>
                  <Slider.Thumb index={0}>
                    <Slider.HiddenInput />
                  </Slider.Thumb>
                </Slider.Control>
              </Slider.Root>
            </Example>
          </SimpleGrid>
        </Section>

        <Separator />

        {/* FEEDBACK */}

        <Section
          title="Feedback"
          description="Alerts, badges, progress, loading indicators and skeletons."
        >
          <Example title="Alerts">
            <Stack gap="3">
              <Alert.Root status="info">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>Information</Alert.Title>
                  <Alert.Description>
                    Your research workspace is up to date.
                  </Alert.Description>
                </Alert.Content>
              </Alert.Root>

              <Alert.Root status="success">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>Success</Alert.Title>
                  <Alert.Description>
                    Your paper has been saved successfully.
                  </Alert.Description>
                </Alert.Content>
              </Alert.Root>

              <Alert.Root status="warning">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>Warning</Alert.Title>
                  <Alert.Description>
                    Some metadata is missing.
                  </Alert.Description>
                </Alert.Content>
              </Alert.Root>

              <Alert.Root status="error">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>Error</Alert.Title>
                  <Alert.Description>
                    Unable to complete the request.
                  </Alert.Description>
                </Alert.Content>
              </Alert.Root>
            </Stack>
          </Example>

          <Example title="Badges">
            <Flex gap="3" wrap="wrap">
              <Badge>Default</Badge>
              <Badge variant="solid">Solid</Badge>
              <Badge variant="subtle">Subtle</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge colorPalette="green">Success</Badge>
              <Badge colorPalette="orange">Pending</Badge>
              <Badge colorPalette="red">Error</Badge>
              <Badge colorPalette="blue">Information</Badge>
            </Flex>
          </Example>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Example title="Progress">
              <Stack gap="4">
                <Progress.Root value={25}>
                  <Progress.Label>25% complete</Progress.Label>
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>

                <Progress.Root value={60} colorPalette="green">
                  <Progress.Label>60% complete</Progress.Label>
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>

                <Progress.Root value={90} colorPalette="blue">
                  <Progress.Label>90% complete</Progress.Label>
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>
              </Stack>
            </Example>

            <Example title="Loading states">
              <HStack gap="6">
                <Stack align="center">
                  <Spinner size="sm" />
                  <Text fontSize="xs" color="fg.muted">Small</Text>
                </Stack>
                <Stack align="center">
                  <Spinner size="md" color="accent" />
                  <Text fontSize="xs" color="fg.muted">Medium</Text>
                </Stack>
                <Stack align="center">
                  <Spinner size="xl" />
                  <Text fontSize="xs" color="fg.muted">Large</Text>
                </Stack>
              </HStack>
              <Separator />
              <Stack gap="2">
                <Skeleton height="16px" width="60%" />
                <Skeleton height="12px" />
                <Skeleton height="12px" width="80%" />
              </Stack>
            </Example>
          </SimpleGrid>
        </Section>

        <Separator />

        {/* DATA DISPLAY */}

        <Section
          title="Data Display"
          description="Cards, avatars, tables and accordions."
        >
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Example title="Avatars">
              <HStack gap="4">
                <Avatar.Root size="xs">
                  <Avatar.Fallback name="John Smith" />
                </Avatar.Root>
                <Avatar.Root size="sm">
                  <Avatar.Fallback name="Jane Doe" />
                </Avatar.Root>
                <Avatar.Root size="md">
                  <Avatar.Fallback name="Alex Morgan" />
                </Avatar.Root>
                <Avatar.Root size="lg">
                  <Avatar.Fallback name="Researcher" />
                </Avatar.Root>
                <Avatar.Root size="xl">
                  <Avatar.Fallback name="Scholar" />
                </Avatar.Root>
              </HStack>
              <AvatarGroup>
                <Avatar.Root>
                  <Avatar.Fallback name="John" />
                </Avatar.Root>
                <Avatar.Root>
                  <Avatar.Fallback name="Jane" />
                </Avatar.Root>
                <Avatar.Root>
                  <Avatar.Fallback name="Alex" />
                </Avatar.Root>
              </AvatarGroup>
            </Example>

            <Example title="Cards">
              <Card.Root variant="outline">
                <Card.Header>
                  <Heading size="md">Saved papers</Heading>
                </Card.Header>
                <Card.Body>
                  <Heading size="2xl">128</Heading>
                  <Text color="fg.muted" fontSize="sm">
                    Papers in your research library.
                  </Text>
                </Card.Body>
                <Card.Footer>
                  <Button size="sm">View collection</Button>
                </Card.Footer>
              </Card.Root>
            </Example>
          </SimpleGrid>

          <Example title="Table">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Paper</Table.ColumnHeader>
                  <Table.ColumnHeader>Year</Table.ColumnHeader>
                  <Table.ColumnHeader>Relevance</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {[
                  ["RAG for NLP", "2020", "96%", "Saved"],
                  ["Large Language Models", "2024", "87%", "Reviewed"],
                  ["Quantum Computing", "2023", "82%", "Pending"],
                ].map(([paper, year, match, status]) => (
                  <Table.Row key={paper}>
                    <Table.Cell fontWeight="medium">{paper}</Table.Cell>
                    <Table.Cell>{year}</Table.Cell>
                    <Table.Cell>{match}</Table.Cell>
                    <Table.Cell>
                      <Badge variant="subtle">{status}</Badge>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Example>

          <Example title="Accordion">
            <Accordion.Root collapsible>
              <Accordion.Item value="abstract">
                <Accordion.ItemTrigger>
                  <Text fontWeight="medium">Abstract</Text>
                  <Accordion.ItemIndicator />
                </Accordion.ItemTrigger>
                <Accordion.ItemContent>
                  <Accordion.ItemBody>
                    An example abstract describing the research
                    problem, methodology and findings.
                  </Accordion.ItemBody>
                </Accordion.ItemContent>
              </Accordion.Item>

              <Accordion.Item value="methodology">
                <Accordion.ItemTrigger>
                  <Text fontWeight="medium">Methodology</Text>
                  <Accordion.ItemIndicator />
                </Accordion.ItemTrigger>
                <Accordion.ItemContent>
                  <Accordion.ItemBody>
                    An example methodology section.
                  </Accordion.ItemBody>
                </Accordion.ItemContent>
              </Accordion.Item>
            </Accordion.Root>
          </Example>
        </Section>

        <Separator />

        {/* NAVIGATION */}

        <Section
          title="Navigation"
          description="Tabs, breadcrumbs and menus."
        >
          <Example title="Tabs">
            <Tabs.Root defaultValue="overview">
              <Tabs.List>
                <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
                <Tabs.Trigger value="papers">Papers</Tabs.Trigger>
                <Tabs.Trigger value="activity">Activity</Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="overview">
                <Text fontSize="sm" color="fg.muted" py="4">
                  Workspace overview content.
                </Text>
              </Tabs.Content>
              <Tabs.Content value="papers">
                <Text fontSize="sm" color="fg.muted" py="4">
                  Research papers content.
                </Text>
              </Tabs.Content>
              <Tabs.Content value="activity">
                <Text fontSize="sm" color="fg.muted" py="4">
                  Recent activity content.
                </Text>
              </Tabs.Content>
            </Tabs.Root>
          </Example>

          <Example title="Breadcrumbs">
            <Breadcrumb.Root>
              <Breadcrumb.List>
                <Breadcrumb.Item>
                  <Breadcrumb.Link href="#">Home</Breadcrumb.Link>
                </Breadcrumb.Item>
                <Breadcrumb.Separator />
                <Breadcrumb.Item>
                  <Breadcrumb.Link href="#">Collections</Breadcrumb.Link>
                </Breadcrumb.Item>
                <Breadcrumb.Separator />
                <Breadcrumb.Item>
                  <Breadcrumb.CurrentLink>
                    Machine Learning
                  </Breadcrumb.CurrentLink>
                </Breadcrumb.Item>
              </Breadcrumb.List>
            </Breadcrumb.Root>
          </Example>

          <Example title="Menu">
            <Menu.Root>
              <Menu.Trigger asChild>
                <Button variant="outline">
                  Open menu
                </Button>
              </Menu.Trigger>
              <Menu.Positioner>
                <Menu.Content>
                  <Menu.Item value="view">View details</Menu.Item>
                  <Menu.Item value="edit">Edit collection</Menu.Item>
                  <Menu.Item value="duplicate">Duplicate</Menu.Item>
                  <Menu.Separator />
                  <Menu.Item value="delete" color="fg.error">
                    Delete
                  </Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Menu.Root>
          </Example>
        </Section>

        <Separator />

        {/* LAYOUT */}

        <Section
          title="Layout"
          description="Layout primitives for composing application interfaces."
        >
          <Example title="Flex">
            <Flex gap="3" wrap="wrap">
              <Card.Root flex="1" minW="120px">
                <Card.Body>
                  <Text fontWeight="medium">Flex item 1</Text>
                </Card.Body>
              </Card.Root>
              <Card.Root flex="1" minW="120px">
                <Card.Body>
                  <Text fontWeight="medium">Flex item 2</Text>
                </Card.Body>
              </Card.Root>
              <Card.Root flex="1" minW="120px">
                <Card.Body>
                  <Text fontWeight="medium">Flex item 3</Text>
                </Card.Body>
              </Card.Root>
            </Flex>
          </Example>

          <Example title="Grid">
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="3">
              {["Grid item 1", "Grid item 2", "Grid item 3"].map((item) => (
                <Card.Root key={item}>
                  <Card.Body>
                    <Text fontWeight="medium">{item}</Text>
                  </Card.Body>
                </Card.Root>
              ))}
            </SimpleGrid>
          </Example>

          <Example title="Separators">
            <Stack gap="3">
              <Text>Content above</Text>
              <Separator />
              <Text>Content below</Text>
            </Stack>
          </Example>
        </Section>

        <Separator />

        {/* FOOTER */}

        <Flex justify="space-between" align="center" wrap="wrap" gap="3">
          <Stack gap="0">
            <Text fontWeight="semibold">ScholarStream</Text>
            <Text color="fg.muted" fontSize="xs">
              Component reference page
            </Text>
          </Stack>
          <Badge colorPalette="green">Using existing theme</Badge>
        </Flex>
      </Stack>
    </Container>
  );
}

function BoxPlaceholder() {
  return (
    <Stack bg="bg.subtle" p="3" borderRadius="md">
      <Text fontSize="xs" color="fg.muted">
        Nested surface using bg.subtle
      </Text>
    </Stack>
  );
}
