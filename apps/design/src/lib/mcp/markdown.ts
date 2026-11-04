import type { ApiBlockDoc, ComponentDoc, PropDoc } from "./schema";

/**
 * A component page as markdown, for the `design://components/{slug}` resource.
 *
 * Same sections, same order as the page: install and import, variants, API,
 * examples, keyboard and accessibility, do and don't, used in. An agent that
 * attaches the resource to its context reads what a person reads on the page,
 * from the same catalog entry `get_component` returns.
 */

/** A table cell: one line, pipes escaped, so a union type cannot break the row. */
function cell(text: string): string {
  return text.replace(/\s*\n\s*/gu, " ").replace(/\|/gu, "\\|");
}

function fence(code: string, lang = "tsx"): string {
  // A snippet that itself holds a fence gets a longer one.
  const ticks = code.includes("```") ? "````" : "```";
  return `${ticks}${lang}\n${code}\n${ticks}`;
}

function propRows(props: readonly PropDoc[]): string[] {
  return [
    "| Prop | Type | Default | Description |",
    "| --- | --- | --- | --- |",
    ...props.map((prop) => {
      const name = `${prop.name}${prop.required ? "" : "?"}`;
      const description = [
        prop.deprecated !== null
          ? `Deprecated${prop.deprecated ? `: ${prop.deprecated}` : "."}`
          : "",
        prop.description,
      ]
        .filter(Boolean)
        .join(" ");
      return `| ${cell(name)} | \`${cell(prop.typeFull ?? prop.type)}\` | ${prop.default ? `\`${cell(prop.default)}\`` : ""} | ${cell(description)} |`;
    }),
  ];
}

function apiBlock(block: Omit<ApiBlockDoc, "parts">, level: string): string[] {
  const out = [`${level} ${block.name}`, ""];
  if (block.description) out.push(block.description, "");
  for (const signature of block.signatures) out.push(fence(signature, "ts"), "");
  if (block.props.length) out.push(...propRows(block.props), "");
  if (block.members.length) out.push("Returns:", "", ...propRows(block.members), "");
  if (block.inherited.length) {
    const sources = block.inherited.map((group) => `${group.source} (${group.count})`).join(", ");
    out.push(`Also accepts the props of ${sources}.`, "");
  }
  return out;
}

export function componentMarkdown(component: ComponentDoc): string {
  const out: string[] = [`# ${component.name}`, "", component.blurb, ""];
  out.push(`Page: ${component.url}`, `Source: \`${component.sourceFile}\``, "");

  out.push("## Install", "", fence(component.install, "sh"), "", fence(component.importLine), "");

  if (component.variants.length) {
    out.push("## Variants", "");
    for (const axis of component.variants) {
      const values = axis.values.map((value) => `\`${value}\``).join(", ");
      out.push(`- ${axis.axis}: ${values}${axis.default ? ` (default \`${axis.default}\`)` : ""}`);
    }
    out.push("");
  }

  out.push("## API", "", "Read from the TypeScript types when the site is built.", "");
  for (const block of component.api) {
    out.push(...apiBlock(block, "###"));
    for (const part of block.parts) out.push(...apiBlock(part, "####"));
  }
  if (component.unresolved.length) {
    out.push(`Not resolved from the types: ${component.unresolved.join(", ")}.`, "");
  }

  if (component.examples.length) {
    out.push("## Examples", "");
    for (const example of component.examples) {
      out.push(`### ${example.title}`, "");
      if (example.note) out.push(example.note, "");
      if (example.breaks) out.push(`Catches: ${example.breaks}`, "");
      if (example.code) out.push(fence(example.code), "");
    }
  }

  if (component.keyboard.length || component.accessibility.length) {
    out.push("## Keyboard and accessibility", "");
    if (component.keyboard.length) {
      out.push("| Keys | Does |", "| --- | --- |");
      for (const row of component.keyboard) {
        out.push(`| ${cell(row.keys.join(" or "))} | ${cell(row.does)} |`);
      }
      out.push("");
    }
    for (const item of component.accessibility) out.push(`- **${item.title}** ${item.body}`);
    if (component.accessibility.length) out.push("");
  }

  const rules = (heading: string, list: ComponentDoc["dos"]) => {
    if (!list.length) return;
    out.push(`## ${heading}`, "");
    for (const rule of list) {
      out.push(`- **${rule.title}** ${rule.body}`);
      if (rule.code) out.push("", fence(rule.code), "");
    }
    out.push("");
  };
  rules("Do", component.dos);
  rules("Don't", component.donts);

  const used = component.usedIn;
  out.push(
    "## Used in",
    "",
    `${used.importSites} import sites, #${used.rank} of ${used.of} documented components. Counted ${used.measured}. ${used.method}`,
    "",
  );

  if (component.registry.length) {
    out.push("## Registry demos", "");
    for (const item of component.registry) out.push(`- ${item.name}: \`${item.install}\``);
    out.push("");
  }

  return `${out.join("\n").trimEnd()}\n`;
}
