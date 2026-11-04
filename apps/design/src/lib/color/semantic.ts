/**
 * One brand colour → the six roles a product UI paints with.
 *
 * Brand is the seed. Neutral is a grey tinted with the brand's hue, lightly
 * enough to stay a grey. The four statuses start from the system's own status
 * colours — read from the token values, not typed here — and are turned toward
 * the brand hue by half the difference, never more than 15° (the rule Material
 * uses to harmonise a custom colour with a source). Danger stays red and
 * warning stays amber; they just stop clashing with the brand. A quieter brand
 * quiets them too, to no less than 70% of the house chroma, and a louder one
 * never makes them louder.
 *
 * Any role but brand can be locked to a colour of its own, at which point it
 * stops following the brand. When a status lands on the brand's hue anyway —
 * a red brand and a red danger — the palette says so in `collisions` instead
 * of quietly moving the user's colour.
 */

import { tokenValue } from "@nebutra/tokens/values";
import { hexToOklch, type Oklch } from "./oklch";
import { parseColor } from "./parse";
import { type ContrastTarget, generateScale, type Step } from "./scale";

export type RoleId = "brand" | "neutral" | "success" | "warning" | "danger" | "info";
export type LockableRoleId = Exclude<RoleId, "brand">;
export type StatusId = "success" | "warning" | "danger" | "info";

export interface RoleSpec {
  id: RoleId;
  label: string;
  /** What the role is for, in the voice of the role tables elsewhere on the site. */
  use: string;
}

export const ROLES: readonly RoleSpec[] = [
  { id: "brand", label: "Brand", use: "Primary actions, focus, selection" },
  { id: "neutral", label: "Neutral", use: "Canvas, surfaces, borders, text" },
  { id: "success", label: "Success", use: "Confirmations, healthy states" },
  { id: "warning", label: "Warning", use: "Caution, pending, degraded" },
  { id: "danger", label: "Danger", use: "Errors, destructive actions" },
  { id: "info", label: "Info", use: "Neutral notices, tips" },
];

export const STATUS_IDS: readonly StatusId[] = ["success", "warning", "danger", "info"];
export const LOCKABLE_IDS: readonly LockableRoleId[] = ["neutral", ...STATUS_IDS];

/** The system's own colours each role starts from. */
export type HouseColors = Record<"brand" | "neutral" | StatusId, Oklch>;

function triplet(name: "--success" | "--warning" | "--destructive" | "--info"): Oklch {
  const parsed = parseColor(tokenValue(name, "light"));
  if (!parsed) throw new Error(`houseColors: ${name} is not a colour`);
  return parsed.oklch;
}

/** Read from `@nebutra/tokens/values`, so the house colours move when the tokens do. */
export function houseColors(): HouseColors {
  return {
    brand: hexToOklch(tokenValue("--blue-9", "light")),
    neutral: hexToOklch(tokenValue("--neutral-9", "light")),
    success: triplet("--success"),
    warning: triplet("--warning"),
    danger: triplet("--destructive"),
    info: triplet("--info"),
  };
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const wrap = (hue: number) => ((hue % 360) + 360) % 360;

/** Shortest distance between two hues, 0…180. */
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(wrap(a) - wrap(b));
  return d > 180 ? 360 - d : d;
}

/** Half the way from `hue` toward `toward`, capped at 15°, the short way round. */
export function harmonizeHue(hue: number, toward: number): number {
  const rotation = Math.min(hueDistance(hue, toward) * 0.5, 15);
  const forward = wrap(toward - hue) <= 180 ? 1 : -1;
  return wrap(hue + forward * rotation);
}

/** Below this a brand is a grey: its hue is noise, so nothing turns toward it. */
const CHROMATIC_MIN = 0.03;
/** How much of the brand's chroma the neutral keeps, and the ceiling on it. */
const NEUTRAL_TINT = 0.06;
const NEUTRAL_MAX_C = 0.016;
/** The floor on how far a quiet brand may mute the statuses. */
const STATUS_MIN_SCALE = 0.7;

export interface RoleSeed {
  seed: Oklch;
  locked: boolean;
}

export interface DeriveOptions {
  house: HouseColors;
  locks?: Partial<Record<LockableRoleId, Oklch>>;
}

export function deriveRoleSeeds(
  brand: Oklch,
  { house, locks = {} }: DeriveOptions,
): Record<RoleId, RoleSeed> {
  const chromatic = brand.c >= CHROMATIC_MIN;
  const scale = clamp(brand.c / house.brand.c, STATUS_MIN_SCALE, 1);
  const derived = (id: LockableRoleId, seed: Oklch): RoleSeed => {
    const lock = locks[id];
    return lock ? { seed: lock, locked: true } : { seed, locked: false };
  };
  const status = (id: StatusId): RoleSeed => {
    const from = house[id];
    return derived(id, {
      l: from.l,
      c: from.c * scale,
      h: chromatic ? harmonizeHue(from.h, brand.h) : from.h,
    });
  };
  return {
    brand: { seed: brand, locked: false },
    neutral: derived("neutral", {
      l: house.neutral.l,
      c: Math.min(NEUTRAL_MAX_C, brand.c * NEUTRAL_TINT),
      h: brand.h,
    }),
    success: status("success"),
    warning: status("warning"),
    danger: status("danger"),
    info: status("info"),
  };
}

export interface SemanticRole extends RoleSpec {
  seed: Oklch;
  locked: boolean;
  light: Step[];
  dark: Step[];
}

export interface Collision {
  role: StatusId;
  /** Hue distance from the brand, degrees. */
  distance: number;
}

export interface SemanticPalette {
  target: ContrastTarget;
  roles: SemanticRole[];
  collisions: Collision[];
}

/**
 * Hue distance under which a status reads as the brand. Info is left out: a
 * blue brand with a blue info notice is a convention, not a clash.
 */
const COLLISION_DEGREES = 25;
const COLLIDING: readonly StatusId[] = ["success", "warning", "danger"];

export function generateSemanticPalette(
  brand: Oklch,
  options: DeriveOptions & { target?: ContrastTarget },
): SemanticPalette {
  const target = options.target ?? "wcag";
  const seeds = deriveRoleSeeds(brand, options);
  const roles = ROLES.map((spec) => {
    const { seed, locked } = seeds[spec.id];
    return {
      ...spec,
      seed,
      locked,
      light: generateScale(seed, "light", { target }),
      dark: generateScale(seed, "dark", { target }),
    };
  });
  const collisions =
    brand.c < CHROMATIC_MIN
      ? []
      : COLLIDING.flatMap((role) => {
          const { seed } = seeds[role];
          const distance = hueDistance(seed.h, brand.h);
          return seed.c >= CHROMATIC_MIN && distance < COLLISION_DEGREES
            ? [{ role, distance }]
            : [];
        });
  return { target, roles, collisions };
}
