"use client";

import { Badge, Button, Select, Textarea } from "@nebutra/ui/primitives";
import * as React from "react";
import { CommandLine } from "@/components/command-line";
import {
  curlFor,
  mcpHeaders,
  type Outcome,
  parseArguments,
  readResponse,
  toolCallRequest,
} from "@/lib/mcp/explorer";

export interface ExplorerTool {
  name: string;
  title: string;
  description: string;
  example: Record<string, unknown>;
}

type CallState =
  | { phase: "idle" }
  | { phase: "calling"; tool: string }
  | { phase: "done"; tool: string; status: number; ms: number; outcome: Outcome; shown: string }
  | { phase: "failed"; tool: string; message: string };

const OUTCOME_LABEL: Record<Outcome, string> = {
  result: "Result",
  "tool-error": "Tool error",
  "protocol-error": "Protocol error",
};

const OUTCOME_VARIANT = {
  result: "green-subtle",
  "tool-error": "amber-subtle",
  "protocol-error": "red-subtle",
} as const satisfies Record<Outcome, string>;

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

/**
 * Calls a tool on this site's /mcp endpoint from the browser, the way a
 * client would: one JSON-RPC POST, no session. The request runs only when
 * asked, and a newer call cancels one still in flight.
 */
export function ToolExplorer({
  tools,
  path,
  url,
  protocolVersion,
}: {
  tools: readonly ExplorerTool[];
  /** Same-origin path the browser posts to. */
  path: string;
  /** The public endpoint, for the curl line. */
  url: string;
  protocolVersion: string;
}) {
  const first = tools[0];
  const [name, setName] = React.useState(first?.name ?? "");
  const [text, setText] = React.useState(pretty(first?.example ?? {}));
  const [state, setState] = React.useState<CallState>({ phase: "idle" });
  const nextId = React.useRef(1);
  const inFlight = React.useRef<AbortController | null>(null);
  const fieldId = React.useId();

  React.useEffect(() => () => inFlight.current?.abort(), []);

  const tool = tools.find((t) => t.name === name) ?? first;
  const parsed = parseArguments(text);
  // For the curl line only; the id of a one-off request does not matter.
  const shownRequest = toolCallRequest(1, name, parsed.ok ? parsed.value : {});

  function pick(next: string) {
    const chosen = tools.find((t) => t.name === next);
    if (!chosen) return;
    setName(chosen.name);
    setText(pretty(chosen.example));
  }

  async function call() {
    if (!parsed.ok) return;
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    const body = toolCallRequest(nextId.current++, name, parsed.value);
    setState({ phase: "calling", tool: name });
    const started = performance.now();
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: mcpHeaders(protocolVersion),
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const reply = await response.text();
      const reading = readResponse(response.status, reply);
      setState({
        phase: "done",
        tool: name,
        status: response.status,
        ms: Math.round(performance.now() - started),
        ...reading,
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        phase: "failed",
        tool: name,
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      if (inFlight.current === controller) inFlight.current = null;
    }
  }

  if (!tool) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
      <form
        className="flex min-w-0 flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void call();
        }}
      >
        <Select
          id={`${fieldId}-tool`}
          label="Tool"
          onValueChange={(next) => next !== null && pick(next)}
          options={tools.map((t) => ({ value: t.name, label: t.name }))}
          value={name}
        />
        <p className="m-0 text-neutral-11 text-sm">{tool.description}</p>
        <Textarea
          autoCapitalize="off"
          autoCorrect="off"
          className="font-mono"
          description="A JSON object. Ctrl or Cmd with Enter calls the tool."
          dir="ltr"
          {...(parsed.ok ? {} : { error: parsed.message })}
          id={`${fieldId}-args`}
          label="Arguments"
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void call();
            }
          }}
          onValueChange={setText}
          resizable
          rows={6}
          spellCheck={false}
          value={text}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={!parsed.ok} loading={state.phase === "calling"} type="submit">
            Call {name}
          </Button>
          <Button onClick={() => setText(pretty(tool.example))} type="button" variant="ghost">
            Reset example
          </Button>
        </div>
      </form>

      <div className="flex min-w-0 flex-col gap-3">
        <figure className="m-0 flex min-h-64 flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-xs">
          <figcaption className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-hairline border-b bg-muted/40 px-4 py-2 text-xs">
            <span aria-live="polite" className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusLine state={state} />
            </span>
          </figcaption>
          <ResponseBody state={state} />
        </figure>
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-muted-foreground text-xs">The same call from a terminal</p>
          <div dir="ltr">
            <CommandLine command={curlFor(url, shownRequest, protocolVersion)} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusLine({ state }: { state: CallState }) {
  if (state.phase === "idle") {
    return <span className="text-muted-foreground">Nothing called yet</span>;
  }
  if (state.phase === "calling") {
    return <span className="text-muted-foreground">Calling {state.tool}</span>;
  }
  if (state.phase === "failed") {
    return (
      <>
        <Badge size="sm" variant="red-subtle">
          Not sent
        </Badge>
        <span className="text-muted-foreground">{state.tool}</span>
      </>
    );
  }
  return (
    <>
      <Badge size="sm" variant={OUTCOME_VARIANT[state.outcome]}>
        {OUTCOME_LABEL[state.outcome]}
      </Badge>
      <span className="font-mono text-muted-foreground tabular-nums">
        {state.tool} · {state.status} · {state.ms} ms
      </span>
    </>
  );
}

function ResponseBody({ state }: { state: CallState }) {
  if (state.phase === "idle" || state.phase === "calling") {
    return (
      <p className="m-0 flex flex-1 items-center justify-center p-6 text-center text-muted-foreground text-sm">
        {state.phase === "idle"
          ? "Pick a tool, adjust the arguments, and call it. The response appears here."
          : "Waiting for the server."}
      </p>
    );
  }
  const shown =
    state.phase === "failed"
      ? `The request did not reach the server: ${state.message}`
      : state.shown;
  return (
    <section
      aria-label="Response"
      className="max-h-96 flex-1 overflow-auto"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
      tabIndex={0}
    >
      <pre
        className="m-0 whitespace-pre-wrap break-words p-4 font-mono text-foreground text-ui leading-relaxed"
        dir="ltr"
      >
        <code>{shown}</code>
      </pre>
    </section>
  );
}
