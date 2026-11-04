/**
 * One component example as a StackBlitz project: a plain Vite + React app
 * that installs the published packages from npm and renders the example as
 * `src/App.tsx`.
 *
 * Pure and client-safe. The caller decides which examples may run (see
 * stackblitz-gate.ts) and posts the fields with a form, which is the POST API
 * StackBlitz documents; nothing here needs their SDK.
 */

/** Package name to the exact version that was checked against. */
export type PublishedVersions = Readonly<Record<string, string>>;

export interface AppImport {
  /** Module specifier, e.g. `@nebutra/ui/primitives`. */
  from: string;
  names: readonly string[];
}

export interface StackBlitzProject {
  title: string;
  description: string;
  template: "node";
  files: Record<string, string>;
}

/** Opens the new project with the example file in the editor. */
export const STACKBLITZ_RUN_URL = "https://stackblitz.com/run?file=src%2FApp.tsx";

// The versions the template was last run with in a clean Vite app.
const REACT = "^19.3.1";
const DEV_DEPENDENCIES = {
  "@tailwindcss/vite": "^4.3.4",
  "@types/react": "^19.3.0",
  "@types/react-dom": "^19.3.0",
  "@vitejs/plugin-react": "^6.2.1",
  tailwindcss: "^4.3.4",
  vite: "^8.3.5",
};

const NPM_NAME = /^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/u;

/** The example as a module: its imports, then the JSX as the default export. */
export function appModule({
  imports,
  jsx,
}: {
  imports: readonly AppImport[];
  jsx: string;
}): string {
  const bySource = new Map<string, Set<string>>();
  for (const { from, names } of imports) {
    const set = bySource.get(from) ?? new Set<string>();
    for (const name of names) set.add(name);
    bySource.set(from, set);
  }
  const lines = [...bySource]
    .filter(([, names]) => names.size > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([from, names]) => `import { ${[...names].sort().join(", ")} } from "${from}";`);

  const body = jsx
    .trim()
    .split("\n")
    .map((line) => (line.trim() ? `      ${line}` : ""))
    .join("\n");

  return [
    ...lines,
    ...(lines.length > 0 ? [""] : []),
    "export default function App() {",
    "  return (",
    "    <>",
    body,
    "    </>",
    "  );",
    "}",
    "",
  ].join("\n");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function stackblitzProject({
  title,
  description,
  name,
  app,
  versions,
}: {
  title: string;
  description: string;
  /** npm package name for the project. */
  name: string;
  /** `src/App.tsx`, from `appModule`. */
  app: string;
  versions: PublishedVersions;
}): StackBlitzProject {
  if (!NPM_NAME.test(name) || name.length > 214) {
    throw new Error(`[apps/design/stackblitz] "${name}" is not a valid npm package name`);
  }

  const manifest = {
    name,
    private: true,
    version: "0.0.0",
    type: "module",
    scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
    dependencies: { ...versions, react: REACT, "react-dom": REACT },
    devDependencies: DEV_DEPENDENCIES,
    stackblitz: { startCommand: "npm run dev" },
  };

  const html = [
    "<!doctype html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="UTF-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '    <link rel="icon" href="data:," />',
    `    <title>${escapeHtml(title)}</title>`,
    "  </head>",
    "  <body>",
    '    <div id="root"></div>',
    '    <script type="module" src="/src/main.tsx"></script>',
    "  </body>",
    "</html>",
    "",
  ].join("\n");

  const viteConfig = [
    'import tailwindcss from "@tailwindcss/vite";',
    'import react from "@vitejs/plugin-react";',
    'import { defineConfig } from "vite";',
    "",
    "export default defineConfig({",
    "  plugins: [react(), tailwindcss()],",
    "  // The ui package bundles next/image, which reads process.env in the",
    "  // browser. Next defines it; a plain Vite app has to.",
    '  define: { "process.env": {} },',
    "});",
    "",
  ].join("\n");

  const tsconfig = {
    compilerOptions: {
      target: "ES2022",
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      module: "ESNext",
      moduleResolution: "bundler",
      jsx: "react-jsx",
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: ["vite/client"],
    },
    include: ["src"],
  };

  const main = [
    'import { ThemeProvider } from "@nebutra/tokens";',
    'import { StrictMode } from "react";',
    'import { createRoot } from "react-dom/client";',
    'import App from "./App";',
    'import "./index.css";',
    "",
    "// biome-ignore lint/style/noNonNullAssertion: index.html always has #root.",
    'createRoot(document.getElementById("root")!).render(',
    "  <StrictMode>",
    '    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>',
    '      <main className="flex min-h-svh flex-wrap items-center justify-center gap-4 bg-background p-8 text-foreground">',
    "        <App />",
    "      </main>",
    "    </ThemeProvider>",
    "  </StrictMode>,",
    ");",
    "",
  ].join("\n");

  const css = [
    '@import "@nebutra/ui/styles.css";',
    "",
    "/* The published styles scan the ui source for class names, and npm ships",
    "   only the built files, so point Tailwind at those too. */",
    '@source "../node_modules/@nebutra/ui/dist";',
    '@source "../node_modules/@nebutra/icons/dist";',
    "",
  ].join("\n");

  return {
    title,
    description,
    template: "node",
    files: {
      "index.html": html,
      "package.json": json(manifest),
      "src/App.tsx": app,
      "src/index.css": css,
      "src/main.tsx": main,
      "tsconfig.json": json(tsconfig),
      "vite.config.ts": viteConfig,
    },
  };
}

/** The project as the `name=value` pairs the POST API reads. */
export function stackblitzFormFields(project: StackBlitzProject): [string, string][] {
  return [
    ["project[title]", project.title],
    ["project[description]", project.description],
    ["project[template]", project.template],
    ...Object.entries(project.files).map(([path, content]): [string, string] => [
      `project[files][${path}]`,
      content,
    ]),
  ];
}
