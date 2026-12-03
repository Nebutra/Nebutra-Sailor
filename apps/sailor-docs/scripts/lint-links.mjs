import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const yaml = require("js-yaml");

// next-validate-link currently reaches gray-matter's js-yaml v3 API surface.
// Patch the removed aliases before dynamically importing it under js-yaml v4.
Object.defineProperty(yaml, "safeLoad", { value: yaml.load, configurable: true, writable: true });
Object.defineProperty(yaml, "safeDump", { value: yaml.dump, configurable: true, writable: true });

const { readFiles, validateFiles } = await import("next-validate-link");

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultLanguage = "en";

// Always resolve content relative to apps/sailor-docs regardless of caller CWD
// (supports both `node apps/sailor-docs/scripts/lint-links.mjs` from repo root
// and `pnpm --filter @nebutra/sailor-docs lint:links`).
const files = await readFiles(path.join(appRoot, "content/docs/**/*.{md,mdx}"), {
  pathToUrl,
});

if (files.length === 0) {
  console.error(`sailor-docs link lint error: no MDX files found under ${appRoot}/content/docs.`);
  process.exit(1);
}

// Build the exact set of real public docs URLs (NO `/docs/*` double-prefix,
// NO `/en/*` hidden-locale prefix, NO catch-all regex fallback, and NO
// folder-prefix guessing for directories without an `index.mdx`).
const scanned = {
  urls: new Map(),
  fallbackUrls: [],
};

for (const file of files) {
  const route = pathToUrl(file.path);
  if (!route) {
    continue;
  }
  scanned.urls.set(route, {});
}

const results = await validateFiles(files, {
  scanned,
  markdown: {
    components: {
      Card: { attributes: ["href"] },
      Link: { attributes: ["href"] },
      a: { attributes: ["href"] },
    },
  },
  checkRelativePaths: "as-url",
  whitelist: (url) =>
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("mailto:") ||
    url.startsWith("tel:") ||
    url.startsWith("#"),
});

const invalidFiles = results.filter((result) => result.errors.length > 0);
const invalidLinks = invalidFiles.reduce((total, result) => total + result.errors.length, 0);

if (invalidLinks === 0) {
  // biome-ignore lint/suspicious/noConsole: CLI lint script - stdout is expected.
  console.log(`sailor-docs link lint passed (${files.length} files scanned, 0 broken links).`);
  process.exit(0);
}

console.error(
  `sailor-docs link lint failed: found ${invalidLinks} broken internal link(s) across ${invalidFiles.length} file(s):`,
);

for (const result of invalidFiles) {
  const displayPath = path.relative(appRoot, result.file).split(path.sep).join("/");
  for (const error of result.errors) {
    const reason = error.reason instanceof Error ? error.reason.message : error.reason;
    console.error(`  ${displayPath}:${error.line}:${error.column}  ${error.url}  (${reason})`);
  }
}

process.exit(1);

function pathToUrl(filePath) {
  const relativePath = path.relative(appRoot, path.resolve(filePath)).split(path.sep).join("/");
  const match = /^content\/docs\/([^/]+)\/(.+)\.mdx?$/.exec(relativePath);
  if (!match) {
    return undefined;
  }

  const [, lang, slugPath] = match;
  const slug = slugPath.replace(/\/index$/, "").replace(/^index$/, "");

  if (lang === defaultLanguage) {
    return slug ? `/${slug}` : "/";
  }
  return slug ? `/${lang}/${slug}` : `/${lang}`;
}
