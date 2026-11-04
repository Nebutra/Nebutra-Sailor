/**
 * The plugin's manifest.json, written into dist/ by the build.
 *
 * Generated rather than checked in because its network allowlist is the
 * design site's origin, and that comes from @nebutra/brand (brand.domains),
 * like every other origin in the repo: a project scaffolded from this
 * template and given its own brand gets a plugin that reads its own site.
 */

/** The design site's `pnpm dev` origin (apps/design package.json, `next dev --port 3109`). */
export const DEV_ORIGIN = "http://localhost:3109";

export function pluginManifest({ name, designOrigin }) {
  return {
    name: `${name} Variables`,
    // A development id. Figma assigns the real one when a plugin is published.
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/gu, "-")}-variables-dev`,
    api: "1.0.0",
    editorType: ["figma"],
    documentAccess: "dynamic-page",
    main: "code.js",
    ui: "ui.html",
    networkAccess: {
      allowedDomains: [designOrigin],
      devAllowedDomains: [DEV_ORIGIN],
      reasoning:
        "Reads the design site's token export: index.json and one <language>.figma.json file.",
    },
  };
}

export async function brandFacts() {
  const { brand } = await import("@nebutra/brand/metadata");
  const { getBrandOrigin } = await import("@nebutra/brand/metadata-helpers");
  return { name: brand.name, designOrigin: getBrandOrigin("design") };
}
