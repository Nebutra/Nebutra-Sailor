import { readFileSync } from "node:fs";
import ts from "typescript";
import { requireRepoFile } from "./repo";

/**
 * The usage snippets a component page shows beside its examples.
 *
 * Each example on a page is a `<State id title note breaks code>` in the
 * component's demo module: `note` says what to look for, `breaks` names the
 * failure the example is there to catch, and `code` is the snippet a reader
 * copies (see `demo-kit.tsx`). Not every example has a snippet.
 * The demo modules are client components, so they are not imported here: the
 * attributes are read out of the source with the TypeScript parser. Only what
 * is written out literally is kept — a snippet assembled at render time from a
 * variable is skipped rather than printed with a hole in it.
 */

export interface DemoExample {
  id: string;
  title: string;
  /** Null when the page has none, or it is not a literal (it interpolates, or is JSX). */
  note: string | null;
  breaks: string | null;
  /** Null when the example has no snippet, or the snippet is built at render time. */
  code: string | null;
}

const DEMOS_DIR = "apps/design/src/lib/components/demos";

function literal(initializer: ts.JsxAttributeValue | undefined): string | null {
  if (!initializer) return null;
  if (ts.isStringLiteral(initializer)) return initializer.text;
  if (ts.isJsxExpression(initializer)) {
    const expression = initializer.expression;
    if (
      expression &&
      (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression))
    ) {
      return expression.text;
    }
  }
  return null;
}

function attributes(element: ts.JsxOpeningLikeElement): Map<string, string | null> {
  const out = new Map<string, string | null>();
  for (const property of element.attributes.properties) {
    if (!ts.isJsxAttribute(property)) continue;
    out.set(property.name.getText(), literal(property.initializer));
  }
  return out;
}

export function extractExamples(source: string, fileName = "demo.tsx"): DemoExample[] {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const out: DemoExample[] = [];

  function visit(node: ts.Node) {
    const opening = ts.isJsxElement(node)
      ? node.openingElement
      : ts.isJsxSelfClosingElement(node)
        ? node
        : null;
    if (opening && opening.tagName.getText() === "State") {
      const attrs = attributes(opening);
      const id = attrs.get("id");
      const title = attrs.get("title");
      if (id && title) {
        out.push({
          id,
          title,
          note: attrs.get("note") ?? null,
          breaks: attrs.get("breaks") ?? null,
          code: attrs.get("code") ?? null,
        });
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(file);
  return out;
}

/** The examples on `/components/<slug>`, from its demo module. */
export function demoExamples(slug: string): DemoExample[] {
  if (!/^[a-z0-9-]+$/u.test(slug)) throw new Error(`[apps/design/mcp] bad demo slug "${slug}"`);
  const path = requireRepoFile(`${DEMOS_DIR}/${slug}.tsx`);
  return extractExamples(readFileSync(path, "utf8"), path);
}
