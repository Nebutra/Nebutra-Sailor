/**
 * Where the plugin reads the export from, and what to say when it cannot.
 *
 * File names follow the design site's export contract
 * (`<language>[.<mode>].figma.json` under /tokens/export, listed in
 * index.json). The two origins are fixed at build time from the manifest's
 * network allowlist, so the plugin can only ask the hosts Figma lets it reach.
 */

export type ModeChoice = "both" | "light" | "dark";

export interface ExportLanguage {
  id: string;
  name: string;
  defaultMode: "light" | "dark";
}

export interface ExportIndex {
  /** Only languages with a Figma file. */
  languages: ExportLanguage[];
  /** Figma file names the site lists. */
  files: Set<string>;
}

export type FetchFailure = { status: number } | { error: unknown } | { invalid: string };

const EXPORT_PATH = "/tokens/export";

export function exportUrl(origin: string, file: string): string {
  return `${origin.replace(/\/+$/u, "")}${EXPORT_PATH}/${file}`;
}

export function figmaFileName(language: string, mode: ModeChoice): string {
  return mode === "both" ? `${language}.figma.json` : `${language}.${mode}.figma.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseIndex(input: unknown): ExportIndex | null {
  if (!isRecord(input) || !Array.isArray(input.languages) || !Array.isArray(input.files))
    return null;
  const files = new Set<string>();
  for (const file of input.files)
    if (isRecord(file) && file.format === "figma" && typeof file.path === "string")
      files.add(file.path.slice(file.path.lastIndexOf("/") + 1));
  const languages = input.languages.flatMap((language): ExportLanguage[] => {
    if (!isRecord(language) || typeof language.id !== "string" || typeof language.name !== "string")
      return [];
    if (!files.has(figmaFileName(language.id, "both"))) return [];
    return [
      {
        id: language.id,
        name: language.name,
        defaultMode: language.defaultMode === "dark" ? "dark" : "light",
      },
    ];
  });
  return { languages, files };
}

export function hasFile(index: ExportIndex, language: string, mode: ModeChoice): boolean {
  return index.files.has(figmaFileName(language, mode));
}

function isLocal(origin: string): boolean {
  const { hostname } = new URL(origin);
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export function describeFailure(origin: string, failure: FetchFailure): string {
  const { host } = new URL(origin);
  if ("status" in failure)
    return isLocal(origin)
      ? `${host} does not serve the token export (HTTP ${failure.status}). Run the design site from this repository, or load a file.`
      : `${host} does not serve the token export (HTTP ${failure.status}). Use Local dev with the design site running, or load a file.`;
  if ("invalid" in failure)
    return `${host} answered, but the file is not JSON (${failure.invalid}).`;
  return isLocal(origin)
    ? `Could not reach ${host}. Start the design site with \`pnpm --filter @nebutra/design dev\` and try again, or load a file.`
    : // An error page without CORS headers fails like a lost connection in the plugin's iframe.
      `Could not reach ${host}. Check your connection; if you are online, the site may not serve the token export yet. Use Local dev with the design site running, or load a file.`;
}

/** Fetches JSON, turning every way it can fail into one sentence. */
export async function fetchJson(
  origin: string,
  file: string,
): Promise<{ ok: true; json: unknown } | { ok: false; error: string }> {
  let response: Response;
  try {
    response = await fetch(exportUrl(origin, file));
  } catch (error) {
    return { ok: false, error: describeFailure(origin, { error }) };
  }
  if (!response.ok)
    return { ok: false, error: describeFailure(origin, { status: response.status }) };
  try {
    return { ok: true, json: JSON.parse(await response.text()) };
  } catch (error) {
    return {
      ok: false,
      error: describeFailure(origin, {
        invalid: error instanceof Error ? error.message : String(error),
      }),
    };
  }
}
