import { describe, expect, it } from "vitest";
import {
  ASSIGNMENTS,
  hexToHslChannels,
  SYSTEM_PAIRS,
  systemColors,
  systemPairs,
  systemVars,
} from "./bridge";
import { hexToOklch } from "./oklch";
import { parseColor } from "./parse";
import { solidInk } from "./scale";
import { generateSemanticPalette, houseColors } from "./semantic";

const house = houseColors();
const SEEDS = ["#2e65ee", "#e5484d", "#30a46c", "#ffe629", "#6e56cf", "#8b8d98", "#1a2333"];
const paletteOf = (hex: string) => generateSemanticPalette(hexToOklch(hex), { house });
const roleOf = (palette: ReturnType<typeof paletteOf>, id: string) =>
  palette.roles.find((role) => role.id === id);

describe("hexToHslChannels", () => {
  it("writes the bare channel triplet the token files use", () => {
    expect(hexToHslChannels("#ffffff")).toBe("0 0% 100%");
    expect(hexToHslChannels("#000000")).toBe("0 0% 0%");
    expect(hexToHslChannels("#ff0000")).toBe("0 100% 50%");
    // The house --ring is the blue solid written this way.
    expect(hexToHslChannels("#2e65ee")).toBe("222.8 85% 55.7%");
  });

  it("round-trips to the same hex within one step per channel", () => {
    for (const hex of SEEDS) {
      const back = parseColor(hexToHslChannels(hex))?.hex ?? "";
      for (const k of [1, 3, 5]) {
        const gap = Math.abs(
          Number.parseInt(back.slice(k, k + 2), 16) - Number.parseInt(hex.slice(k, k + 2), 16),
        );
        expect(gap, `${hex} → ${back}`).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("systemColors", () => {
  const palette = paletteOf("#2e65ee");

  it("assigns a colour to every semantic variable, in both modes", () => {
    for (const mode of ["light", "dark"] as const) {
      const colors = systemColors(palette, mode);
      for (const { variable } of ASSIGNMENTS) {
        expect(colors[variable], `${mode} ${variable}`).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it("paints the primary action and the ring with the brand solid, labelled with its ink", () => {
    const brand = roleOf(palette, "brand");
    const light = systemColors(palette, "light");
    expect(light["--primary"]).toBe(brand?.light[8]?.hex);
    expect(light["--ring"]).toBe(brand?.light[8]?.hex);
    expect(light["--primary-foreground"]).toBe(solidInk(brand?.light ?? []));
  });

  it("keeps the house surface order: a lighter card on the page in light, a raised card in dark", () => {
    const neutral = roleOf(palette, "neutral");
    const light = systemColors(palette, "light");
    const dark = systemColors(palette, "dark");
    expect(light["--background"]).toBe(neutral?.light[1]?.hex);
    expect(light["--card"]).toBe(neutral?.light[0]?.hex);
    expect(dark["--background"]).toBe(neutral?.dark[0]?.hex);
    expect(dark["--card"]).toBe(neutral?.dark[1]?.hex);
  });

  it("routes each status to its own role", () => {
    const light = systemColors(palette, "light");
    expect(light["--destructive"]).toBe(roleOf(palette, "danger")?.light[8]?.hex);
    expect(light["--warning-strong"]).toBe(roleOf(palette, "warning")?.light[10]?.hex);
    expect(light["--success"]).toBe(roleOf(palette, "success")?.light[8]?.hex);
    expect(light["--info"]).toBe(roleOf(palette, "info")?.light[8]?.hex);
  });
});

describe("systemVars", () => {
  const vars = systemVars(paletteOf("#6e56cf"), "dark");

  it("writes semantic variables as HSL triplets, the form the components wrap in hsl()", () => {
    expect(vars["--primary"]).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
    expect(vars["--background"]).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
  });

  it("sets both twelve-step ladders the components read directly", () => {
    for (let step = 1; step <= 12; step += 1) {
      expect(vars[`--neutral-${step}`]).toMatch(/^#[0-9a-f]{6}$/);
      expect(vars[`--blue-${step}`]).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(vars["--blue-contrast"]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("re-declares the recipe variables a skin resolves on <html>, so they resolve in scope", () => {
    expect(vars["--btn-default-bg"]).toBe("hsl(var(--primary))");
    expect(vars["--btn-default-fg"]).toBe("hsl(var(--primary-foreground))");
    expect(vars["--badge-default-bg"]).toContain("var(--brand-mark)");
    expect(vars["--focus-ring"]).toContain("var(--ring)");
  });
});

describe("systemPairs", () => {
  it("measures every declared pair both ways, with pass flags from the pair's own bar", () => {
    const results = systemPairs(paletteOf("#ffe629"), "light");
    expect(results).toHaveLength(SYSTEM_PAIRS.length);
    for (const result of results) {
      expect(result.passesWcag).toBe(result.wcag >= result.wcagMin);
      expect(result.passesApca).toBe(Math.abs(result.apca) >= result.apcaMin);
    }
  });

  it("guarantees body and secondary text on the page and on cards clear WCAG AA, any seed, both modes", () => {
    for (const hex of SEEDS) {
      for (const mode of ["light", "dark"] as const) {
        for (const result of systemPairs(paletteOf(hex), mode)) {
          if (!["body", "body-card", "secondary", "secondary-card"].includes(result.id)) continue;
          expect(result.passesWcag, `${hex} ${mode} ${result.id} ${result.wcag}`).toBe(true);
        }
      }
    }
  });

  it("reports a pale brand's links as a miss instead of hiding it", () => {
    const link = systemPairs(paletteOf("#ffe629"), "light").find((r) => r.id === "link");
    expect(link?.passesWcag).toBe(false);
  });
});
