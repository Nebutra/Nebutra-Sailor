import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import Ajv from "ajv";
import { describe, expect, it } from "vitest";
import { FRAME_FILE, TEMPLATES, templateBySlug, templateUsage } from "./templates";
import {
  FRAME_ITEM,
  REGISTRY_NAME,
  type RegistryFile,
  type RegistryItem,
  registryIndex,
  registryItem,
  registryItemNames,
  registryItemUrl,
  registryRouteFiles,
  registryWrites,
  SYSTEM_VERSION,
  shadcnAddCommands,
  systemReleased,
  templateDocs,
  templateNextSteps,
} from "./templates-registry";
import indexSchema from "./templates-registry-schema/registry.json";
import itemSchema from "./templates-registry-schema/registry-item.json";
import TEMPLATE_SOURCES from "./templates-source.generated.json";

/*
 * The schemas are shadcn's own, vendored from https://ui.shadcn.com/schema/
 * (registry.json, registry-item.json; fetched 2026-11-04) so the test runs
 * offline. The CLI validates with zod schemas generated from the same source.
 */
const ITEM_SCHEMA_URL = "https://ui.shadcn.com/schema/registry-item.json";
const ajv = new Ajv({ allErrors: true, strict: false });
// Both name draft-07 by its https URL; Ajv ships it under http, so the
// meta-schema line is dropped and Ajv's own draft-07 applies.
const { $schema: _item, ...itemRules } = itemSchema;
const { $schema: _index, ...indexRules } = indexSchema;
ajv.addSchema(itemRules, ITEM_SCHEMA_URL);
const validateItem = ajv.getSchema(ITEM_SCHEMA_URL);
const validateIndex = ajv.compile(indexRules);

const ORIGIN = "https://design.example.com";
const SOURCES: Readonly<Record<string, string>> = TEMPLATE_SOURCES;
const REPO = join(__dirname, "../../../..");

/** React and Next come with the app the item is added to; listing them would reinstall them. */
const FRAMEWORK = new Set(["react", "react-dom", "next"]);

function item(name: string): RegistryItem {
  const found = registryItem(name, SOURCES, ORIGIN);
  if (!found) throw new Error(`no registry item ${name}`);
  return found;
}

const ALL = registryItemNames().map(item);

function importsOf(src: string): string[] {
  return [
    ...src.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    ...src.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
    ...src.matchAll(/^\s*import\s+["']([^"']+)["']/gm),
  ].map((m) => m[1] as string);
}

/** `@scope/name/sub` -> `@scope/name`; `name/sub` -> `name`. */
function packageOf(spec: string): string {
  const parts = spec.split("/");
  return spec.startsWith("@") ? `${parts[0]}/${parts[1]}` : (parts[0] as string);
}

/** `@nebutra/ui@^4.1.0` -> `@nebutra/ui`. */
function dependencyName(dependency: string): string {
  const at = dependency.lastIndexOf("@");
  return at > 0 ? dependency.slice(0, at) : dependency;
}

/** The file an `@/...` import lands on, given the targets shadcn writes (`@/` is the project root or src/). */
function aliasTarget(spec: string): string {
  return `${spec.replace(/^@\//, "")}.tsx`;
}

describe("registry items", () => {
  it("serve the frame and every template under unique URL-safe names", () => {
    const names = registryItemNames();
    expect(names).toEqual([FRAME_ITEM, ...TEMPLATES.map((t) => t.slug)]);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
    // `/r/registry.json` is the index, so no item may take its name.
    expect(names).not.toContain("registry");
  });

  it("are valid against shadcn's registry-item schema", () => {
    expect(validateItem).toBeDefined();
    // The check is live: a page file without a target is what shadcn rejects.
    const broken = item("auth");
    const { target: _, ...untargeted } = broken.files[1] as RegistryFile;
    expect(validateItem?.({ ...broken, files: [broken.files[0], untargeted] })).toBe(false);
    for (const entry of ALL) {
      const valid = validateItem?.(entry);
      expect(validateItem?.errors ?? [], entry.name).toEqual([]);
      expect(valid, entry.name).toBe(true);
      expect(entry.$schema).toBe(ITEM_SCHEMA_URL);
    }
  });

  it("make an app template a block: its file, its page at the route, the frame by URL", () => {
    const entry = item("search-table");
    expect(entry.type).toBe("registry:block");
    expect(entry.title).toBe("Search table");
    expect(entry.categories).toEqual(["lists"]);
    expect(entry.registryDependencies).toEqual([`${ORIGIN}/r/app-frame.json`]);
    expect(entry.files.map(({ content: _, ...file }) => file)).toEqual([
      {
        path: "templates/search-table.tsx",
        type: "registry:component",
        target: "templates/search-table.tsx",
      },
      {
        path: "app/deployments/page.tsx",
        type: "registry:page",
        target: "app/deployments/page.tsx",
      },
    ]);
  });

  it("give a bare template no frame", () => {
    const entry = item("auth");
    expect(entry.registryDependencies).toBeUndefined();
    expect(entry.files.map((f) => f.target)).toEqual([
      "templates/auth.tsx",
      "app/sign-in/page.tsx",
    ]);
    expect(entry.files[1]?.content).not.toContain("AppFrame");
  });

  it("make the frame a component of its own that the app templates share", () => {
    const entry = item(FRAME_ITEM);
    expect(entry.type).toBe("registry:component");
    expect(entry.registryDependencies).toBeUndefined();
    expect(entry.files).toEqual([
      {
        path: `templates/${FRAME_FILE}`,
        type: "registry:component",
        target: `templates/${FRAME_FILE}`,
        content: SOURCES[FRAME_FILE],
      },
    ]);
    const sharing = TEMPLATES.filter((t) => t.frame === "app").map((t) => item(t.slug));
    for (const entry of sharing) {
      expect(entry.registryDependencies, entry.name).toEqual([registryItemUrl(ORIGIN, FRAME_ITEM)]);
      expect(entry.files.map((f) => f.target)).not.toContain(`templates/${FRAME_FILE}`);
    }
  });

  it("ship the bundled source as the template file and templateUsage() as the page", () => {
    for (const template of TEMPLATES) {
      const [component, page] = item(template.slug).files;
      expect(component?.content, template.slug).toBe(SOURCES[template.file]);
      const usage = templateUsage(template);
      expect(page?.target, template.slug).toBe(usage.file);
      expect(page?.content, template.slug).toBe(usage.code);
    }
  });

  it("resolve every import to a dependency, the framework, a registry dependency or a file in the item", () => {
    const frame = item(FRAME_ITEM);
    for (const entry of ALL) {
      const own = new Set(entry.files.map((f) => f.target));
      const shared = new Set(
        (entry.registryDependencies ?? []).flatMap((url) => {
          expect(url, entry.name).toBe(registryItemUrl(ORIGIN, FRAME_ITEM));
          return frame.files.map((f) => f.target);
        }),
      );
      const packages = new Set((entry.dependencies ?? []).map(dependencyName));
      for (const file of entry.files) {
        for (const spec of importsOf(file.content)) {
          const where = `${entry.name}: ${file.target} imports ${spec}`;
          if (spec.startsWith("@/")) {
            const target = aliasTarget(spec);
            expect(own.has(target) || shared.has(target), where).toBe(true);
          } else if (spec.startsWith(".")) {
            const target = posix.join(posix.dirname(file.target), `${spec}.tsx`);
            expect(own.has(target), where).toBe(true);
          } else {
            const name = packageOf(spec);
            expect(packages.has(name) || FRAMEWORK.has(name), where).toBe(true);
          }
        }
      }
    }
  });

  it("list exactly the packages the files and the CSS import, the system pinned to its release", () => {
    for (const entry of ALL) {
      const imported = new Set(
        [
          ...entry.files.flatMap((f) => importsOf(f.content)),
          ...Object.keys(entry.css ?? {}).flatMap(
            (rule) => rule.match(/^@import "([^"]+)"$/)?.[1] ?? [],
          ),
        ]
          .filter((spec) => !spec.startsWith(".") && !spec.startsWith("@/"))
          .map(packageOf)
          .filter((name) => !FRAMEWORK.has(name)),
      );
      expect((entry.dependencies ?? []).map(dependencyName).sort(), entry.name).toEqual(
        [...imported].sort(),
      );
      for (const dependency of entry.dependencies ?? []) {
        if (dependency.startsWith("@nebutra/")) {
          expect(dependency, entry.name).toBe(`${dependencyName(dependency)}@^${SYSTEM_VERSION}`);
        }
      }
    }
  });

  it("land on concrete targets no two items share", () => {
    const targets = new Map<string, string>();
    for (const entry of ALL) {
      for (const file of entry.files) {
        expect(file.target, entry.name).not.toMatch(/[<>]|\.\.|^\/|^~|\\/);
        if (file.type === "registry:page") {
          expect(file.target, entry.name).toMatch(/^app\/(.+\/)?(page|not-found)\.tsx$/);
        } else {
          expect(file.target, entry.name).toMatch(/^templates\/[a-z0-9-]+\.tsx$/);
        }
        expect(targets.get(file.target), `${file.target} is written by two items`).toBeUndefined();
        targets.set(file.target, entry.name);
      }
    }
  });

  it("import the system CSS the way the preset does, without a second Tailwind", () => {
    const preset = readFileSync(join(REPO, "packages/design/ui/src/styles/preset.css"), "utf8");
    const ui = JSON.parse(readFileSync(join(REPO, "packages/design/ui/package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };
    // A relative import in preset.css is a file of @nebutra/ui; name it by its export.
    const exported = (relative: string) => {
      const file = `./${posix.join("src/styles", relative)}`;
      const key = Object.keys(ui.exports).find((k) => ui.exports[k] === file);
      if (!key) throw new Error(`@nebutra/ui does not export ${file}`);
      return `@nebutra/ui${key.slice(1)}`;
    };
    const expected = [
      ...[...preset.matchAll(/^@import "([^"]+)";/gm)]
        .map((m) => m[1] as string)
        .filter((spec) => spec !== "tailwindcss")
        .map((spec) => `@import "${spec.startsWith(".") ? exported(spec) : spec}"`),
      ...[...preset.matchAll(/^(@custom-variant [^;]+);/gm)].map((m) => m[1] as string),
    ];
    expect(expected.length).toBeGreaterThan(3);
    for (const entry of ALL) {
      expect(Object.keys(entry.css ?? {}), entry.name).toEqual(expected);
      for (const body of Object.values(entry.css ?? {})) expect(body).toEqual({});
    }
  });

  it("tell the reader what is left to do once the files are in", () => {
    for (const entry of ALL) {
      expect(entry.docs, entry.name).toMatch(/\S/);
      expect(entry.description, entry.name).toMatch(/\S/);
    }
    expect(item(FRAME_ITEM).docs).toContain("window.location.assign");
    expect(item("search-table").docs).toContain("<a href>");
  });

  it("say only what is true of each template: the routes it links to, its fixture data", () => {
    expect(item("search-table").docs).toContain("(/deployments/[id])");
    expect(item("exception").docs).toContain("(/projects)");
    expect(item("exception").docs).not.toContain("fixture");
    expect(item("monitoring").docs).not.toContain("<a href>");
    expect(item("monitoring").docs).toContain("fixture data");
    for (const template of TEMPLATES) {
      const entry = item(template.slug);
      const source = SOURCES[template.file] ?? "";
      expect(entry.docs, template.slug).toBe(templateDocs(source));
      for (const route of templateNextSteps(source).routes) {
        // `/projects/[id]` stands for `/projects/${...}`: the static part is in the source.
        expect(source, `${template.slug} links to ${route}`).toContain(route.split("[")[0]);
      }
    }
  });

  it("survive the CLI's asChild rewrite by never using asChild", () => {
    // In a Base UI (base-*) project, `shadcn add` rewrites every
    // `<X asChild><child /></X>` into `<X render={<child />} nativeButton={false}>`.
    // @nebutra/ui Button has no `render`, and DropdownMenuTrigger drops its
    // children once `render` is set, so links are ButtonLink and menu
    // triggers pass the whole Button, icon inside, as `render`.
    for (const entry of ALL) {
      for (const file of entry.files) {
        expect(file.content, `${entry.name}: ${file.target}`).not.toMatch(/\basChild\b/);
      }
    }
  });

  it("return null for names that are not items", () => {
    for (const name of ["nope", "registry", "__proto__", "constructor", "", "app-frame.json"]) {
      expect(registryItem(name, SOURCES, ORIGIN), name).toBeNull();
    }
  });
});

describe("registryIndex", () => {
  const index = registryIndex(SOURCES, ORIGIN);

  it("is valid against shadcn's registry schema", () => {
    const valid = validateIndex(index);
    expect(validateIndex.errors ?? []).toEqual([]);
    expect(valid).toBe(true);
  });

  it("names the registry and its home", () => {
    expect(index.$schema).toBe("https://ui.shadcn.com/schema/registry.json");
    expect(index.name).toBe(REGISTRY_NAME);
    expect(index.homepage).toBe(`${ORIGIN}/templates`);
  });

  it("lists every item once, as the item without its file contents", () => {
    expect(index.items.map((i) => i.name)).toEqual(registryItemNames());
    for (const entry of index.items) {
      const { $schema: _, ...full } = item(entry.name);
      expect(entry).toEqual({ ...full, files: full.files.map(({ content: __, ...file }) => file) });
    }
  });
});

describe("registryRouteFiles", () => {
  it("is the index and one JSON file per item", () => {
    expect(registryRouteFiles()).toEqual([
      "registry.json",
      ...registryItemNames().map((name) => `${name}.json`),
    ]);
  });
});

describe("shadcnAddCommands", () => {
  it("runs the shadcn CLI with each package manager the way shadcn's docs do", () => {
    const url = registryItemUrl(ORIGIN, "auth");
    expect(url).toBe(`${ORIGIN}/r/auth.json`);
    expect(shadcnAddCommands(url)).toEqual([
      { id: "pnpm", command: `pnpm dlx shadcn@latest add ${url}` },
      { id: "npm", command: `npx shadcn@latest add ${url}` },
      { id: "yarn", command: `yarn shadcn@latest add ${url}` },
      { id: "bun", command: `bunx --bun shadcn@latest add ${url}` },
    ]);
  });
});

describe("registryWrites", () => {
  const template = (slug: string) => {
    const found = templateBySlug(slug);
    if (!found) throw new Error(`no template ${slug}`);
    return found;
  };

  it("is every file the command writes: the item's own, then the frame's when it names the frame", () => {
    const frame = item(FRAME_ITEM).files.map((f) => f.target);
    for (const t of TEMPLATES) {
      const entry = item(t.slug);
      const own = entry.files.map((f) => f.target);
      expect(
        registryWrites(t).map((w) => w.target),
        t.slug,
      ).toEqual([...own, ...(entry.registryDependencies ? frame : [])]);
    }
  });

  it("gives each page the URL it opens at, and a not-found page none", () => {
    expect(registryWrites(template("detail"))).toEqual([
      { target: "templates/detail.tsx", role: "template" },
      { target: "app/deployments/[id]/page.tsx", role: "page", route: "/deployments/[id]" },
      { target: "templates/app-frame.tsx", role: "frame" },
    ]);
    expect(registryWrites(template("workplace"))[1]).toEqual({
      target: "app/page.tsx",
      role: "page",
      route: "/",
    });
    expect(registryWrites(template("exception"))[1]).toEqual({
      target: "app/not-found.tsx",
      role: "page",
    });
    // A bare template names no frame, so nothing else is written.
    expect(registryWrites(template("auth"))).toEqual([
      { target: "templates/auth.tsx", role: "template" },
      { target: "app/sign-in/page.tsx", role: "page", route: "/sign-in" },
    ]);
  });
});

describe("templateNextSteps", () => {
  it("lists internal routes once, in order, ids as [segments], home only when it is alone", () => {
    expect(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the input is source text containing a template placeholder, on purpose.
      templateNextSteps('href="/" href="/a" href="/b" href="/a" href: "/c" href={`/p/${row.id}`}'),
    ).toEqual({ routes: ["/a", "/b", "/c", "/p/[id]"], fixtures: false });
    expect(templateNextSteps('<a href="/">Cancel</a>').routes).toEqual(["/"]);
    expect(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the input is source text containing a template placeholder, on purpose.
      templateNextSteps('href="https://acme.dev" href={`#${field}`} href={item.href}').routes,
    ).toEqual([]);
  });

  it("finds fixture data in upper-case constants that hold arrays, objects or sets", () => {
    expect(templateNextSteps("const ROWS = [\n").fixtures).toBe(true);
    expect(templateNextSteps("const NEXT: { id: string }[] = [\n").fixtures).toBe(true);
    expect(templateNextSteps('const TAKEN = new Set(["a"]);\n').fixtures).toBe(true);
    expect(templateNextSteps("const EMAIL = /^x$/;\nconst rows = [\n").fixtures).toBe(false);
  });
});

describe("templateDocs", () => {
  it("names at most two routes and says when there are more", () => {
    expect(templateDocs('href="/a" href="/b" href="/c"')).toBe(
      "Links are plain <a href> to the kit's routes (/a, /b and others); swap them for your router's links.",
    );
    expect(templateDocs('href="/a"\nconst ROWS = [\n')).toBe(
      "Links are plain <a href> to the kit's routes (/a); swap them for your router's links. The data is fixture data in the file's constants; replace it with your queries.",
    );
  });
});

describe("SYSTEM_VERSION", () => {
  const workspace = (dir: string) =>
    (
      JSON.parse(readFileSync(join(REPO, "packages/design", dir, "package.json"), "utf8")) as {
        version: string;
      }
    ).version;

  it("is a release on the major the workspace packages share", () => {
    expect(SYSTEM_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    const versions = ["ui", "icons", "tokens"].map(workspace);
    // One fixed changeset group: the three always release together.
    expect(new Set(versions).size).toBe(1);
    expect(versions[0]?.split(".")[0]).toBe(SYSTEM_VERSION.split(".")[0]);
  });

  it("counts a workspace version as released once it reaches the pin, by number", () => {
    const [major, minor] = SYSTEM_VERSION.split(".").map(Number) as [number, number];
    expect(systemReleased(SYSTEM_VERSION)).toBe(true);
    expect(systemReleased(`${major}.${minor + 1}.0`)).toBe(true);
    expect(systemReleased(`${major + 1}.0.0`)).toBe(true);
    expect(systemReleased(`${major}.${minor}.10`)).toBe(true);
    if (minor > 0) expect(systemReleased(`${major}.${minor - 1}.99`)).toBe(false);
    expect(systemReleased("0.0.1")).toBe(false);
  });

  it("holds the templates to a release past 4.0.1, which lacks their APIs", () => {
    // Checked against the npm tarball: 4.0.1 exports no SidebarUsageMeter
    // (the frame) and no SettingsSection (account settings).
    expect(SOURCES[FRAME_FILE]).toContain("SidebarUsageMeter");
    expect(SOURCES[templateBySlug("account-settings")?.file ?? ""]).toContain("SettingsSection");
    expect(systemReleased("4.0.1")).toBe(false);
  });
});
