import ts from "typescript";
import { type AppImport, appModule, type PublishedVersions } from "./stackblitz";

/**
 * Which examples may offer Open in StackBlitz.
 *
 * The project installs the packages from npm, and npm lags the source this
 * site renders. An example is runnable only when its snippet is a complete
 * JSX tree and every name in it resolves to an export of the version that is
 * published, as read by `scripts/stackblitz-published.mjs`. Everything else
 * keeps its copy button and loses nothing.
 *
 * Server only: it parses with TypeScript.
 */

/** `stackblitz-published.generated.json`. */
export interface PublishedExports {
  checked: string;
  registry: string;
  packages: Record<
    string,
    {
      version: string;
      /** Non-module subpaths, e.g. `./styles.css`. */
      files: string[];
      /** Subpath (`.`, `./primitives`) to its runtime export names. */
      entries: Record<string, string[]>;
    }
  >;
}

export type GateReason =
  /** The example has no literal snippet. */
  | "no-snippet"
  /** The snippet does not parse as JSX, or has statements beside it. */
  | "not-jsx"
  /** An ellipsis stands in for children the reader fills in. */
  | "placeholder"
  /** A value or component the snippet never defines and the packages do not export. */
  | "unbound"
  /** The name exists in the source but not in the published version. */
  | "unpublished";

export type GateResult =
  | { runnable: true; app: string; imports: AppImport[] }
  | { runnable: false; reason: GateReason; detail?: string };

// Browser and language globals a snippet may use without importing them.
const GLOBALS = new Set([
  "Array",
  "Boolean",
  "Date",
  "Infinity",
  "JSON",
  "Math",
  "NaN",
  "Number",
  "Object",
  "String",
  "undefined",
]);

const PLACEHOLDER = /…|\.\.\./u;

export function publishedVersions(published: PublishedExports): PublishedVersions {
  return Object.fromEntries(
    Object.entries(published.packages).map(([name, pkg]) => [name, pkg.version]),
  );
}

/** `@nebutra/ui/primitives` to `["@nebutra/ui", "./primitives"]`. */
function splitSpecifier(specifier: string): [string, string] {
  const parts = specifier.split("/");
  const size = specifier.startsWith("@") ? 2 : 1;
  const rest = parts.slice(size).join("/");
  return [parts.slice(0, size).join("/"), rest ? `./${rest}` : "."];
}

/** Names the demo module imports, unaliased, from a published package. */
function demoImports(source: string, published: PublishedExports): Map<string, string> {
  const out = new Map<string, string>();
  const file = ts.createSourceFile(
    "demo.tsx",
    source,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX,
  );
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
      continue;
    const from = statement.moduleSpecifier.text;
    if (!published.packages[splitSpecifier(from)[0]]) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings) || statement.importClause?.isTypeOnly) continue;
    for (const element of bindings.elements) {
      if (element.propertyName || element.isTypeOnly) continue;
      out.set(element.name.text, from);
    }
  }
  return out;
}

function bindingNames(name: ts.BindingName, into: Set<string>) {
  if (ts.isIdentifier(name)) {
    into.add(name.text);
    return;
  }
  for (const element of name.elements) {
    if (ts.isBindingElement(element)) bindingNames(element.name, into);
  }
}

/** True when this identifier is a name the snippet reads, not a key or a member. */
function isReference(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return false;
  if (ts.isJsxAttribute(parent)) return false;
  if (ts.isBindingElement(parent) && (parent.name === node || parent.propertyName === node)) {
    return false;
  }
  if (ts.isParameter(parent) && parent.name === node) return false;
  if (ts.isVariableDeclaration(parent) && parent.name === node) return false;
  if (ts.isFunctionDeclaration(parent) || ts.isFunctionExpression(parent))
    return parent.name !== node;
  if (ts.isJsxClosingElement(parent)) return false;
  if (
    (ts.isJsxOpeningElement(parent) || ts.isJsxSelfClosingElement(parent)) &&
    parent.tagName === node
  ) {
    // Lower-case tags are HTML elements.
    return /^[A-Z]/u.test(node.text);
  }
  return true;
}

export function runnableExample({
  code,
  demoSource,
  fallbackImportPath,
  covers,
  published,
}: {
  code: string | null;
  /** The demo module the example lives in, for its imports. */
  demoSource: string;
  /** The entry's group import path, for the names the page documents. */
  fallbackImportPath: string;
  /** The exports the page documents (`ComponentEntry.covers`). */
  covers: readonly string[];
  published: PublishedExports;
}): GateResult {
  if (code === null || !code.trim()) return { runnable: false, reason: "no-snippet" };

  const wrapped = `<>\n${code}\n</>;\n`;
  const { diagnostics = [] } = ts.transpileModule(wrapped, {
    fileName: "snippet.tsx",
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve },
  });
  const file = ts.createSourceFile(
    "snippet.tsx",
    wrapped,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const [only, ...rest] = file.statements;
  if (
    diagnostics.length > 0 ||
    rest.length > 0 ||
    !only ||
    !ts.isExpressionStatement(only) ||
    !ts.isJsxFragment(only.expression)
  ) {
    return { runnable: false, reason: "not-jsx" };
  }
  // Anything written between the top-level elements is a statement the
  // parser read as text.
  if (only.expression.children.some((child) => ts.isJsxText(child) && child.text.trim())) {
    return { runnable: false, reason: "not-jsx" };
  }

  const bound = new Set<string>();
  const references: string[] = [];
  let placeholder = false;
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && PLACEHOLDER.test(node.text)) placeholder = true;
    if (ts.isParameter(node) || ts.isVariableDeclaration(node)) bindingNames(node.name, bound);
    if (ts.isIdentifier(node) && isReference(node)) references.push(node.text);
    ts.forEachChild(node, visit);
  };
  visit(only.expression);
  if (placeholder) return { runnable: false, reason: "placeholder" };

  const imported = demoImports(demoSource, published);
  const bySource = new Map<string, Set<string>>();
  for (const name of references) {
    if (bound.has(name) || GLOBALS.has(name)) continue;
    const from = imported.get(name) ?? (covers.includes(name) ? fallbackImportPath : null);
    if (!from) return { runnable: false, reason: "unbound", detail: name };
    const [pkg, entry] = splitSpecifier(from);
    if (!published.packages[pkg]?.entries[entry]?.includes(name)) {
      return { runnable: false, reason: "unpublished", detail: `${name} from ${from}` };
    }
    const names = bySource.get(from) ?? new Set<string>();
    names.add(name);
    bySource.set(from, names);
  }

  const imports = [...bySource]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([from, names]) => ({ from, names: [...names].sort() }));
  return { runnable: true, imports, app: appModule({ imports, jsx: code }) };
}
