"use client";

import { PageHeader } from "@nebutra/ui/layout";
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
  Checkbox,
  CheckboxGroup,
  Field,
  Input,
  NumberField,
  RadioGroup,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Toggle,
  toast,
} from "@nebutra/ui/primitives";
import { type FormEvent, type ReactNode, useRef, useState } from "react";

interface Service {
  name: string;
  description: string;
  repository: string;
  branch: string;
  region: string;
  instance: string;
  autoscale: boolean;
  min: number | null;
  max: number | null;
  port: number | null;
  health: string;
  public: boolean;
  domain: string;
  email: string;
  alerts: string[];
}

const GROUPS = [
  { id: "general", title: "General", description: "What the service is and where its code lives." },
  {
    id: "runtime",
    title: "Runtime",
    description: "Where it runs, on how much, and how it scales.",
  },
  {
    id: "networking",
    title: "Networking",
    description: "How traffic reaches it and how health is checked.",
  },
  { id: "alerts", title: "Alerts", description: "Who hears about it when something goes wrong." },
] as const;

type GroupId = (typeof GROUPS)[number]["id"];

/** Field id → its group, so the index can count problems per group. */
const FIELD_GROUP: Record<string, GroupId> = {
  "service-name": "general",
  "service-description": "general",
  repository: "general",
  branch: "general",
  region: "runtime",
  "min-instances": "runtime",
  "max-instances": "runtime",
  port: "networking",
  health: "networking",
  domain: "networking",
  email: "alerts",
};

const INSTANCES = [
  { id: "starter", label: "Starter", spec: "0.5 vCPU · 512 MB", price: "$7 / month" },
  { id: "standard", label: "Standard", spec: "1 vCPU · 2 GB", price: "$25 / month" },
  { id: "performance", label: "Performance", spec: "4 vCPU · 8 GB", price: "$96 / month" },
];

const REGIONS = [
  { id: "iad1", label: "Washington, D.C. (iad1)" },
  { id: "fra1", label: "Frankfurt (fra1)" },
  { id: "sin1", label: "Singapore (sin1)" },
  { id: "gru1", label: "São Paulo (gru1)" },
];

const ALERTS = [
  { id: "deploy-failed", label: "A deploy fails" },
  { id: "health-failed", label: "The health check fails three times in a row" },
  { id: "cpu", label: "CPU stays above 80% for five minutes" },
];

type Errors = Partial<Record<string, string>>;

function validate(s: Service): Errors {
  const e: Errors = {};
  if (!s.name) e["service-name"] = "Name the service.";
  else if (!/^[a-z][a-z0-9-]{1,38}$/.test(s.name))
    e["service-name"] =
      "Start with a letter; then lowercase letters, numbers and hyphens, up to 39.";
  if (s.description.length > 280)
    e["service-description"] = "Keep the description to 280 characters.";
  if (!s.repository) e.repository = "Choose the repository to build from.";
  if (!s.branch.trim()) e.branch = "Name the branch that deploys to production.";
  if (!s.region) e.region = "Choose a primary region.";
  if (s.autoscale) {
    if (s.min == null || s.min < 1) e["min-instances"] = "Run at least one instance.";
    if (s.max == null || s.max > 20) e["max-instances"] = "Up to 20 instances on the Pro plan.";
    else if (s.min != null && s.max < s.min)
      e["max-instances"] = `At least the minimum (${s.min}).`;
  }
  if (s.port == null || s.port < 1024 || s.port > 65535) e.port = "Use a port from 1024 to 65535.";
  if (!s.health.startsWith("/")) e.health = "Start the path with /, for example /healthz.";
  if (s.domain && !/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s.domain))
    e.domain = "Enter a hostname such as worker.acme.com, without https://.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email))
    e.email = "Enter an email address alerts can reach.";
  return e;
}

const INITIAL: Service = {
  name: "",
  description: "",
  repository: "acme/checkout-api",
  branch: "main",
  region: "",
  instance: "standard",
  autoscale: true,
  min: 2,
  max: 6,
  port: 8080,
  health: "/healthz",
  public: false,
  domain: "",
  email: "oncall@acme.com",
  alerts: ["deploy-failed", "health-failed"],
};

/** A long form in named groups; submit validates everything and takes you to the first problem. */
export function NewServicePage() {
  const [service, setService] = useState<Service>(INITIAL);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  // Errors show from the first submit on, then follow every edit.
  const errors = submitted ? validate(service) : {};
  const problems = Object.entries(errors);
  const perGroup = (group: GroupId) =>
    problems.filter(([field]) => FIELD_GROUP[field] === group).length;
  const set = <K extends keyof Service>(key: K, value: Service[K]) =>
    setService((s) => ({ ...s, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(validate(service)).length > 0) {
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSubmitted(false);
      setService(INITIAL);
      toast.success(`${service.name} created`, {
        description: "The first build starts in a few seconds.",
      });
    }, 900);
  };

  const jump = (field: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    document.getElementById(field)?.focus();
  };

  return (
    <form className="mx-auto flex w-full max-w-4xl flex-col gap-6" noValidate onSubmit={submit}>
      <PageHeader
        description="A long-running process built from a repository: an API, a worker or a queue consumer."
        title="New service"
      />

      {problems.length > 0 ? (
        <Alert appearance="light" variant="destructive">
          <AlertIcon />
          <AlertContent>
            <div className="outline-none" ref={summary} role="alert" tabIndex={-1}>
              <AlertTitle>
                Fix {problems.length} {problems.length === 1 ? "field" : "fields"} to create the
                service
              </AlertTitle>
              <AlertDescription>
                <ul className="mt-1 flex list-disc flex-col gap-0.5 ps-4">
                  {problems.map(([field, message]) => (
                    <li key={field}>
                      <a
                        className="underline underline-offset-2"
                        href={`#${field}`}
                        onClick={jump(field)}
                      >
                        {message}
                      </a>
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </div>
          </AlertContent>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Form sections" className="hidden lg:block">
          <ol className="sticky top-6 flex flex-col gap-0.5 border-border border-s">
            {GROUPS.map((group) => {
              const count = perGroup(group.id);
              return (
                <li key={group.id}>
                  <a
                    className="-ms-px flex items-center justify-between gap-2 border-transparent border-s-2 py-1.5 ps-3 text-muted-foreground text-sm no-underline transition-colors duration-micro hover:border-border hover:text-foreground"
                    href={`#${group.id}`}
                  >
                    {group.title}
                    {count > 0 ? (
                      <Badge size="sm" variant="red-subtle">
                        {count}
                        <span className="sr-only"> {count === 1 ? "problem" : "problems"}</span>
                      </Badge>
                    ) : null}
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          <Group id="general">
            <Input
              description="Lowercase. Used in URLs and logs."
              error={errors["service-name"] ?? false}
              id="service-name"
              label="Name"
              onChange={(event) => set("name", event.target.value)}
              placeholder="checkout-worker"
              value={service.name}
            />
            <Textarea
              description={`${service.description.length} of 280 characters. Optional.`}
              error={errors["service-description"] ?? false}
              id="service-description"
              label="Description"
              onChange={(event) => set("description", event.target.value)}
              rows={3}
              value={service.description}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <Field error={errors.repository ?? ""} htmlFor="repository" label="Repository">
                <Select
                  onValueChange={(value) => set("repository", value ?? "")}
                  value={service.repository}
                >
                  <SelectTrigger aria-invalid={Boolean(errors.repository)} id="repository">
                    <SelectValue placeholder="Choose a repository" />
                  </SelectTrigger>
                  <SelectContent>
                    {["acme/checkout-api", "acme/fleet-console", "acme/telemetry-ingest"].map(
                      (repo) => (
                        <SelectItem key={repo} value={repo}>
                          {repo}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </Field>
              <Input
                error={errors.branch ?? false}
                id="branch"
                label="Production branch"
                onChange={(event) => set("branch", event.target.value)}
                value={service.branch}
              />
            </div>
          </Group>

          <Group id="runtime">
            <Field
              description="Requests are served from here; add read replicas later."
              error={errors.region ?? ""}
              htmlFor="region"
              label="Primary region"
            >
              <Select onValueChange={(value) => set("region", value ?? "")} value={service.region}>
                <SelectTrigger aria-invalid={Boolean(errors.region)} id="region">
                  <SelectValue placeholder="Choose a region" />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <RadioGroup
              label="Instance size"
              onValueChange={(value) => set("instance", value)}
              value={service.instance}
            >
              {INSTANCES.map((size) => (
                <RadioGroup.Item
                  description={`${size.spec} · ${size.price}`}
                  key={size.id}
                  value={size.id}
                >
                  {size.label}
                </RadioGroup.Item>
              ))}
            </RadioGroup>
            <Toggle checked={service.autoscale} onCheckedChange={(on) => set("autoscale", on)}>
              Scale with traffic
            </Toggle>
            {service.autoscale ? (
              <div className="grid gap-6 sm:grid-cols-2">
                <NumberField
                  error={errors["min-instances"] ?? false}
                  id="min-instances"
                  label="Minimum instances"
                  max={20}
                  min={0}
                  onValueChange={(value) => set("min", value)}
                  value={service.min}
                />
                <NumberField
                  error={errors["max-instances"] ?? false}
                  id="max-instances"
                  label="Maximum instances"
                  min={0}
                  onValueChange={(value) => set("max", value)}
                  value={service.max}
                />
              </div>
            ) : null}
          </Group>

          <Group id="networking">
            <div className="grid gap-6 sm:grid-cols-2">
              <NumberField
                description="The port the process listens on."
                error={errors.port ?? false}
                id="port"
                label="Port"
                onValueChange={(value) => set("port", value)}
                value={service.port}
              />
              <Input
                error={errors.health ?? false}
                id="health"
                label="Health check path"
                onChange={(event) => set("health", event.target.value)}
                value={service.health}
              />
            </div>
            <Toggle checked={service.public} onCheckedChange={(on) => set("public", on)}>
              Reachable from the internet
            </Toggle>
            {service.public ? (
              <Input
                description="Optional. Point a CNAME at the service once it is created."
                error={errors.domain ?? false}
                id="domain"
                label="Custom domain"
                onChange={(event) => set("domain", event.target.value.trim())}
                placeholder="worker.acme.com"
                value={service.domain}
              />
            ) : (
              <p className="text-muted-foreground text-sm">
                Private services are reached from other services in the workspace at{" "}
                <span className="font-mono text-foreground">{service.name || "name"}.internal</span>
                .
              </p>
            )}
          </Group>

          <Group id="alerts">
            <Input
              error={errors.email ?? false}
              id="email"
              label="Send alerts to"
              onChange={(event) => set("email", event.target.value)}
              type="email"
              value={service.email}
            />
            <CheckboxGroup label="When">
              {ALERTS.map((alert) => (
                <Checkbox
                  checked={service.alerts.includes(alert.id)}
                  key={alert.id}
                  onCheckedChange={(on) =>
                    set(
                      "alerts",
                      on
                        ? [...service.alerts, alert.id]
                        : service.alerts.filter((a) => a !== alert.id),
                    )
                  }
                >
                  {alert.label}
                </Checkbox>
              ))}
            </CheckboxGroup>
          </Group>
        </div>
      </div>

      {/* Floats at the bottom of the form's own column, so it stays the form's bar at any width. */}
      <div className="sticky bottom-3 flex flex-wrap items-center justify-end gap-3 rounded-[var(--radius-lg)] border border-border bg-background/90 px-4 py-3 shadow-lg backdrop-blur">
        <p aria-live="polite" className="me-auto text-muted-foreground text-sm">
          {problems.length > 0
            ? `${problems.length} ${problems.length === 1 ? "field needs" : "fields need"} attention`
            : `${INSTANCES.find((i) => i.id === service.instance)?.price ?? ""} per instance`}
        </p>
        <ButtonLink href="/" variant="ghost">
          Cancel
        </ButtonLink>
        <Button loading={saving} type="submit">
          Create service
        </Button>
      </div>
    </form>
  );
}

function Group({ id, children }: { id: GroupId; children: ReactNode }) {
  const group = GROUPS.find((g) => g.id === id);
  return (
    <Card className="scroll-mt-6" id={id}>
      <section aria-labelledby={`${id}-title`} className="flex flex-col">
        <header className="flex flex-col gap-1 border-border border-b px-5 py-4 sm:px-6">
          <h2 className="text-base text-foreground" id={`${id}-title`}>
            {group?.title}
          </h2>
          <p className="text-muted-foreground text-sm">{group?.description}</p>
        </header>
        <div className="flex flex-col gap-6 px-5 py-5 sm:px-6">{children}</div>
      </section>
    </Card>
  );
}
