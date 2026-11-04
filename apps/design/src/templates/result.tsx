"use client";

import {
  ArrowRight,
  ChartActivity,
  CheckCircle,
  CrossCircle,
  Globe,
  RefreshClockwise,
  UserPlus,
} from "@nebutra/icons";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  ButtonLink,
  Card,
  CopyButton,
  toast,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { type ComponentType, type ReactNode, useState } from "react";

type Icon = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;

export interface ResultPageProps {
  /** How the action ended. In an app this comes from the job you waited on. */
  outcome?: "success" | "failure";
}

const NEXT: { id: string; icon: Icon; title: string; detail: string; href: string }[] = [
  {
    id: "domain",
    icon: Globe,
    title: "Add a custom domain",
    detail: "Point ingest.acme.com at the project.",
    href: "/settings/domains",
  },
  {
    id: "team",
    icon: UserPlus,
    title: "Invite the team",
    detail: "Developers can deploy; viewers can read logs.",
    href: "/settings/members",
  },
  {
    id: "monitor",
    icon: ChartActivity,
    title: "Watch the first traffic",
    detail: "Latency, errors and cost per route.",
    href: "/monitoring",
  },
];

const LOG_EXCERPT = [
  "Collecting numpy==2.4.0 (from -r requirements.txt (line 7))",
  "ERROR: Could not find a version that satisfies the requirement numpy==2.4.0",
  "ERROR: No matching distribution found for numpy==2.4.0",
  'Error: Command "pip install -r requirements.txt" exited with 1',
];

/** The end of a long action: what now exists and what to do next, or what broke and how to retry. */
export function ResultPage({ outcome = "success" }: ResultPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 py-8 sm:py-14">
      {outcome === "success" ? <Success /> : <Failure />}
    </div>
  );
}

function Heading({
  tone,
  title,
  children,
}: {
  tone: "success" | "failure";
  title: string;
  children: ReactNode;
}) {
  const Glyph = tone === "success" ? CheckCircle : CrossCircle;
  return (
    <header className="flex flex-col items-center gap-4 text-center">
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-full",
          tone === "success"
            ? "bg-success/10 text-success-strong"
            : "bg-destructive/10 text-destructive-strong",
        )}
      >
        <Glyph aria-hidden="true" className="size-7" />
      </span>
      <h1 className="text-balance text-2xl text-foreground tracking-tight sm:text-3xl">{title}</h1>
      <p className="max-w-prose text-pretty text-muted-foreground text-sm sm:text-base">
        {children}
      </p>
    </header>
  );
}

function Success() {
  const url = "telemetry-ingest.acme.app";
  return (
    <>
      <Heading title="telemetry-ingest is live" tone="success">
        The first production deployment finished in 1m 04s. From now on, every push to main deploys
        on its own.
      </Heading>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-border border-b px-4 py-3">
          <Globe aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate font-medium text-foreground text-sm">{url}</span>
          <Badge size="sm" variant="blue-subtle">
            Production
          </Badge>
          <CopyButton
            className="size-7"
            successMessage="URL copied"
            tooltipText="Copy URL"
            value={`https://${url}`}
          />
        </div>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-4 py-4 text-sm sm:grid-cols-2">
          {[
            ["Repository", "acme/telemetry-ingest · main"],
            ["Runtime", "Python 3.12, ASGI"],
            ["Region", "Frankfurt (fra1)"],
            ["Variables", "4 encrypted"],
          ].map(([label, value]) => (
            <div className="flex flex-col gap-0.5" key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <section aria-labelledby="next-steps" className="flex flex-col gap-3">
        <h2 className="text-foreground text-sm" id="next-steps">
          Next steps
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {NEXT.map((step) => (
            <li key={step.id}>
              <a
                className="group flex h-full flex-col gap-2 rounded-[var(--radius-lg)] border border-border bg-card p-4 no-underline transition-colors duration-micro hover:border-foreground/20"
                href={step.href}
              >
                <step.icon aria-hidden="true" className="size-4 text-muted-foreground" />
                <span className="flex items-center gap-1 font-medium text-foreground text-sm">
                  {step.title}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground transition-transform duration-micro group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                  />
                </span>
                <span className="text-muted-foreground text-xs leading-relaxed">{step.detail}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink href="/projects/telemetry-ingest">Go to the project</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Back to home
        </ButtonLink>
      </div>
    </>
  );
}

function Failure() {
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    setRetrying(true);
    window.setTimeout(() => {
      setRetrying(false);
      toast("Build queued again", {
        description: "Same commit. Change the Python version first if this keeps failing.",
      });
    }, 900);
  };

  return (
    <>
      <Heading title="The deployment failed" tone="failure">
        The build of telemetry-ingest stopped at Install dependencies after 38s. Nothing was
        published; the previous deployment is still serving traffic.
      </Heading>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-border border-b px-4 py-2.5">
          <span className="font-mono text-muted-foreground text-xs">
            dpl_3Rt7 · install · exit 1
          </span>
          <CopyButton
            className="size-7"
            successMessage="Log excerpt copied"
            tooltipText="Copy log excerpt"
            value={LOG_EXCERPT.join("\n")}
          />
        </div>
        <pre className="overflow-x-auto bg-muted/40 px-4 py-3 font-mono text-xs leading-relaxed">
          {LOG_EXCERPT.map((line) => (
            <code
              className={cn(
                "block",
                line.startsWith("ERROR") || line.startsWith("Error")
                  ? "text-destructive-strong"
                  : "text-foreground",
              )}
              key={line}
            >
              {line}
            </code>
          ))}
        </pre>
      </Card>

      <Alert appearance="light" variant="info">
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Likely cause</AlertTitle>
          <AlertDescription>
            requirements.txt pins numpy 2.4.0, which needs Python 3.13. The project builds on Python
            3.12. Raise the version in the project settings, or pin numpy below 2.4.
          </AlertDescription>
        </AlertContent>
      </Alert>

      <div className="flex flex-wrap justify-center gap-2">
        <Button loading={retrying} onClick={retry} prefix={<RefreshClockwise aria-hidden="true" />}>
          Retry the build
        </Button>
        <ButtonLink href="/deployments/dpl_3Rt7" variant="outline">
          Open the full log
        </ButtonLink>
        <ButtonLink href="/projects" variant="ghost">
          Back to projects
        </ButtonLink>
      </div>
    </>
  );
}
