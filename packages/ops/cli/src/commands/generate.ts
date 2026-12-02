import { promises as fs } from "node:fs";
import { join } from "node:path";
import * as p from "@clack/prompts";
import type { Command } from "commander";
import pc from "picocolors";
import { mergeGlobalOptions, type RegisterCommand } from "../utils/commander-types";
import { findMonorepoRootOrExit } from "../utils/delegate";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";

interface GenerateOptions {
  dryRun?: boolean;
  yes?: boolean;
  format?: string;
  interactive?: boolean;
}

interface GenerateAppOptions extends GenerateOptions {
  template?: "nextjs";
  port?: number;
}

interface GenerateComponentOptions extends GenerateOptions {
  variants?: string;
  sizes?: string;
}

interface GeneratePackageOptions extends GenerateOptions {
  category?: string;
}

// Canonical categorized-packages layout — keep in sync with packages/<cat>/
// in the monorepo and CLAUDE.md. Listing them here makes the CLI surface the
// authoritative set when users supply --category.
export const PACKAGE_CATEGORIES = [
  "design",
  "iam",
  "commerce",
  "integrations",
  "platform",
  "ops",
  "ai",
] as const;
type PackageCategory = (typeof PACKAGE_CATEGORIES)[number];

function isPackageCategory(value: string): value is PackageCategory {
  return (PACKAGE_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Resolve where a `nebutra generate package` should be placed.
 * Returns the relative path under the monorepo root (e.g. "packages/iam/foo").
 * Throws with a clear error if --category is missing or invalid.
 */
function resolvePackagePath(packageName: string, category: string | undefined): string {
  if (!category) {
    throw new Error(
      `--category is required. Valid categories: ${PACKAGE_CATEGORIES.join(", ")}. ` +
        `Example: nebutra generate package ${packageName} --category iam`,
    );
  }
  if (!isPackageCategory(category)) {
    throw new Error(
      `Unknown category "${category}". Valid categories: ${PACKAGE_CATEGORIES.join(", ")}.`,
    );
  }
  return `packages/${category}/${packageName}`;
}

/**
 * Template for Next.js app (Next.js 16 + Tailwind v4)
 */
export function getNextjsAppTemplate(
  appName: string,
  options: { port?: number } = {},
): Record<string, string> {
  const pascalCase = appName
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
  const devScript =
    options.port !== undefined && Number.isFinite(options.port)
      ? `next dev --port ${options.port}`
      : "next dev";

  return {
    "package.json": `{
  "name": "@nebutra/${appName}",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "${devScript}",
    "build": "next build",
    "start": "next start",
    "lint": "biome check .",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "next": "catalog:",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@nebutra/ui": "workspace:*",
    "@nebutra/tokens": "workspace:*",
    "@nebutra/icons": "workspace:*"
  },
  "devDependencies": {
    "@types/node": "catalog:",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "catalog:"
  }
}`,
    "tsconfig.json": `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "allowJs": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}`,
    "src/app/layout.tsx": `import type { Metadata } from "next";
import "@nebutra/tokens/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pascalCase}",
  description: "Built with Nebutra",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`,
    "src/app/page.tsx": `export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl tracking-tight">
            Welcome to ${pascalCase}
          </h1>
          <p className="mt-2 text-muted-foreground">
            Built with Nebutra, Next.js 16, and Tailwind v4
          </p>
        </div>
      </div>
    </main>
  );
}`,
    "src/app/globals.css": `@import "tailwindcss";\n`,
  };
}

/**
 * Template for a new package
 */
export function getPackageTemplate(packageName: string): Record<string, string> {
  return {
    "package.json": `{
  "name": "@nebutra/${packageName}",
  "version": "0.0.0",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist", "src"],
  "scripts": {
    "build": "tsup",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "tsup": "catalog:"
  }
}`,
    "tsconfig.json": `{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}`,
    "src/index.ts": `/**
 * @nebutra/${packageName}
 *
 * A modular core package for the Nebutra platform.
 */

export function hello(name: string): string {
  return \`Hello, \${name}!\`;
}`,
  };
}

/**
 * Template for a Hono API route
 */
function getHonoRouteTemplate(routePath: string): Record<string, string> {
  const _routeVar = routePath.replace(/\//g, "_").replace(/-/g, "_");

  return {
    [`src/routes/${routePath}.ts`]: `import { Hono } from "hono";
import { z } from "zod";

type Env = {
  Variables: {
    tenantId?: string;
  };
};

const app = new Hono<Env>();

/**
 * GET /${routePath}
 * Retrieve ${routePath} data
 */
app.get("/", async (c) => {
  return c.json({
    message: "GET /${routePath}",
    data: [],
  });
});

/**
 * POST /${routePath}
 * Create a new ${routePath} record
 */
app.post("/", async (c) => {
  const body = await c.req.json();

  // Validate input with Zod
  const schema = z.object({
    name: z.string().min(2),
    description: z.string().optional(),
  });
  
  const result = schema.safeParse(body);
  if (!result.success) {
    return c.json({ error: "Validation failed", details: result.error.format() }, 400);
  }

  const validated = result.data;

  return c.json(
    {
      id: crypto.randomUUID(),
      ...body,
    },
    { status: 201 }
  );
});

export default app;`,
  };
}

const DEFAULT_VARIANT_CLASSES: Record<string, string> = {
  default: "hover:border-border hover:shadow-sm",
  primary: "border-primary/30 bg-primary/5 text-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "bg-transparent hover:bg-accent hover:text-accent-foreground",
  ghost:
    "border-transparent bg-transparent shadow-none hover:bg-accent hover:text-accent-foreground",
  destructive: "border-destructive/40 bg-destructive/10 text-destructive",
};

const DEFAULT_SIZE_CLASSES: Record<string, string> = {
  xs: "px-2.5 py-1.5 text-xs",
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-3 text-base",
  lg: "px-6 py-4 text-lg",
  xl: "px-8 py-5 text-xl",
};

function formatObjectKey(key: string): string {
  return /^[$A-Z_a-z][$\w]*$/.test(key) ? key : JSON.stringify(key);
}

function toPascalIdentifier(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Template for a UI component with Storybook story
 */
export function getComponentTemplate(
  componentName: string,
  options: { variants?: string; sizes?: string } = {},
): Record<string, string> {
  const fileName = componentName
    .trim()
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase()
    .replace(/^-|-$/g, "");

  const pascalCase = fileName
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
  const camelCase = pascalCase.charAt(0).toLowerCase() + pascalCase.slice(1);

  const parsedVariants = options.variants
    ?.split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const variantNames =
    parsedVariants && parsedVariants.length > 0 ? parsedVariants : ["default", "primary"];

  const parsedSizes = options.sizes
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const sizeNames = parsedSizes && parsedSizes.length > 0 ? parsedSizes : ["sm", "md", "lg"];

  const defaultVariant = variantNames[0] ?? "default";
  const defaultSize = sizeNames.includes("md") ? "md" : (sizeNames[0] ?? "md");

  const variantEntries = variantNames
    .map(
      (variant) =>
        `        ${formatObjectKey(variant)}: "${DEFAULT_VARIANT_CLASSES[variant] ?? "hover:border-border hover:shadow-sm"}",`,
    )
    .join("\n");

  const sizeEntries = sizeNames
    .map(
      (size) =>
        `        ${formatObjectKey(size)}: "${DEFAULT_SIZE_CLASSES[size] ?? "px-4 py-3 text-base"}",`,
    )
    .join("\n");

  const secondaryVariant = variantNames[1] ?? variantNames[0] ?? "default";
  const secondaryStoryName = toPascalIdentifier(secondaryVariant) || "VariantPreview";
  const storySizesJsx = sizeNames
    .map((size) => `      <${pascalCase} size="${size}">${size}</${pascalCase}>`)
    .join("\n");

  return {
    [`src/components/${fileName}.tsx`]: `import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@nebutra/ui/utils";

const ${camelCase}Variants = cva(
  "rounded-card border border-hairline bg-card text-card-foreground shadow-xs transition-[box-shadow,border-color] duration-micro ease-out",
  {
    variants: {
      variant: {
${variantEntries}
      },
      size: {
${sizeEntries}
      },
    },
    defaultVariants: {
      variant: ${JSON.stringify(defaultVariant)},
      size: ${JSON.stringify(defaultSize)},
    },
  }
);

interface ${pascalCase}Props
  extends VariantProps<typeof ${camelCase}Variants> {
  children: ReactNode;
  className?: string;
}

export function ${pascalCase}({
  variant,
  size,
  children,
  className,
}: ${pascalCase}Props) {
  return (
    <div className={cn(${camelCase}Variants({ variant, size }), className)}>
      {children}
    </div>
  );
}`,
    [`src/components/${fileName}.stories.tsx`]: `import type { Meta, StoryObj } from "@storybook/react";
import { ${pascalCase} } from "./${fileName}";

const meta: Meta<typeof ${pascalCase}> = {
  title: "Primitives/${pascalCase}",
  component: ${pascalCase},
  tags: ["autodocs"],
};
export default meta;

type Story = StoryObj<typeof ${pascalCase}>;

export const Default: Story = {
  args: {
    children: "Component content",
  },
};

export const ${secondaryStoryName === "Default" ? "Primary" : secondaryStoryName}: Story = {
  args: {
    variant: ${JSON.stringify(secondaryVariant)},
    children: "${secondaryVariant} variant",
  },
};

export const AllSizes: Story = {
  render: () => (
    <div className="space-y-4">
${storySizesJsx}
    </div>
  ),
};`,
  };
}

/**
 * Determine what files would be created (for dry-run and preview)
 */
async function getFilesToCreate(
  type: string,
  name: string,
  options: GenerateOptions & {
    category?: string;
    port?: number;
    variants?: string;
    sizes?: string;
  },
): Promise<Array<{ path: string; size: number }>> {
  const root = findMonorepoRootOrExit();
  const files: Array<{ path: string; size: number }> = [];

  let templates: Record<string, string> = {};

  switch (type) {
    case "app":
      templates = getNextjsAppTemplate(name, { port: options.port });
      break;
    case "package":
      templates = getPackageTemplate(name);
      break;
    case "route":
      templates = getHonoRouteTemplate(name);
      break;
    case "component":
      templates = getComponentTemplate(name, {
        variants: options.variants,
        sizes: options.sizes,
      });
      break;
    default:
      throw new Error(`Unknown generate type: ${type}`);
  }

  const packageRelPath =
    type === "package" ? resolvePackagePath(name, options.category) : undefined;

  for (const [filePath, content] of Object.entries(templates)) {
    const fullPath =
      type === "app"
        ? join(root, "apps", name, filePath)
        : type === "package"
          ? join(root, packageRelPath ?? `packages/${name}`, filePath)
          : type === "component"
            ? join(root, "packages/design/ui", filePath)
            : join(root, "backends/gateway", filePath);

    files.push({
      path: fullPath,
      size: Buffer.byteLength(content),
    });
  }

  return files;
}

/**
 * Create files for the generated resource
 */
async function createFiles(
  type: string,
  name: string,
  options: { category?: string; port?: number; variants?: string; sizes?: string } = {},
): Promise<Array<string>> {
  const root = findMonorepoRootOrExit();
  const createdFiles: string[] = [];

  let templates: Record<string, string> = {};

  switch (type) {
    case "app":
      templates = getNextjsAppTemplate(name, { port: options.port });
      break;
    case "package":
      templates = getPackageTemplate(name);
      break;
    case "route":
      templates = getHonoRouteTemplate(name);
      break;
    case "component":
      templates = getComponentTemplate(name, {
        variants: options.variants,
        sizes: options.sizes,
      });
      break;
    default:
      throw new Error(`Unknown generate type: ${type}`);
  }

  const packageRelPath =
    type === "package" ? resolvePackagePath(name, options.category) : undefined;

  for (const [filePath, content] of Object.entries(templates)) {
    let fullPath: string;

    if (type === "app") {
      fullPath = join(root, "apps", name, filePath);
    } else if (type === "package") {
      fullPath = join(root, packageRelPath ?? `packages/${name}`, filePath);
    } else if (type === "component") {
      // Component scaffolder targets the UI library under the categorized
      // layout (was `packages/ui` pre-2026-05).
      fullPath = join(root, "packages/design/ui", filePath);
    } else {
      fullPath = join(root, "backends/gateway", filePath);
    }

    // Create directory if it doesn't exist
    const dir = fullPath.substring(0, fullPath.lastIndexOf("/"));
    await fs.mkdir(dir, { recursive: true });

    // Write file
    await fs.writeFile(fullPath, content, "utf-8");
    createdFiles.push(fullPath);
  }

  return createdFiles;
}

/**
 * Generate app command
 */
export async function generateAppCommand(appName: string, options: GenerateAppOptions) {
  if (options.dryRun) {
    const files = await getFilesToCreate("app", appName, options);
    const output = {
      mode: "dry-run",
      timestamp: new Date().toISOString(),
      type: "app",
      name: appName,
      location: `apps/${appName}`,
      files: files.map((f) => ({
        path: f.path,
        sizeBytes: f.size,
      })),
      instructions: [`cd apps/${appName}`, "pnpm install", "pnpm run dev"],
    };

    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    process.exit(ExitCode.DRY_RUN_OK);
  }

  p.intro(pc.bgCyan(pc.black(" nebutra generate app ")));

  const spinner = logger.spinner();

  try {
    spinner.start(`Generating app ${pc.cyan(appName)}...`);

    const files = await createFiles("app", appName, { port: options.port });

    spinner.stop(`Created app ${pc.cyan(appName)}`, 0);

    logger.success(`App created with ${files.length} files`);
    logger.info(`Next steps:`);
    logger.info(`  cd apps/${appName}`);
    logger.info(`  pnpm install`);
    logger.info(`  pnpm run dev`);

    process.exit(ExitCode.SUCCESS);
  } catch (error) {
    spinner.stop(
      `Failed to generate app: ${error instanceof Error ? error.message : "Unknown error"}`,
      1,
    );
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Generate package command — emits a new `@nebutra/<name>` package under
 * the categorized layout `packages/<category>/<name>/`.
 */
export async function generatePackageCommand(packageName: string, options: GeneratePackageOptions) {
  // Validate --category up front so dry-run also surfaces the error.
  let location: string;
  try {
    location = resolvePackagePath(packageName, options.category);
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    process.exit(ExitCode.INVALID_ARGS);
  }

  if (options.dryRun) {
    const files = await getFilesToCreate("package", packageName, options);
    const output = {
      mode: "dry-run",
      timestamp: new Date().toISOString(),
      type: "package",
      name: packageName,
      category: options.category,
      location,
      files: files.map((f) => ({
        path: f.path,
        sizeBytes: f.size,
      })),
    };

    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    process.exit(ExitCode.DRY_RUN_OK);
  }

  p.intro(pc.bgCyan(pc.black(" nebutra generate package ")));

  const spinner = logger.spinner();

  try {
    spinner.start(`Generating package ${pc.cyan(packageName)} in ${pc.dim(location)}...`);

    const files = await createFiles("package", packageName, { category: options.category });

    spinner.stop(`Created package ${pc.cyan(packageName)}`, 0);

    logger.success(`Package created with ${files.length} files`);
    logger.info(`Next steps:`);
    logger.info(`  Edit ${location}/src/index.ts`);
    logger.info(`  Run: pnpm --filter @nebutra/${packageName} build`);

    process.exit(ExitCode.SUCCESS);
  } catch (error) {
    spinner.stop(
      `Failed to generate package: ${error instanceof Error ? error.message : "Unknown error"}`,
      1,
    );
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Generate route command
 */
export async function generateRouteCommand(routePath: string, options: GenerateOptions) {
  if (options.dryRun) {
    const files = await getFilesToCreate("route", routePath, options);
    const output = {
      mode: "dry-run",
      timestamp: new Date().toISOString(),
      type: "route",
      path: routePath,
      location: `backends/gateway/src/routes/${routePath}.ts`,
      files: files.map((f) => ({
        path: f.path,
        sizeBytes: f.size,
      })),
    };

    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    process.exit(ExitCode.DRY_RUN_OK);
  }

  p.intro(pc.bgCyan(pc.black(" nebutra generate route ")));

  const spinner = logger.spinner();

  try {
    spinner.start(`Generating route ${pc.cyan(routePath)}...`);

    const files = await createFiles("route", routePath);

    spinner.stop(`Created route ${pc.cyan(routePath)}`, 0);

    logger.success(`Route created with ${files.length} files`);
    logger.info(`File: backends/gateway/src/routes/${routePath}.ts`);
    logger.info(`Add to your main app.ts: app.route("/${routePath}", routes)`);

    process.exit(ExitCode.SUCCESS);
  } catch (error) {
    spinner.stop(
      `Failed to generate route: ${error instanceof Error ? error.message : "Unknown error"}`,
      1,
    );
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Generate component command
 */
export async function generateComponentCommand(
  componentName: string,
  options: GenerateComponentOptions,
) {
  if (options.dryRun) {
    const files = await getFilesToCreate("component", componentName, options);
    const output = {
      mode: "dry-run",
      timestamp: new Date().toISOString(),
      type: "component",
      name: componentName,
      location: `packages/design/ui/src/components/`,
      files: files.map((f) => ({
        path: f.path,
        sizeBytes: f.size,
      })),
      nextSteps: [
        "Add export to packages/design/ui/src/components/index.ts",
        "Run: pnpm --filter @nebutra/ui typecheck",
        "View in Storybook: pnpm --filter @nebutra/storybook dev",
      ],
    };

    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    process.exit(ExitCode.DRY_RUN_OK);
  }

  p.intro(pc.bgCyan(pc.black(" nebutra generate component ")));

  const spinner = logger.spinner();

  try {
    spinner.start(`Generating component ${pc.cyan(componentName)}...`);

    const files = await createFiles("component", componentName, {
      variants: options.variants,
      sizes: options.sizes,
    });

    spinner.stop(`Created component ${pc.cyan(componentName)}`, 0);

    logger.success(`Component created with ${files.length} files`);
    logger.info(`Files created in packages/design/ui/src/components/`);
    logger.info(`Next steps:`);
    logger.info(`  1. Add export to packages/design/ui/src/components/index.ts`);
    logger.info(`  2. pnpm --filter @nebutra/ui typecheck`);
    logger.info(`  3. pnpm --filter @nebutra/storybook dev`);

    process.exit(ExitCode.SUCCESS);
  } catch (error) {
    spinner.stop(
      `Failed to generate component: ${error instanceof Error ? error.message : "Unknown error"}`,
      1,
    );
    process.exit(ExitCode.ERROR);
  }
}

/**
 * Register generate command with Commander
 */
export const registerGenerateCommand: RegisterCommand = (program) => {
  const generate = program
    .command("generate")
    .description("Scaffold a new app, package, route, or component")
    .alias("gen");

  generate
    .command("app <name>")
    .description("Scaffold a new Next.js app (Next.js 16 + Tailwind v4)")
    .option("--dry-run", "Preview changes without writing files")
    .option("--yes", "Skip all prompts")
    .option("--template <type>", "App template (default: nextjs)", "nextjs")
    .option("--port <number>", "Dev server port")
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await generateAppCommand(name, {
        dryRun: Boolean(options.dryRun),
        yes: Boolean(globalOptions.yes),
        interactive: Boolean(process.stdin.isTTY),
        template: options.template === "nextjs" ? "nextjs" : "nextjs",
        ...(typeof options.port === "string" ? { port: Number(options.port) } : {}),
      });
    });

  generate
    .command("package <name>")
    .description(
      `Scaffold a new categorized package (@nebutra/<name>). Categories: ${PACKAGE_CATEGORIES.join(", ")}`,
    )
    .requiredOption("--category <category>", `Package category: ${PACKAGE_CATEGORIES.join(" | ")}`)
    .option("--dry-run", "Preview changes without writing files")
    .option("--yes", "Skip all prompts")
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await generatePackageCommand(name, {
        category: String(options.category ?? ""),
        dryRun: Boolean(options.dryRun),
        yes: Boolean(globalOptions.yes),
      });
    });

  generate
    .command("route <path>")
    .description("Scaffold a Hono API route in backends/gateway")
    .option("--dry-run", "Preview changes without writing files")
    .option("--yes", "Skip all prompts")
    .action(async (path: string, options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await generateRouteCommand(path, {
        dryRun: Boolean(options.dryRun),
        yes: Boolean(globalOptions.yes),
      });
    });

  generate
    .command("component <name>")
    .description("Scaffold a UI component with Storybook story")
    .option("--dry-run", "Preview changes without writing files")
    .option("--yes", "Skip all prompts")
    .option("--variants <list>", "Comma-separated variant names (e.g., 'primary,secondary')")
    .option("--sizes <list>", "Comma-separated size names (e.g., 'sm,md,lg')")
    .action(async (name: string, options: Record<string, unknown>, command: Command) => {
      const globalOptions = mergeGlobalOptions(options, command);
      await generateComponentCommand(name, {
        dryRun: Boolean(options.dryRun),
        yes: Boolean(globalOptions.yes),
        variants: typeof options.variants === "string" ? options.variants : undefined,
        sizes: typeof options.sizes === "string" ? options.sizes : undefined,
      });
    });
};
