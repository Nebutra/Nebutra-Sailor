"use client";

import { CheckCircle, LogoGithub, Plus, Trash } from "@nebutra/icons";
import { PageHeader } from "@nebutra/ui/layout";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  Button,
  ButtonLink,
  Card,
  ChoiceboxGroup,
  Field,
  Input,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Stepper,
  StepperContent,
  StepperProvider,
  useStepperContext,
} from "@nebutra/ui/primitives";
import { type ClipboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

const REPOSITORIES = [
  { id: "acme/checkout-api", updated: "2h ago", language: "TypeScript", framework: "node" },
  { id: "acme/fleet-console", updated: "Yesterday", language: "TypeScript", framework: "vite" },
  { id: "acme/robot-firmware-docs", updated: "3 days ago", language: "MDX", framework: "astro" },
  { id: "acme/telemetry-ingest", updated: "Last week", language: "Python", framework: "python" },
];

const FRAMEWORKS = [
  { id: "next", label: "Next.js", build: "next build", output: ".next" },
  { id: "vite", label: "Vite", build: "vite build", output: "dist" },
  { id: "astro", label: "Astro", build: "astro build", output: "dist" },
  { id: "node", label: "Node.js server", build: "pnpm build", output: "build" },
  { id: "python", label: "Python (ASGI)", build: "pip install -r requirements.txt", output: "." },
];

/** Names already used in the workspace; a new project cannot take one. */
const TAKEN = new Set(["checkout-api", "fleet-console", "marketing-site", "docs"]);

const STEPS = [
  { id: "source", title: "Source", description: "Repository to deploy" },
  { id: "configure", title: "Configure", description: "Name and build" },
  { id: "environment", title: "Environment", description: "Variables, optional" },
  { id: "review", title: "Review", description: "Check and deploy" },
];

interface Variable {
  id: number;
  key: string;
  value: string;
}

interface Draft {
  repository: string;
  name: string;
  framework: string;
  root: string;
  build: string;
  variables: Variable[];
}

type Errors = Partial<Record<string, string>>;

const KEY = /^[A-Z_][A-Z0-9_]*$/;

/** Problems on one step, keyed by the id of the field that has them. */
function validate(step: number, draft: Draft): Errors {
  const errors: Errors = {};
  if (step === 0 && !draft.repository) errors.repository = "Choose the repository to deploy.";
  if (step === 1) {
    if (!draft.name) errors.name = "Give the project a name.";
    else if (!/^[a-z0-9][a-z0-9-]{0,51}$/.test(draft.name))
      errors.name = "Use lowercase letters, numbers and hyphens, up to 52 characters.";
    else if (TAKEN.has(draft.name))
      errors.name = `${draft.name} is taken in this workspace. Try ${draft.name}-2.`;
    if (!draft.root.startsWith("./")) errors.root = "Start the path with ./ (the repository root).";
  }
  if (step === 2) {
    const seen = new Set<string>();
    for (const v of draft.variables) {
      if (!v.key && !v.value) continue;
      if (!KEY.test(v.key))
        errors[`key-${v.id}`] = "Capital letters, digits and _, not starting with a digit.";
      else if (seen.has(v.key)) errors[`key-${v.id}`] = `${v.key} is already set above.`;
      else if (!v.value) errors[`value-${v.id}`] = "Add a value, or remove the row.";
      seen.add(v.key);
    }
  }
  return errors;
}

function frameworkFor(repository: string) {
  const detected = REPOSITORIES.find((r) => r.id === repository)?.framework ?? "next";
  return FRAMEWORKS.find((f) => f.id === detected) ?? FRAMEWORKS[0];
}

let nextId = 3;

/** Create a project in four steps; each step checks its own fields before Next. */
export function NewProjectPage() {
  const [draft, setDraft] = useState<Draft>({
    repository: "",
    name: "",
    framework: "next",
    root: "./",
    build: "",
    variables: [
      {
        id: 1,
        key: "DATABASE_URL",
        value: "postgres://checkout:••••@db.acme.internal:5432/checkout",
      },
      { id: 2, key: "PAYMENTS_API_KEY", value: "" },
    ],
  });
  const [errors, setErrors] = useState<Errors>({});
  const [failedStep, setFailedStep] = useState<number | null>(null);
  const [deployed, setDeployed] = useState(false);
  const moved = useRef(false);

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(patch)) delete next[key];
      return next;
    });
  };

  const pickRepository = (repository: string) => {
    const framework = frameworkFor(repository);
    update({
      repository,
      framework: framework?.id ?? "next",
      name: draft.name || (repository.split("/")[1] ?? ""),
    });
  };

  const steps = STEPS.map((step, index) => ({ ...step, error: index === failedStep }));
  const framework = FRAMEWORKS.find((f) => f.id === draft.framework);

  if (deployed) return <Deployed name={draft.name} repository={draft.repository} />;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        description="Import a repository, tell the build what it is, and deploy. You can change all of it later."
        title="New project"
      />

      <StepperProvider
        onStepChange={() => {
          moved.current = true;
        }}
        steps={steps}
      >
        <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-6">
              <Stepper orientation="vertical" size="sm" />
            </div>
          </aside>
          <CompactProgress />

          <Card className="flex min-w-0 flex-col">
            <div className="flex flex-col gap-6 p-5 sm:p-6">
              <StepperContent step={0}>
                <StepBody
                  description="Repositories the GitHub app can read in the acme organization."
                  focus={moved.current}
                  title="Choose a repository"
                >
                  <ChoiceboxGroup
                    className="grid grid-cols-1 sm:grid-cols-2"
                    label="Repository"
                    onValueChange={(value) => typeof value === "string" && pickRepository(value)}
                    type="radio"
                    value={draft.repository}
                  >
                    {REPOSITORIES.map((repo) => (
                      <ChoiceboxGroup.Item
                        description={`${repo.language} · updated ${repo.updated}`}
                        key={repo.id}
                        title={repo.id}
                        value={repo.id}
                      />
                    ))}
                  </ChoiceboxGroup>
                  {errors.repository ? (
                    <p
                      className="font-medium text-destructive-strong text-sm"
                      id="repository"
                      role="alert"
                      tabIndex={-1}
                    >
                      {errors.repository}
                    </p>
                  ) : null}
                  <p className="flex items-center gap-2 text-muted-foreground text-sm">
                    <LogoGithub aria-hidden="true" className="size-4 shrink-0" />
                    Missing one? Give the GitHub app access to it in your organization settings.
                  </p>
                </StepBody>
              </StepperContent>

              <StepperContent step={1}>
                <StepBody
                  description={`Detected ${framework?.label ?? "a framework"} in ${draft.repository || "the repository"}.`}
                  focus={moved.current}
                  title="Configure the build"
                >
                  <Input
                    description="Lowercase, numbers and hyphens. It becomes part of the preview URL."
                    error={errors.name ?? false}
                    id="name"
                    label="Project name"
                    onChange={(event) => update({ name: event.target.value })}
                    value={draft.name}
                  />
                  <Field htmlFor="framework" label="Framework preset">
                    <Select
                      onValueChange={(value) => value && update({ framework: value })}
                      value={draft.framework}
                    >
                      <SelectTrigger id="framework">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FRAMEWORKS.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Input
                      error={errors.root ?? false}
                      id="root"
                      label="Root directory"
                      onChange={(event) => update({ root: event.target.value })}
                      value={draft.root}
                    />
                    <Input
                      description="Leave empty to use the preset."
                      id="build"
                      label="Build command"
                      onChange={(event) => update({ build: event.target.value })}
                      placeholder={framework?.build}
                      value={draft.build}
                    />
                  </div>
                </StepBody>
              </StepperContent>

              <StepperContent step={2}>
                <StepBody
                  description="Encrypted at rest and exposed to the build and the runtime. Paste a .env file into a key to fill several rows."
                  focus={moved.current}
                  title="Environment variables"
                >
                  <Variables
                    errors={errors}
                    onChange={(variables) => {
                      setDraft((d) => ({ ...d, variables }));
                      setErrors({});
                    }}
                    variables={draft.variables}
                  />
                </StepBody>
              </StepperContent>

              <StepperContent step={3}>
                <StepBody
                  description="Nothing is created until you deploy."
                  focus={moved.current}
                  title="Review"
                >
                  <Review draft={draft} />
                  <Alert appearance="light" size="sm" variant="info">
                    <AlertIcon />
                    <AlertContent>
                      <AlertDescription>
                        Every push to main deploys to production; every other branch gets a preview
                        URL.
                      </AlertDescription>
                    </AlertContent>
                  </Alert>
                </StepBody>
              </StepperContent>
            </div>

            <StepFooter
              draft={draft}
              onDeploy={() => setDeployed(true)}
              onInvalid={(step, found) => {
                setErrors(found);
                setFailedStep(step);
              }}
              onValid={() => {
                setErrors({});
                setFailedStep(null);
              }}
            />
          </Card>
        </div>
      </StepperProvider>
    </div>
  );
}

function StepBody({
  title,
  description,
  focus,
  children,
}: {
  title: string;
  description: string;
  focus: boolean;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  // After Next or Back, move focus to the new step so a screen reader announces it.
  useEffect(() => {
    if (focus) heading.current?.focus();
  }, [focus]);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2
          className="text-base text-foreground outline-none"
          id={headingId}
          ref={heading}
          tabIndex={-1}
        >
          {title}
        </h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </header>
      {children}
    </section>
  );
}

function CompactProgress() {
  const { currentStep, steps } = useStepperContext();
  const step = steps[currentStep];
  return (
    <div className="flex flex-col gap-2 lg:hidden">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{step?.title}</span>
        <span className="text-muted-foreground tabular-nums">
          Step {currentStep + 1} of {steps.length}
        </span>
      </p>
      <Progress
        aria-label={`Step ${currentStep + 1} of ${steps.length}`}
        size="sm"
        value={((currentStep + 1) / steps.length) * 100}
      />
    </div>
  );
}

function StepFooter({
  draft,
  onInvalid,
  onValid,
  onDeploy,
}: {
  draft: Draft;
  onInvalid: (step: number, errors: Errors) => void;
  onValid: () => void;
  onDeploy: () => void;
}) {
  const { currentStep, isFirstStep, isLastStep, nextStep, prevStep } = useStepperContext();
  const [deploying, setDeploying] = useState(false);

  const next = () => {
    const found = validate(currentStep, draft);
    const first = Object.keys(found)[0];
    if (first) {
      onInvalid(currentStep, found);
      // Wait a frame so the message is in the DOM before focus lands on its field.
      requestAnimationFrame(() => document.getElementById(first)?.focus());
      return;
    }
    onValid();
    if (!isLastStep) {
      nextStep();
      return;
    }
    setDeploying(true);
    window.setTimeout(onDeploy, 1200);
  };

  return (
    <div className="mt-auto flex items-center justify-between gap-3 border-border border-t px-5 py-4 sm:px-6">
      <Button disabled={isFirstStep || deploying} onClick={prevStep} variant="outline">
        Back
      </Button>
      <Button loading={deploying} onClick={next}>
        {isLastStep ? "Deploy" : currentStep === 2 ? "Continue to review" : "Next"}
      </Button>
    </div>
  );
}

function Variables({
  variables,
  errors,
  onChange,
}: {
  variables: Variable[];
  errors: Errors;
  onChange: (variables: Variable[]) => void;
}) {
  const set = (id: number, patch: Partial<Variable>) =>
    onChange(variables.map((v) => (v.id === id ? { ...v, ...patch } : v)));

  // A pasted .env becomes rows: KEY=value per line, comments and blanks skipped.
  const paste = (id: number, event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!text.includes("=")) return;
    const rows = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const at = line.indexOf("=");
        return {
          id: nextId++,
          key: line.slice(0, at).trim(),
          value: line
            .slice(at + 1)
            .trim()
            .replace(/^["']|["']$/g, ""),
        };
      });
    if (rows.length === 0) return;
    event.preventDefault();
    const at = variables.findIndex((v) => v.id === id);
    const current = variables[at];
    const keep = current && !current.key && !current.value ? 1 : 0;
    onChange([...variables.slice(0, at + 1 - keep), ...rows, ...variables.slice(at + 1)]);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem] gap-2 text-muted-foreground text-xs sm:grid">
        <span>Key</span>
        <span>Value</span>
      </div>
      <ul className="flex flex-col gap-3">
        {variables.map((v, index) => (
          <li
            className="grid grid-cols-[minmax(0,1fr)_2rem] items-start gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem]"
            key={v.id}
          >
            <Input
              aria-label={`Key ${index + 1}`}
              error={errors[`key-${v.id}`] ?? false}
              id={`key-${v.id}`}
              onChange={(event) => set(v.id, { key: event.target.value.toUpperCase() })}
              onPaste={(event) => paste(v.id, event)}
              placeholder="API_URL"
              size="sm"
              value={v.key}
            />
            <div className="col-start-1 row-start-2 sm:col-start-auto sm:row-start-auto">
              <Input
                aria-label={`Value of ${v.key || `key ${index + 1}`}`}
                error={errors[`value-${v.id}`] ?? false}
                id={`value-${v.id}`}
                onChange={(event) => set(v.id, { value: event.target.value })}
                revealable
                size="sm"
                type="password"
                value={v.value}
              />
            </div>
            <Button
              aria-label={`Remove ${v.key || `row ${index + 1}`}`}
              className="col-start-2 row-start-1 sm:col-start-auto"
              onClick={() => onChange(variables.filter((x) => x.id !== v.id))}
              shape="square"
              size="sm"
              variant="ghost"
            >
              <Trash aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <Button
          onClick={() => onChange([...variables, { id: nextId++, key: "", value: "" }])}
          prefix={<Plus aria-hidden="true" />}
          size="sm"
          variant="outline"
        >
          Add variable
        </Button>
      </div>
    </div>
  );
}

function Review({ draft }: { draft: Draft }) {
  const { goToStep } = useStepperContext();
  const framework = FRAMEWORKS.find((f) => f.id === draft.framework);
  const set = draft.variables.filter((v) => v.key);
  const rows: { label: string; value: ReactNode; step: number }[] = [
    { label: "Repository", value: <span className="font-mono">{draft.repository}</span>, step: 0 },
    { label: "Project name", value: <span className="font-mono">{draft.name}</span>, step: 1 },
    { label: "Framework", value: framework?.label, step: 1 },
    {
      label: "Build",
      value: (
        <span className="font-mono">
          {draft.root} · {draft.build || framework?.build}
        </span>
      ),
      step: 1,
    },
    {
      label: "Variables",
      value: set.length === 0 ? "None" : set.map((v) => v.key).join(", "),
      step: 2,
    },
  ];
  return (
    <dl className="divide-y divide-border rounded-[var(--radius-lg)] border border-border">
      {rows.map((row) => (
        <div
          className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
          key={row.label}
        >
          <dt className="w-32 shrink-0 text-muted-foreground text-sm">{row.label}</dt>
          <dd className="min-w-0 flex-1 break-words text-foreground text-sm">{row.value}</dd>
          <dd className="shrink-0">
            <Button onClick={() => goToStep(row.step)} size="tiny" variant="ghost">
              Edit<span className="sr-only"> {row.label.toLowerCase()}</span>
            </Button>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Deployed({ name, repository }: { name: string; repository: string }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-success/10 text-success-strong">
        <CheckCircle aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-2xl text-foreground tracking-tight">{name} is building</h1>
      <p className="text-muted-foreground text-sm">
        The first deployment of {repository} started. It usually takes about a minute; the log
        streams on the deployment page.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink href="/deployments/dpl_new">Follow the build</ButtonLink>
        <ButtonLink href="/projects" variant="outline">
          All projects
        </ButtonLink>
      </div>
    </div>
  );
}
