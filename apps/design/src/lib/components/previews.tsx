"use client";

/**
 * One live specimen per documented component, for the `/components` index.
 *
 * Every entry in `COMPONENTS` (`src/lib/components/registry.ts`) has a real
 * `@nebutra/ui` specimen here so zero cards render a missing-specimen fallback.
 */

import { CheckCircle, ChevronDown, Cloud, Inbox, Plus } from "@nebutra/icons";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@nebutra/ui/layout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertContent,
  AlertDescription,
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertIcon,
  AlertTitle,
  AnimateIn,
  AspectRatio,
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Calendar,
  Card,
  Checkbox,
  CheckboxGroup,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ColorPickerPopover,
  Combobox,
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  CopyButton,
  DataList,
  type DataListColumn,
  DatePicker,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Dropzone,
  Field,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  Kbd,
  Label,
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
  MultipleSelector,
  type MultipleSelectorOption,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NumberField,
  navigationMenuTriggerStyle,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Progress,
  ProgressStepper,
  RadioGroup,
  RadioGroupCard,
  RadioGroupCardItem,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Scroller,
  Select,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SkeletonText,
  Slider,
  Spinner,
  SplitButton,
  StatusDot,
  Switch,
  Table,
  Tabs,
  Textarea,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import * as React from "react";

const REGIONS = [
  { value: "iad1", label: "Washington, D.C." },
  { value: "sfo1", label: "San Francisco" },
  { value: "fra1", label: "Frankfurt" },
];

const FRAMEWORK_OPTIONS: MultipleSelectorOption[] = [
  { value: "react", label: "React" },
  { value: "next", label: "Next.js" },
  { value: "vue", label: "Vue" },
];

const SELECTED_FRAMEWORKS: MultipleSelectorOption[] = [
  { value: "react", label: "React" },
  { value: "next", label: "Next.js" },
];

interface MiniDeployRow {
  id: string;
  service: string;
  latency: string;
}

const MINI_DEPLOY_ROWS: MiniDeployRow[] = [
  { id: "r1", service: "sailor-web", latency: "38 ms" },
  { id: "r2", service: "gateway", latency: "19 ms" },
];

const MINI_DEPLOY_COLUMNS: DataListColumn<MiniDeployRow>[] = [
  { id: "service", header: "Service", cell: (row) => row.service },
  { id: "latency", header: "p95", align: "end", numeric: true, cell: (row) => row.latency },
];

const CALENDAR_MONTH = new Date(2026, 9, 1);
const CALENDAR_SELECTED = new Date(2026, 9, 14);

const FACE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
       <rect width="64" height="64" fill="#1f2937"/>
       <circle cx="32" cy="24" r="11" fill="#9ca3af"/>
       <path d="M8 64c0-13.3 10.7-24 24-24s24 10.7 24 24z" fill="#9ca3af"/>
     </svg>`,
  );

/* ── stateful specimen wrappers ────────────────────────────────────────── */

function TabsPreview() {
  const [selected, setSelected] = React.useState("overview");
  return (
    <Tabs
      aria-label="Views"
      selected={selected}
      setSelected={setSelected}
      size="sm"
      tabs={[
        { title: "Overview", value: "overview" },
        { title: "Logs", value: "logs" },
      ]}
    />
  );
}

function TogglePreview() {
  const [checked, setChecked] = React.useState(true);
  return (
    <Toggle checked={checked} onChange={setChecked}>
      Auto-deploy
    </Toggle>
  );
}

function SwitchPreview() {
  const [value, setValue] = React.useState("preview");
  return (
    <Switch name="preview-switch" onValueChange={setValue} size="small" value={value}>
      <Switch.Control label="Source" value="source" />
      <Switch.Control label="Preview" value="preview" />
    </Switch>
  );
}

function SliderPreview() {
  const [value, setValue] = React.useState([48]);
  return (
    <div className="w-full">
      <Slider max={96} min={8} onValueChange={setValue} step={4} value={value} />
    </div>
  );
}

function NumberFieldPreview() {
  const [value, setValue] = React.useState<number | null>(4);
  return (
    <div className="w-full max-w-[11rem]">
      <NumberField
        id="preview-replicas"
        label="Replicas"
        max={16}
        min={1}
        onValueChange={setValue}
        value={value}
      />
    </div>
  );
}

function DatePickerPreview() {
  const [value, setValue] = React.useState("2026-10-24");
  return (
    <div className="w-full max-w-[12rem]">
      <DatePicker id="preview-date" onValueChange={setValue} value={value} />
    </div>
  );
}

function OtpPreview() {
  const [value, setValue] = React.useState("4829");
  return (
    <InputOTP aria-label="Verification code" maxLength={4} onValueChange={setValue} value={value}>
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={2} />
        <InputOTPSlot index={3} />
      </InputOTPGroup>
    </InputOTP>
  );
}

/* ── the map ───────────────────────────────────────────────────────────── */

export const PREVIEWS: Record<string, React.ReactNode> = {
  badge: (
    <div className="flex flex-wrap gap-1.5">
      <Badge>default</Badge>
      <Badge variant="success">success</Badge>
      <Badge variant="destructive">failed</Badge>
    </div>
  ),
  button: (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm">Deploy</Button>
      <Button size="sm" variant="secondary">
        Logs
      </Button>
      <Button size="sm" variant="ghost">
        Cancel
      </Button>
    </div>
  ),
  input: (
    <div className="w-full">
      <Input placeholder="branch or commit" />
    </div>
  ),
  textarea: (
    <div className="w-full">
      <Textarea className="resize-none" placeholder="Release notes…" rows={2} />
    </div>
  ),
  label: <Label htmlFor="preview-label">Deployment region</Label>,
  field: (
    <div className="w-full">
      <Field htmlFor="preview-field" label="Email">
        <Input id="preview-field" placeholder="you@example.com" type="email" />
      </Field>
    </div>
  ),
  select: (
    <div className="w-full">
      <Select options={REGIONS} placeholder="Choose a region" />
    </div>
  ),
  combobox: <Combobox options={REGIONS} placeholder="Select a region" width={220} />,
  checkbox: (
    <CheckboxGroup label="Notifications">
      <Checkbox defaultChecked>Deploy failed</Checkbox>
      <Checkbox>Deploy succeeded</Checkbox>
    </CheckboxGroup>
  ),
  "checkbox-group": (
    <CheckboxGroup label="Scopes" orientation="horizontal">
      <Checkbox defaultChecked>Read</Checkbox>
      <Checkbox defaultChecked>Write</Checkbox>
    </CheckboxGroup>
  ),
  "radio-group": (
    <RadioGroup defaultValue="iad1" label="Region">
      <RadioGroup.Item value="iad1">Washington, D.C.</RadioGroup.Item>
      <RadioGroup.Item value="sfo1">San Francisco</RadioGroup.Item>
    </RadioGroup>
  ),
  "radio-group-card": (
    <RadioGroupCard aria-label="Plan" className="grid-cols-2 gap-2" defaultValue="team">
      <RadioGroupCardItem className="px-3 py-2" value="starter">
        <span className="font-medium text-foreground text-xs">Starter</span>
      </RadioGroupCardItem>
      <RadioGroupCardItem className="px-3 py-2" value="team">
        <span className="font-medium text-foreground text-xs">Team</span>
      </RadioGroupCardItem>
    </RadioGroupCard>
  ),
  toggle: <TogglePreview />,
  "toggle-group": (
    <ToggleGroup aria-label="Alignment" defaultValue="center" size="sm" type="single">
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center">Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  ),
  switch: <SwitchPreview />,
  slider: <SliderPreview />,
  "number-field": <NumberFieldPreview />,
  "date-picker": <DatePickerPreview />,
  calendar: (
    <div className="max-h-28 overflow-hidden rounded-md border border-hairline bg-background">
      <div className="origin-top scale-[0.58]">
        <Calendar defaultMonth={CALENDAR_MONTH} mode="single" selected={CALENDAR_SELECTED} />
      </div>
    </div>
  ),
  "color-picker": <ColorPickerPopover defaultValue="#2563eb" />,
  "input-otp": <OtpPreview />,
  "multiple-selector": (
    <div className="w-full">
      <MultipleSelector
        defaultOptions={FRAMEWORK_OPTIONS}
        placeholder="Add stack…"
        value={SELECTED_FRAMEWORKS}
      />
    </div>
  ),
  dropzone: (
    <div className="w-full">
      <Dropzone accept="image/*" label="Drop asset or browse" onFiles={() => {}} size="sm" />
    </div>
  ),
  tabs: <TabsPreview />,
  progress: (
    <div className="w-full">
      <Progress value={72} />
    </div>
  ),
  "status-dot": (
    <div className="flex flex-col gap-1.5">
      <StatusDot label state="READY" />
      <StatusDot label state="BUILDING" />
      <StatusDot label state="ERROR" />
    </div>
  ),
  spinner: <Spinner label="Loading" />,
  skeleton: (
    <div className="w-full">
      <SkeletonText isLoaded={false} lines={3} />
    </div>
  ),
  avatar: (
    <div className="flex items-center gap-2">
      <Avatar size="sm" src={FACE} title="Ada" />
      <Avatar size="md" src={FACE} title="Ada" />
      <Avatar size="lg" src={FACE} title="Ada" />
    </div>
  ),
  kbd: (
    <div className="flex items-center gap-1.5">
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </div>
  ),
  separator: (
    <div className="flex w-full flex-col gap-2 text-muted-foreground text-xs">
      <span>Production</span>
      <Separator />
      <span>Preview</span>
    </div>
  ),
  alert: (
    <Alert variant="info">
      <AlertIcon>
        <Cloud />
      </AlertIcon>
      <AlertContent>
        <AlertTitle>Build cache restored</AlertTitle>
        <AlertDescription>Reused 412 modules from the previous deployment.</AlertDescription>
      </AlertContent>
    </Alert>
  ),
  toast: (
    <div className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] border border-hairline bg-popover px-3 py-2 text-popover-foreground shadow-ambient-sm">
      <CheckCircle aria-hidden className="size-4 shrink-0 text-success-strong" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-foreground text-xs">Deployment promoted</span>
        <span className="truncate text-2xs text-muted-foreground">sailor-web · 2s ago</span>
      </div>
    </div>
  ),
  tooltip: (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="sm" variant="outline">
          Hover me
        </Button>
      </TooltipTrigger>
      <TooltipContent>Add this project to your library.</TooltipContent>
    </Tooltip>
  ),
  "hover-card": (
    <HoverCard>
      <HoverCardTrigger asChild>
        <Button size="sm" variant="outline">
          @acme-web
        </Button>
      </HoverCardTrigger>
      <HoverCardContent>
        <p className="m-0 font-medium text-xs">acme-web</p>
      </HoverCardContent>
    </HoverCard>
  ),
  popover: (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="secondary">
          Open popover
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-4 text-sm">
        Anchored surface. Dismisses on outside click and Escape.
      </PopoverContent>
    </Popover>
  ),
  "dropdown-menu": (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="secondary">
          Open menu
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem>Redeploy</DropdownMenuItem>
        <DropdownMenuItem>View logs</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  "context-menu": (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] border border-dashed border-hairline px-3 text-muted-foreground text-xs">
        Right-click region
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Inspect deployment</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  menubar: (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>New deployment</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Copy ID</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Logs</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  "navigation-menu": (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink className={navigationMenuTriggerStyle()} href="#docs">
            Docs
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink className={navigationMenuTriggerStyle()} href="#tokens">
            Tokens
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  breadcrumb: (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>sailor-web</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  pagination: (
    <div className="w-full scale-90">
      <Pagination
        next={{ title: "Theming", href: "#theming" }}
        previous={{ title: "Install", href: "#install" }}
      />
    </div>
  ),
  stepper: (
    <div className="w-full">
      <ProgressStepper currentStep={1} labels={["Account", "Workspace", "Review"]} totalSteps={3} />
    </div>
  ),
  accordion: (
    <div className="w-full">
      <Accordion defaultValue={["cache"]}>
        <AccordionItem value="cache">
          <AccordionTrigger size="small">Build cache</AccordionTrigger>
          <AccordionContent size="small">Reused 412 cached modules.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
  collapsible: (
    <Collapsible
      className="w-full rounded-[var(--radius-md)] border border-hairline px-3 py-2"
      defaultOpen
    >
      <CollapsibleTrigger asChild>
        <Button className="w-full justify-between px-0" size="tiny" variant="ghost">
          <span>3 packages</span>
          <ChevronDown aria-hidden className="size-3.5" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1 font-mono text-2xs text-muted-foreground">
        @nebutra/ui · @nebutra/tokens
      </CollapsibleContent>
    </Collapsible>
  ),
  command: (
    <div className="w-full overflow-hidden rounded-[var(--radius-md)] border border-hairline">
      <Command>
        <CommandInput placeholder="Type a command…" />
        <CommandList className="max-h-16">
          <CommandGroup>
            <CommandItem>Promote deployment</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  ),
  dialog: (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Delete workspace
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete workspace</DialogTitle>
      </DialogContent>
    </Dialog>
  ),
  "alert-dialog": (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Revoke token
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke production token?</AlertDialogTitle>
        </AlertDialogHeader>
      </AlertDialogContent>
    </AlertDialog>
  ),
  sheet: (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          Inspect row
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Deployment details</SheetTitle>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
  drawer: (
    <Drawer>
      <DrawerTrigger asChild>
        <Button size="sm" variant="outline">
          Open drawer
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Mobile actions</DrawerTitle>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  ),
  table: (
    <div className="w-full">
      <Table>
        <Table.Header>
          <Table.Row>
            <Table.Head>Region</Table.Head>
            <Table.Head numeric>p95</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell>Frankfurt</Table.Cell>
            <Table.Cell numeric>184 ms</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell>Tokyo</Table.Cell>
            <Table.Cell numeric>402 ms</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    </div>
  ),
  "data-list": (
    <div className="w-full">
      <DataList
        columns={MINI_DEPLOY_COLUMNS}
        getRowKey={(row) => row.id}
        label="Deployments"
        rows={MINI_DEPLOY_ROWS}
      />
    </div>
  ),
  card: (
    <div className="w-full">
      <Card padding="sm" variant="elevated">
        <Card.Header>
          <Card.Title>sailor-web</Card.Title>
        </Card.Header>
        <Card.Body>
          <Card.Description>Compound surface with header, body and footer.</Card.Description>
        </Card.Body>
      </Card>
    </div>
  ),
  "aspect-ratio": (
    <div className="w-36 overflow-hidden rounded-[var(--radius-md)] border border-hairline">
      <AspectRatio ratio={16 / 9}>
        <div className="flex h-full w-full items-center justify-center bg-muted font-mono text-muted-foreground text-xs">
          16 : 9
        </div>
      </AspectRatio>
    </div>
  ),
  resizable: (
    <ResizablePanelGroup className="h-16 w-full rounded-[var(--radius-md)] border border-hairline">
      <ResizablePanel defaultSize="40%" id="preview-nav" minSize="25%">
        <div className="flex h-full items-center justify-center bg-muted/40 text-muted-foreground text-xs">
          Rail
        </div>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize" withHandle />
      <ResizablePanel defaultSize="60%" id="preview-main">
        <div className="flex h-full items-center justify-center text-foreground text-xs">
          Canvas
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  scroller: (
    <div className="w-full">
      <Scroller className="flex gap-2">
        {["Queued", "Building", "Checks", "Promoted"].map((step) => (
          <span
            className="shrink-0 rounded-[var(--radius-sm)] border border-hairline bg-muted px-2.5 py-1 text-muted-foreground text-xs"
            key={step}
          >
            {step}
          </span>
        ))}
      </Scroller>
    </div>
  ),
  "copy-button": (
    <CopyButton
      label="Copy command"
      showToast={false}
      size="sm"
      value="pnpm add @nebutra/ui"
      variant="outline"
    />
  ),
  "split-button": (
    <SplitButton
      buttonProps={{ size: "sm" }}
      menuButtonLabel="More deploy options"
      menuItems={<SplitButton.MenuItem title="Deploy preview" />}
    >
      Deploy
    </SplitButton>
  ),
  "animate-in": (
    <AnimateIn preset="emerge">
      <div className="rounded-panel bg-muted px-3 py-2 text-muted-foreground text-sm">
        The only sanctioned entrance
      </div>
    </AnimateIn>
  ),
  "page-header": (
    <div className="w-full">
      <PageHeader
        actions={
          <Button prefix={<Plus />} size="sm">
            Invite
          </Button>
        }
        description="Who can access this workspace."
        title="Team"
      />
    </div>
  ),
  "empty-state": (
    <div className="w-full">
      <EmptyState
        description="Connect a repository and every push builds a preview."
        icon={<Inbox />}
        title="Nothing deployed yet"
      />
    </div>
  ),
  "loading-state": (
    <div className="w-full">
      <LoadingState message="Fetching deployments…" />
    </div>
  ),
  "error-state": (
    <div className="w-full">
      <ErrorState message="The deployments API did not respond." title="Couldn’t load" />
    </div>
  ),
};

export function ComponentPreview({ slug, name }: { slug: string; name: string }) {
  const preview = PREVIEWS[slug];
  if (preview) return <>{preview}</>;
  return <span className="font-mono text-muted-foreground text-xs">{name} — no specimen yet</span>;
}
