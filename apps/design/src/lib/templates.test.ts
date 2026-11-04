import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOG } from "../../../../packages/design/ui/src/catalog/manifest";
import {
  APP_ROUTES,
  FRAME_FILE,
  frameLinks,
  previewHref,
  previewRouteFor,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  TEMPLATES_DIR,
  templateBySlug,
  templateFiles,
  templatesByCategory,
  templateUsage,
  templateVariantParams,
} from "./templates";

const dir = join(__dirname, "../..", TEMPLATES_DIR);
const source = (file: string) => readFileSync(join(dir, file), "utf8");
const loaders = readFileSync(join(__dirname, "templates-loaders.ts"), "utf8");

/** What a copied template may import: the system, and React. Nothing app-local. */
const ALLOWED_IMPORTS = new Set([
  "react",
  "@nebutra/icons",
  "@nebutra/ui/components",
  "@nebutra/ui/layout",
  "@nebutra/ui/patterns",
  "@nebutra/ui/primitives",
  "@nebutra/ui/utils",
]);

function importsOf(src: string): string[] {
  return [
    ...src.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    ...src.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
    ...src.matchAll(/^\s*import\s+["']([^"']+)["']/gm),
    ...src.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g),
  ].map((m) => m[1] as string);
}

describe("TEMPLATES model", () => {
  it("ships 10 to 12 templates", () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(10);
    expect(TEMPLATES.length).toBeLessThanOrEqual(12);
  });

  it("has unique, URL-safe slugs", () => {
    const slugs = TEMPLATES.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  it("puts every template in a declared category, and every category has one", () => {
    const ids = new Set(TEMPLATE_CATEGORIES.map((c) => c.id));
    expect(ids.size).toBe(TEMPLATE_CATEGORIES.length);
    for (const t of TEMPLATES) expect(ids.has(t.category), t.slug).toBe(true);
    for (const c of TEMPLATE_CATEGORIES) {
      expect(
        TEMPLATES.some((t) => t.category === c.id),
        `${c.id} is empty`,
      ).toBe(true);
    }
  });

  it("groups by category in declared order without losing any", () => {
    const groups = templatesByCategory();
    expect(groups.map((g) => g.category.id)).toEqual(TEMPLATE_CATEGORIES.map((c) => c.id));
    expect(groups.flatMap((g) => g.templates.map((t) => t.slug)).sort()).toEqual(
      TEMPLATES.map((t) => t.slug).sort(),
    );
  });

  it("has a source file for every template, and a template for every file", () => {
    const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
    expect(files.sort()).toEqual([FRAME_FILE, ...TEMPLATES.map((t) => t.file)].sort());
  });

  it("lists the frame file only for templates shown inside the app frame", () => {
    for (const t of TEMPLATES) {
      expect(templateFiles(t)).toEqual(t.frame === "app" ? [t.file, FRAME_FILE] : [t.file]);
    }
  });

  it("has a preview loader for every template that picks an export the file has", () => {
    const entries = [
      ...loaders.matchAll(
        /"?([a-z0-9-]+)"?:\s*\(\)\s*=>\s*import\("@\/templates\/([a-z0-9-]+)"\)\.then\(\(m\)\s*=>\s*(?:withVariant\(\s*)?m\.(\w+)/g,
      ),
    ].map((m) => ({ slug: m[1] as string, file: `${m[2]}.tsx`, name: m[3] as string }));
    expect(entries.map((e) => e.slug).sort()).toEqual(TEMPLATES.map((t) => t.slug).sort());
    for (const entry of entries) {
      const t = templateBySlug(entry.slug);
      expect(t?.file, entry.slug).toBe(entry.file);
      expect(entry.name, `${entry.slug}: the loader renders the model's component`).toBe(
        t?.component,
      );
      expect(source(entry.file), `${entry.file} does not export ${entry.name}`).toMatch(
        new RegExp(`^export function ${entry.name}\\b`, "m"),
      );
    }
  });

  it("names a component every template file exports", () => {
    for (const t of TEMPLATES) {
      expect(source(t.file), `${t.file} does not export ${t.component}`).toMatch(
        new RegExp(`^export function ${t.component}\\b`, "m"),
      );
    }
  });

  it("gives variants unique URL-safe ids, at least two when declared", () => {
    for (const t of TEMPLATES) {
      if (!t.variants) continue;
      const ids = t.variants.map((v) => v.id);
      expect(ids.length, t.slug).toBeGreaterThanOrEqual(2);
      expect(new Set(ids).size, t.slug).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9][a-z0-9-]*$/);
    }
  });

  it("prerenders a preview for every non-default variant and nothing else", () => {
    const expected = TEMPLATES.flatMap((t) =>
      (t.variants ?? []).slice(1).map((v) => ({ slug: t.slug, variant: v.id })),
    );
    expect(templateVariantParams()).toEqual(expected);
  });

  it("links the default variant to the bare preview route", () => {
    const t = TEMPLATES.find((x) => x.variants);
    expect(t).toBeDefined();
    if (!t?.variants) return;
    expect(previewHref(t.slug)).toBe(`/templates/${t.slug}/preview`);
    expect(previewHref(t.slug, t.variants[0]?.id)).toBe(`/templates/${t.slug}/preview`);
    expect(previewHref(t.slug, t.variants[1]?.id)).toBe(
      `/templates/${t.slug}/preview/${t.variants[1]?.id}`,
    );
  });

  it("only claims catalog components the file really uses", () => {
    const ids = new Set(CATALOG.map((entry) => entry.id));
    for (const t of TEMPLATES) {
      expect(t.uses.length, t.slug).toBeGreaterThan(0);
      const src = source(t.file);
      for (const use of t.uses) {
        expect(ids.has(use.id), `${t.slug}: "${use.id}" is not a catalog entry`).toBe(true);
        expect(new RegExp(`\\b${use.name}\\b`).test(src), `${t.slug}: ${use.name}`).toBe(true);
      }
    }
  });
});

describe("template sources", () => {
  const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));

  it("link only app routes the preview knows how to draw, or ones it holds still", () => {
    // Every absolute href a template writes is either an app route the kit
    // draws, or one the preview deliberately goes nowhere with.
    const known = (path: string) => previewRouteFor(path) !== null;
    for (const file of files) {
      const hrefs = [
        ...source(file).matchAll(/(?:href|route)[=:]\s*\{?["'`](\/[^"'`]*)["'`]/g),
      ].map((m) => m[1] as string);
      for (const href of hrefs.filter((h) => !h.includes("${"))) {
        if (["/docs", "/support", "/terms", "/privacy"].includes(href)) continue;
        expect(known(href), `${file}: ${href} has no template`).toBe(true);
      }
    }
  });

  it("import only the design system and React", () => {
    for (const file of files) {
      const bad = importsOf(source(file)).filter((spec) => !ALLOWED_IMPORTS.has(spec));
      expect(bad, `${file} imports outside the allowlist`).toEqual([]);
    }
  });

  it("are client modules", () => {
    for (const file of files) expect(source(file).startsWith('"use client";'), file).toBe(true);
  });

  it("follow the repo rules a copied file has to pass", () => {
    for (const file of files) {
      const src = source(file);
      expect(src, `${file}: arbitrary font size`).not.toMatch(/text-\[\d/);
      expect(src, `${file}: inline colour`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src, `${file}: console`).not.toMatch(/console\.(log|info|debug)/);
      expect(src, `${file}: raw motion`).not.toMatch(/motion\.div/);
      expect(src, `${file}: raw z-index`).not.toMatch(/\bz-(\d|\[\d)/);
      expect(src, `${file}: physical direction`).not.toMatch(
        /(?<![\w-])(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r)-[\w[]/,
      );
      expect(src, `${file}: text-left/right`).not.toMatch(/\btext-(left|right)\b/);
      expect(src, `${file}: raw control`).not.toMatch(/<(button|input|select|textarea)[\s>]/);
    }
  });
});

describe("previewRouteFor", () => {
  it("sends each app route onto the template that draws it", () => {
    expect(previewRouteFor("/")).toBe("/templates/workplace/preview");
    expect(previewRouteFor("/deployments")).toBe("/templates/search-table/preview");
    expect(previewRouteFor("/deployments/dpl_8Kq2")).toBe("/templates/detail/preview");
    expect(previewRouteFor("/projects/new")).toBe("/templates/step-form/preview");
    expect(previewRouteFor("/sign-up")).toBe("/templates/auth/preview/sign-up");
    expect(previewRouteFor("/settings/billing?tab=1#x")).toBe(
      "/templates/account-settings/preview",
    );
  });

  it("leaves routes no template draws alone", () => {
    expect(previewRouteFor("/docs")).toBeNull();
    expect(previewRouteFor("https://example.com/")).toBeNull();
    expect(previewRouteFor("#section")).toBeNull();
  });

  it("only points at templates and variants that exist", () => {
    for (const [route, target] of Object.entries(APP_ROUTES)) {
      const t = templateBySlug(target.slug);
      expect(t, route).toBeDefined();
      if (target.variant) {
        expect(
          t?.variants?.some((v) => v.id === target.variant),
          route,
        ).toBe(true);
      }
    }
  });

  it("gives the frame a link for every exact route it maps", () => {
    const links = frameLinks();
    expect(links["/"]).toBe("/templates/workplace/preview");
    expect(links["/sign-in"]).toBe("/templates/auth/preview");
    expect(Object.keys(links).every((route) => !route.endsWith("/*"))).toBe(true);
  });
});

describe("templateUsage", () => {
  const usage = (slug: string) => {
    const t = templateBySlug(slug);
    if (!t) throw new Error(`no template ${slug}`);
    return templateUsage(t);
  };

  it("mounts an app template inside the frame, at the route that draws it", () => {
    const { file, code } = usage("search-table");
    expect(file).toBe("app/deployments/page.tsx");
    expect(code).toContain(`import { AppFrame } from "@/templates/app-frame";`);
    expect(code).toContain(`import { DeploymentsPage } from "@/templates/search-table";`);
    expect(code).toContain(`<AppFrame active="deployments">`);
    expect(code).toContain("<DeploymentsPage />");
  });

  it("puts the home route at the app root and a wildcard route in a dynamic segment", () => {
    expect(usage("workplace").file).toBe("app/page.tsx");
    expect(usage("detail").file).toBe("app/deployments/[id]/page.tsx");
  });

  it("renders a bare template on its own", () => {
    const { file, code } = usage("auth");
    expect(file).toBe("app/sign-in/page.tsx");
    expect(code).not.toContain("AppFrame");
    expect(code).toContain("return <AuthPage />;");
  });

  it("mounts a page no app route draws at the route file the model names", () => {
    expect(usage("result").file).toBe("app/projects/new/done/page.tsx");
    expect(usage("result").code).toContain(`<AppFrame active="projects">`);
    const exception = usage("exception");
    expect(exception.file).toBe("app/not-found.tsx");
    expect(exception.code).toContain("<AppFrame>");
    // Named for the file it is, so not-found.tsx exports NotFound rather than Page.
    expect(exception.code).toMatch(/^export default function NotFound\(\) \{$/m);
  });

  it("gives a mount only to templates no app route draws, and mounts every one somewhere real", () => {
    const drawn = new Set(
      Object.values(APP_ROUTES)
        .filter((target) => !target.variant)
        .map((target) => target.slug),
    );
    for (const t of TEMPLATES) {
      if (t.mount) {
        expect(drawn.has(t.slug), `${t.slug} has a route and a mount`).toBe(false);
        expect(t.mount, t.slug).toMatch(/^app\/(.+\/)?(page|not-found)\.tsx$/);
      }
      expect(templateUsage(t).file, t.slug).not.toMatch(/[<>]/);
    }
  });

  it("writes a module for every template that imports only its own files", () => {
    for (const t of TEMPLATES) {
      const { code } = templateUsage(t);
      const specs = importsOf(code);
      const own = templateFiles(t).map((f) => `@/templates/${f.replace(/\.tsx$/, "")}`);
      expect(specs.sort(), t.slug).toEqual(own.sort());
      expect(code, t.slug).toMatch(/^export default function [A-Z]\w*\(\) \{$/m);
    }
  });
});
