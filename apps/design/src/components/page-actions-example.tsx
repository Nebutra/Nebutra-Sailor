"use client";

import { Lightning } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import {
  type PublishedVersions,
  STACKBLITZ_RUN_URL,
  stackblitzFormFields,
  stackblitzProject,
} from "@/lib/stackblitz";
// Type only: the module itself reads the repo and stays on the server.
import type { StackBlitzExample } from "@/lib/stackblitz-examples";

/**
 * Open in StackBlitz, for one example. The project is built on click from the
 * input the server checked (see stackblitz-examples.ts) and posted with a
 * form, which is the API StackBlitz documents for this; the page loads no SDK
 * and the project leaves the site only when the reader asks for it.
 */

export type RunnableExample = StackBlitzExample;

export function openInStackBlitz(example: RunnableExample, versions: PublishedVersions) {
  const project = stackblitzProject({ ...example.input, versions });
  const form = document.createElement("form");
  form.method = "post";
  form.action = STACKBLITZ_RUN_URL;
  form.target = "_blank";
  form.rel = "noopener";
  form.hidden = true;
  for (const [name, value] of stackblitzFormFields(project)) {
    const field = document.createElement("input");
    field.type = "hidden";
    field.name = name;
    field.value = value;
    form.append(field);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}

interface ExamplesValue {
  examples: ReadonlyMap<string, RunnableExample>;
  versions: PublishedVersions;
}

const ExamplesContext = React.createContext<ExamplesValue | null>(null);

/** Makes a page's runnable examples available to the example strips inside it. */
export function ExampleStackBlitzProvider({
  examples,
  versions,
  children,
}: {
  examples: readonly RunnableExample[];
  versions: PublishedVersions;
  children: React.ReactNode;
}) {
  const value = React.useMemo(
    () => ({ examples: new Map(examples.map((example) => [example.id, example])), versions }),
    [examples, versions],
  );
  return <ExamplesContext value={value}>{children}</ExamplesContext>;
}

/**
 * The strip button under one example. Renders nothing for an example the
 * server did not find runnable, so it can sit in every strip.
 */
export function ExampleStackBlitzButton({ id, className }: { id: string; className?: string }) {
  const context = React.use(ExamplesContext);
  const example = context?.examples.get(id);
  if (!context || !example) return null;
  return (
    <Button
      aria-label={`Open ${example.title} in StackBlitz`}
      className={cn("gap-1.5 px-1.5 text-muted-foreground hover:text-foreground", className)}
      onClick={() => openInStackBlitz(example, context.versions)}
      prefix={<Lightning />}
      size="tiny"
      variant="ghost"
    >
      StackBlitz
    </Button>
  );
}
