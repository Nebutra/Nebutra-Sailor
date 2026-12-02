import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  encodePreset,
  PRESET_BASES,
  type Preset,
  PresetCodeError,
  readPresetInput,
} from "@nebutra/tokens/preset";

/**
 * `--preset <preset>`: the new project's look, chosen in Sailor Studio
 * (ADR 2026-09-27 Sailor Studio). Accepts:
 *   - a design-language id (`linear`, `vercel`, `stripe`, `raycast`, …)
 *   - a Sailor Studio short preset code
 *   - a Sailor Studio URL carrying `?preset=...`
 *   - an inline JSON preset object or a path to a `.json` preset file
 *
 * The scaffold writes the canonical code to `packages/design/tokens/project/preset`
 * — the one file a project's look lives in — and, once dependencies are installed,
 * renders `project.css` from it. With no preset (or plain `factory`) nothing is written.
 */

const PROJECT_DIR = ["packages", "design", "tokens", "project"] as const;

/** Parse up front, so a mistyped preset fails before anything is downloaded. */
export function readPresetOption(input: string | undefined): Preset | null {
  if (!input) return null;
  const value = input.trim();
  if (!value) return null;
  if ((PRESET_BASES as readonly string[]).includes(value)) {
    return readPresetInput(value);
  }
  if (!value.startsWith("{") && !/^https?:\/\//.test(value)) {
    try {
      const fileContent = readFileSync(value, "utf8");
      return readPresetInput(fileContent);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code && code !== "ENOENT" && code !== "EISDIR" && code !== "ENOTDIR") {
        throw err;
      }
      if (err instanceof PresetCodeError) {
        throw err;
      }
    }
    if (value.endsWith(".json")) {
      throw new PresetCodeError(`Preset file not found: ${value}`);
    }
  }
  return readPresetInput(value);
}

const isFactory = (p: Preset) => p.base === "factory" && Object.keys(p).length === 1;

/** Write the preset into the scaffold. Returns the canonical code, or null for factory. */
export function writeScaffoldPreset(target: string, preset: Preset | null): string | null {
  if (!preset || isFactory(preset)) return null;
  const code = encodePreset(preset);
  const dir = join(target, ...PROJECT_DIR);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "preset"), `${code}\n`);
  return code;
}

/** Render project.css from the preset. Needs the installed dependencies (tsx). */
export function renderScaffoldPreset(target: string): void {
  const script = join(target, "packages", "design", "tokens", "scripts", "emit-project.mjs");
  if (!existsSync(script)) return;
  execFileSync(process.execPath, [script], { cwd: target, stdio: "ignore" });
}
