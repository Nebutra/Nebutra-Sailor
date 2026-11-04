"use client";

import { CheckCircleFill, WarningFill } from "@nebutra/icons";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  Card,
  Checkbox,
  Input,
  Kbd,
  Progress,
  Tabs,
  Toggle,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { systemVars } from "@/lib/color/bridge";
import { CVD_KINDS, CVD_LABELS, type CvdKind, cvdFilterValues } from "@/lib/color/cvd";
import type { Mode } from "@/lib/color/scale";
import type { SemanticPalette } from "@/lib/color/semantic";
import { Segmented } from "./segmented";

const TABS = [
  { title: "Overview", value: "overview" },
  { title: "Deploys", value: "deploys" },
  { title: "Settings", value: "settings" },
] as const;

const CVD_OPTIONS = CVD_KINDS.map((kind) => CVD_LABELS[kind]);
const kindOf = (label: string): CvdKind =>
  CVD_KINDS.find((kind) => CVD_LABELS[kind] === label) ?? "none";

/**
 * One mode of the preview: the system's own components under a scope that
 * re-declares every colour variable they read. Nothing here is restyled; the
 * Button is the Button, painted by `--primary` and `--btn-default-*` from the
 * generated palette instead of the page's.
 */
function Frame({
  palette,
  mode,
  filter,
}: {
  palette: SemanticPalette;
  mode: Mode;
  filter: string | undefined;
}) {
  const [tab, setTab] = React.useState<string>("overview");
  const [digest, setDigest] = React.useState(true);
  const [autoDeploy, setAutoDeploy] = React.useState(false);
  const vars = React.useMemo(() => systemVars(palette, mode), [palette, mode]);
  const id = `palette-preview-${mode}`;

  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-baseline gap-2 text-sm">
        <span className="font-medium text-foreground">{mode === "dark" ? "Dark" : "Light"}</span>
        <code className="font-mono text-muted-foreground text-xs">
          <bdi>{mode === "dark" ? ".dark" : ":root"}</bdi>
        </code>
      </figcaption>
      <div
        className={cn(
          mode === "dark" && "dark",
          "flex min-w-0 flex-col gap-5 rounded-lg border border-border bg-background p-5 text-foreground",
          "transition-colors duration-flow ease-out motion-reduce:transition-none",
        )}
        style={{ ...vars, filter }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 font-medium text-base text-foreground">Atlas workspace</p>
            <p className="m-0 text-muted-foreground text-sm">3 projects · last deploy 4 min ago</p>
          </div>
          <Badge variant="default">Pro</Badge>
        </div>

        <Tabs
          aria-label={`Workspace sections, ${mode}`}
          selected={tab}
          setSelected={setTab}
          tabs={TABS}
        />

        <Card padding="md" variant="outline">
          <Card.Body className="flex flex-col gap-4">
            <Input
              defaultValue="atlas-web"
              id={`${id}-name`}
              label="Project name"
              size="sm"
              suffix={<Kbd small>/</Kbd>}
            />
            <div className="flex flex-col gap-3">
              <Checkbox checked={digest} onCheckedChange={setDigest}>
                Send a weekly digest
              </Checkbox>
              <Toggle
                checked={autoDeploy}
                direction="switch-first"
                labelCasing="normal"
                onCheckedChange={(checked) => setAutoDeploy(checked)}
              >
                Deploy on push
              </Toggle>
            </div>
            <Progress aria-label={`Build minutes used, ${mode}`} label="Build minutes" value={64} />
          </Card.Body>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button size="sm">Deploy</Button>
          <Button size="sm" variant="secondary">
            Preview
          </Button>
          <Button size="sm" variant="outline">
            Share
          </Button>
          <Button size="sm" variant="ghost">
            Cancel
          </Button>
          <Button size="sm" variant="destructive">
            Delete
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">v2.4</Badge>
          <Badge variant="green-subtle">Healthy</Badge>
          <Badge variant="amber-subtle">Pending</Badge>
          <Badge variant="red-subtle">Failed</Badge>
          <Badge variant="teal-subtle">Beta</Badge>
        </div>

        <div className="flex flex-col gap-2">
          <Alert appearance="light" role="note" size="sm" variant="success">
            <AlertIcon>
              <CheckCircleFill />
            </AlertIcon>
            <AlertContent>
              <AlertTitle>Deploy finished</AlertTitle>
              <AlertDescription>atlas-web is live on the edge.</AlertDescription>
            </AlertContent>
          </Alert>
          <Alert appearance="light" role="note" size="sm" variant="warning">
            <AlertIcon>
              <WarningFill />
            </AlertIcon>
            <AlertContent>
              <AlertTitle>80% of build minutes used</AlertTitle>
            </AlertContent>
          </Alert>
        </div>

        <p className="m-0 text-muted-foreground text-sm">
          Body copy in the muted step, with{" "}
          <a className="text-primary underline underline-offset-4" href="#preview">
            a link in the brand solid
          </a>
          .
        </p>
      </div>
    </figure>
  );
}

export function PalettePreview({ palette }: { palette: SemanticPalette }) {
  const [label, setLabel] = React.useState<string>(CVD_LABELS.none);
  const kind = kindOf(label);
  const filterId = `palette-cvd-${kind}`;
  const filter = kind === "none" ? undefined : `url(#${filterId})`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-muted-foreground text-xs">Seen with</span>
        <Segmented
          label="Colour vision simulation"
          onValueChange={setLabel}
          options={CVD_OPTIONS}
          value={label}
        />
      </div>
      {kind === "none" ? null : (
        <svg aria-hidden="true" className="absolute size-0" focusable="false">
          <filter colorInterpolationFilters="linearRGB" id={filterId}>
            <feColorMatrix type="matrix" values={cvdFilterValues(kind)} />
          </filter>
        </svg>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Frame filter={filter} mode="light" palette={palette} />
        <Frame filter={filter} mode="dark" palette={palette} />
      </div>
    </div>
  );
}
