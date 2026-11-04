import { describe, expect, it } from "vitest";
import { appModule } from "./stackblitz";
import { type PublishedExports, publishedVersions, runnableExample } from "./stackblitz-gate";

const published: PublishedExports = {
  checked: "2026-11-04",
  registry: "https://registry.npmjs.org",
  packages: {
    "@nebutra/icons": { version: "4.0.1", files: [], entries: { ".": ["ArrowRight", "Plus"] } },
    "@nebutra/tokens": {
      version: "4.0.1",
      files: ["./styles.css"],
      entries: { ".": ["ThemeProvider"] },
    },
    "@nebutra/ui": {
      version: "4.0.1",
      files: ["./styles.css"],
      entries: {
        "./primitives": ["Button", "Input", "Table"],
        "./layout": ["PageHeader"],
      },
    },
  },
};

const demoSource = `"use client";
import { ArrowRight, Plus } from "@nebutra/icons";
import { Button, ButtonLink, Input, Table } from "@nebutra/ui/primitives";
import * as React from "react";
import { Row, State } from "../demo-kit";
`;

const gate = (code: string | null, covers: string[] = []) =>
  runnableExample({
    code,
    demoSource,
    fallbackImportPath: "@nebutra/ui/primitives",
    covers,
    published,
  });

describe("runnableExample", () => {
  it("turns a snippet into an App that imports what the demo module imports", () => {
    const code =
      "<Button prefix={<Plus />}>New project</Button>\n<Button suffix={<ArrowRight />}>Continue</Button>";
    const result = gate(code);
    expect(result).toEqual({
      runnable: true,
      imports: [
        { from: "@nebutra/icons", names: ["ArrowRight", "Plus"] },
        { from: "@nebutra/ui/primitives", names: ["Button"] },
      ],
      app: appModule({
        imports: [
          { from: "@nebutra/icons", names: ["ArrowRight", "Plus"] },
          { from: "@nebutra/ui/primitives", names: ["Button"] },
        ],
        jsx: code,
      }),
    });
  });

  it("has nothing to run without a snippet", () => {
    expect(gate(null)).toMatchObject({ runnable: false, reason: "no-snippet" });
  });

  it("refuses a value the snippet uses but never defines", () => {
    expect(gate("<Button loading={isSaving}>Save changes</Button>")).toEqual({
      runnable: false,
      reason: "unbound",
      detail: "isSaving",
    });
  });

  it("refuses statements, which are usage notes and not a tree to render", () => {
    const code = 'const toasts = useToasts();\n\ntoasts.success("Deployment promoted");';
    expect(gate(code)).toMatchObject({ runnable: false, reason: "not-jsx" });
  });

  it("refuses a snippet that does not parse", () => {
    expect(gate("<Button>Save")).toMatchObject({ runnable: false, reason: "not-jsx" });
  });

  it("refuses an ellipsis standing in for children", () => {
    expect(gate("<Table>…</Table>")).toMatchObject({ runnable: false, reason: "placeholder" });
    expect(gate("<Table>\n  ...\n</Table>")).toMatchObject({
      runnable: false,
      reason: "placeholder",
    });
  });

  it("allows an ellipsis inside a string", () => {
    expect(gate('<Input placeholder="Type a command or search..." />')).toMatchObject({
      runnable: true,
    });
  });

  it("refuses a name the published package does not export", () => {
    expect(gate('<ButtonLink href="/docs">Docs</ButtonLink>')).toEqual({
      runnable: false,
      reason: "unpublished",
      detail: "ButtonLink from @nebutra/ui/primitives",
    });
  });

  it("finds a name the demo module does not import through the page's own exports", () => {
    const result = runnableExample({
      code: '<PageHeader title="Billing" />',
      demoSource: "",
      fallbackImportPath: "@nebutra/ui/layout",
      covers: ["PageHeader"],
      published,
    });
    expect(result).toMatchObject({
      runnable: true,
      imports: [{ from: "@nebutra/ui/layout", names: ["PageHeader"] }],
    });
  });

  it("resolves a compound part through its root", () => {
    const result = gate("<Table>\n  <Table.Body>\n    <Table.Row />\n  </Table.Body>\n</Table>");
    expect(result).toMatchObject({
      runnable: true,
      imports: [{ from: "@nebutra/ui/primitives", names: ["Table"] }],
    });
  });

  it("lets HTML elements, callback parameters, object keys and globals through", () => {
    const code = [
      '<div className="flex">',
      "  <Button onClick={(event) => event.preventDefault()} style={{ width: Math.max(1, 2) }}>",
      "    Save",
      "  </Button>",
      "  <Input value={undefined} onChange={({ target }) => target.value} />",
      "</div>",
    ].join("\n");
    expect(gate(code)).toMatchObject({ runnable: true });
  });

  it("refuses a name that only exists in the demo kit", () => {
    expect(gate("<Row><Button>Save</Button></Row>")).toEqual({
      runnable: false,
      reason: "unbound",
      detail: "Row",
    });
  });
});

describe("publishedVersions", () => {
  it("pins each checked package to the version its exports were read from", () => {
    expect(publishedVersions(published)).toEqual({
      "@nebutra/icons": "4.0.1",
      "@nebutra/tokens": "4.0.1",
      "@nebutra/ui": "4.0.1",
    });
  });
});
