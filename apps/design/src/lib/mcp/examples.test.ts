import { describe, expect, it } from "vitest";
import { COMPONENTS } from "@/lib/components/registry";
import { demoExamples, extractExamples } from "./examples";

const FIXTURE = `
"use client";
import { Button } from "@nebutra/ui/primitives";
import { DemoPage, State } from "../demo-kit";

export default function Demo({ derived }) {
  const count = 3;
  return (
    <DemoPage>
      <State id="plain" title="Plain" note="A note." code={\`<Button>Go</Button>\`}>
        <Button>Go</Button>
      </State>
      <div>
        <State
          code={\`<Button
  variant="outline"
>
  Go
</Button>\`}
          id="nested"
          note={\`All \${count} variants.\`}
          title="Nested and multi-line"
        >
          <Button variant="outline">Go</Button>
        </State>
      </div>
      <State code={\`<Button size="\${count}" />\`} id="dynamic" title="Dynamic code">
        <Button />
      </State>
      <State breaks="A missing label." id="no-code" title="No code">
        <Button />
      </State>
      <State code={"<Button disabled />"} id="expression" note={<em>rich</em>} title="Expression string" />
      <State id={name} title="Computed id" />
    </DemoPage>
  );
}
`;

describe("extractExamples", () => {
  const examples = extractExamples(FIXTURE);

  it("keeps every example whose id and title are written out in the source", () => {
    expect(examples.map((e) => e.id)).toEqual([
      "plain",
      "nested",
      "dynamic",
      "no-code",
      "expression",
    ]);
  });

  it("reads string, template and expression-wrapped attributes", () => {
    expect(examples[0]).toEqual({
      id: "plain",
      title: "Plain",
      note: "A note.",
      breaks: null,
      code: "<Button>Go</Button>",
    });
    expect(examples[1]?.code).toBe('<Button\n  variant="outline"\n>\n  Go\n</Button>');
    expect(examples[4]?.code).toBe("<Button disabled />");
    expect(examples[3]?.breaks).toBe("A missing label.");
  });

  it("drops text it cannot read statically rather than printing half of it", () => {
    expect(examples[1]?.note).toBeNull();
    expect(examples[2]?.code).toBeNull();
    expect(examples[3]?.code).toBeNull();
    expect(examples[4]?.note).toBeNull();
  });
});

describe("demoExamples", () => {
  it("reads the snippets the Button page shows beside its examples", () => {
    const examples = demoExamples("button");
    expect(examples.find((e) => e.id === "variants")?.code).toBe(
      '<Button variant="outline">Deploy</Button>',
    );
  });

  it("finds a demo file for every registered component", () => {
    for (const entry of COMPONENTS) {
      expect(() => demoExamples(entry.slug), entry.slug).not.toThrow();
    }
  });
});
