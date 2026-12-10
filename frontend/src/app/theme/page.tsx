
import { ColorModeButton } from "@/components/ui/color-mode";
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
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
          description="Semantic tokens from the existing application theme."
        >
          <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap="3">
            {[
              ["Canvas", "bg.canvas"],
              ["Panel", "bg.panel"],
              ["Subtle", "bg.subtle"],
              ["Sidebar", "bg.sidebar"],
              ["Primary", "primary"],
              ["Accent", "accent"],
              ["Success", "success"],
              ["Warning", "warning"],
              ["Danger", "danger"],
              ["Information", "info"],
            ].map(([label, token]) => (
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
                  h="65px"
                  borderBottom="1px solid"
                  borderColor="border"
                />
                <Stack px="3" gap="0">
                  <Text fontWeight="medium" fontSize="sm">
                    {label}
                  </Text>
                  <Text color="fg.muted" fontSize="xs">
                    {token}
                  </Text>
                </Stack>
              </Stack>
            ))}
          </SimpleGrid>

          <Example title="Surface hierarchy">
            <Stack
              bg="bg.canvas"
              p="4"
              borderRadius="md"
              gap="3"
            >
              <Text fontSize="xs" color="fg.muted">
                APPLICATION CANVAS
              </Text>
              <Stack
                bg="bg.panel"
                border="1px solid"
                borderColor="border"
                p="4"
                borderRadius="card"
                gap="2"
              >
                <Heading size="md">Panel surface</Heading>
                <Text color="fg.muted" fontSize="sm">
                  A typical card or content container.
                </Text>
                <BoxPlaceholder />
              </Stack>
            </Stack>
          </Example>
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
