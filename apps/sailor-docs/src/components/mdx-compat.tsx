import {
  Agent,
  BarChart,
  BeakerFlask,
  Bell,
  BlendMode,
  BookClosed,
  BookOpen,
  Box,
  Brain,
  Bug,
  Buildings,
  ChartActivity,
  ChartTrendingUp,
  CheckCircle,
  Clock,
  CloudUpload,
  Code,
  CodeBlock,
  Compass,
  Connection,
  Cpu,
  CreditCard,
  Database,
  DeviceDesktop,
  Envelope,
  FileText,
  Flag,
  FloppyDisk,
  FolderClosed,
  FolderOpen,
  Gauge,
  GitBranch,
  GridSquare,
  type IconProps,
  Key,
  Layers,
  Layout,
  Lightning,
  Link as LinkIcon,
  ListUnordered,
  LockClosed,
  LogoGithub,
  LogoLinear,
  LogoPython,
  LogoSlack,
  LogoVercel,
  MagnifyingGlass,
  Monitoring,
  PaperAirplane,
  Pen,
  Pencil,
  Puzzle,
  RefreshClockwise,
  Robot,
  Route,
  Servers,
  SettingsGear,
  SettingsSliders,
  Shield,
  ShieldCheck,
  SidebarLeft,
  Sparkles,
  Star,
  Tag,
  Terminal,
  ToggleOn,
  Warning as WarningIcon,
  Webhook,
  WindowGlobe,
  Wrench,
} from "@nebutra/icons";
import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { Callout } from "fumadocs-ui/components/callout";
import { Cards, Card as FumaCard } from "fumadocs-ui/components/card";
import { Step, Steps } from "fumadocs-ui/components/steps";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/cn";

type IconComponent = ComponentType<IconProps>;

const CARD_ICONS: Record<string, IconComponent> = {
  agent: Agent,
  "arrows-rotate": RefreshClockwise,
  bell: Bell,
  blocks: Puzzle,
  bolt: Lightning,
  book: BookClosed,
  "book-open": BookOpen,
  bot: Robot,
  brain: Brain,
  browser: WindowGlobe,
  bug: Bug,
  building: Buildings,
  "chart-bar": BarChart,
  "chart-line": ChartTrendingUp,
  "chart-mixed": ChartActivity,
  "circle-check": CheckCircle,
  clock: Clock,
  code: Code,
  "code-branch": GitBranch,
  compass: Compass,
  cpu: Cpu,
  "credit-card": CreditCard,
  cube: Box,
  database: Database,
  docker: Box,
  envelope: Envelope,
  file: FileText,
  flag: Flag,
  flask: BeakerFlask,
  folder: FolderClosed,
  "folder-tree": FolderOpen,
  gauge: Gauge,
  gear: SettingsGear,
  gift: Star,
  github: LogoGithub,
  hammer: Wrench,
  "hard-drive": FloppyDisk,
  key: Key,
  laptop: DeviceDesktop,
  "laptop-code": CodeBlock,
  layers: Layers,
  layout: Layout,
  "layout-dashboard": GridSquare,
  "layout-panel-left": SidebarLeft,
  "layout-template": Layout,
  linear: LogoLinear,
  link: LinkIcon,
  list: ListUnordered,
  lock: LockClosed,
  "magnifying-glass": MagnifyingGlass,
  mail: Envelope,
  map: Compass,
  "message-bot": Robot,
  paintbrush: BlendMode,
  palette: BlendMode,
  "pen-tool": Pen,
  pencil: Pencil,
  plug: Connection,
  python: LogoPython,
  "refresh-cw": RefreshClockwise,
  rocket: PaperAirplane,
  route: Route,
  server: Servers,
  shield: Shield,
  "shield-check": ShieldCheck,
  sitemap: Route,
  slack: LogoSlack,
  sliders: SettingsSliders,
  sparkles: Sparkles,
  stethoscope: Monitoring,
  table: GridSquare,
  tags: Tag,
  terminal: Terminal,
  "toggle-on": ToggleOn,
  triangle: LogoVercel,
  "triangle-alert": WarningIcon,
  "triangle-exclamation": WarningIcon,
  upload: CloudUpload,
  "vector-square": Layers,
  webhook: Webhook,
  wrench: Wrench,
  zap: Lightning,
};

function resolveCardIcon(icon: ReactNode | string | undefined): ReactNode {
  if (!icon) return undefined;
  if (typeof icon !== "string") return icon;
  const Icon = CARD_ICONS[icon.toLowerCase()];
  if (!Icon) return undefined;
  return <Icon className="size-4" aria-hidden="true" />;
}

const CARD_GROUP_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 @2xl:grid-cols-3",
  4: "grid-cols-2 @2xl:grid-cols-4",
};

// Mintlify <Tip> → fumadocs <Callout type="info">
export function Tip({ children, title }: { children?: ReactNode; title?: string }) {
  return (
    <Callout type="info" title={title}>
      {children}
    </Callout>
  );
}

// Mintlify <Warning> → fumadocs <Callout type="warning">
export function Warning({ children, title }: { children?: ReactNode; title?: string }) {
  return (
    <Callout type="warning" title={title}>
      {children}
    </Callout>
  );
}

// Mintlify <Info> → fumadocs <Callout type="info">
export function Info({ children, title }: { children?: ReactNode; title?: string }) {
  return (
    <Callout type="info" title={title}>
      {children}
    </Callout>
  );
}

// Mintlify <Note> → fumadocs <Callout>
export function Note({ children, title }: { children?: ReactNode; title?: string }) {
  return <Callout title={title}>{children}</Callout>;
}

// Mintlify <Check> → checkmark list item
export function Check({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-start gap-2 my-1">
      <span className="text-success-strong mt-0.5 shrink-0">✓</span>
      <span>{children}</span>
    </div>
  );
}

// Mintlify <AccordionGroup> → fumadocs <Accordions>
export function AccordionGroup({ children }: { children?: ReactNode }) {
  return (
    <Accordions type="single" collapsible>
      {children}
    </Accordions>
  );
}

// Mintlify <Card> → fumadocs Card with resolved @nebutra/icons glyph
export function Card({
  title,
  icon,
  href,
  description,
  children,
}: {
  title?: ReactNode;
  icon?: ReactNode | string;
  href?: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <FumaCard
      title={title ?? ""}
      icon={resolveCardIcon(icon)}
      href={href}
      description={description}
    >
      {children}
    </FumaCard>
  );
}

// Mintlify <CardGroup> → fumadocs Cards grid with responsive column count
export function CardGroup({
  cols = 2,
  className,
  children,
}: {
  cols?: number;
  className?: string;
  children?: ReactNode;
}) {
  const clamped = Math.min(4, Math.max(1, Math.round(cols)));
  return (
    <Cards className={cn(CARD_GROUP_COLS[clamped] ?? CARD_GROUP_COLS[2], className)}>
      {children}
    </Cards>
  );
}

// Re-export fumadocs Steps/Step/Accordion/Accordions
export { Accordion, Accordions, Step, Steps };
