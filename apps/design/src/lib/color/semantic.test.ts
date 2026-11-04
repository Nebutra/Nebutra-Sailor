import { tokenValue } from "@nebutra/tokens/values";
import { describe, expect, it } from "vitest";
import { hexToOklch } from "./oklch";
import { generateScale } from "./scale";
import {
  deriveRoleSeeds,
  generateSemanticPalette,
  harmonizeHue,
  houseColors,
  hueDistance,
  ROLES,
} from "./semantic";

const house = houseColors();
const blue = hexToOklch("#2e65ee");
const red = hexToOklch("#e5484d");
const grey = hexToOklch("#8b8d98");

describe("ROLES", () => {
  it("lists the six roles a product palette needs, brand first", () => {
    expect(ROLES.map((role) => role.id)).toEqual([
      "brand",
      "neutral",
      "success",
      "warning",
      "danger",
      "info",
    ]);
  });
});

describe("houseColors", () => {
  it("reads the system's own brand solid and status colours from the token values", () => {
    expect(house.brand).toEqual(hexToOklch(tokenValue("--blue-9")));
    expect(house.neutral).toEqual(hexToOklch(tokenValue("--neutral-9")));
    for (const status of ["success", "warning", "danger", "info"] as const) {
      expect(house[status].c, status).toBeGreaterThan(0.08);
    }
  });
});

describe("harmonizeHue", () => {
  it("turns half the way toward the target, at most 15°, the short way round", () => {
    expect(harmonizeHue(30, 50)).toBeCloseTo(40, 6);
    expect(harmonizeHue(30, 130)).toBeCloseTo(45, 6);
    expect(harmonizeHue(350, 20)).toBeCloseTo(5, 6);
    expect(harmonizeHue(20, 350)).toBeCloseTo(5, 6);
  });

  it("measures hue distance around the wheel", () => {
    expect(hueDistance(350, 10)).toBeCloseTo(20, 6);
    expect(hueDistance(10, 190)).toBeCloseTo(180, 6);
  });
});

describe("deriveRoleSeeds", () => {
  it("keeps the brand exactly as given", () => {
    expect(deriveRoleSeeds(blue, { house }).brand.seed).toEqual(blue);
  });

  it("moves each status at most 15° from the house hue, and never away from the brand", () => {
    for (let h = 0; h < 360; h += 10) {
      const brand = { l: 0.6, c: 0.18, h };
      const seeds = deriveRoleSeeds(brand, { house });
      for (const status of ["success", "warning", "danger", "info"] as const) {
        const moved = seeds[status].seed.h;
        expect(hueDistance(moved, house[status].h), `${status} @${h}`).toBeLessThanOrEqual(15.0001);
        expect(hueDistance(moved, h), `${status} @${h}`).toBeLessThanOrEqual(
          hueDistance(house[status].h, h) + 1e-6,
        );
      }
    }
  });

  it("keeps danger, warning and success apart whatever the brand hue", () => {
    for (let h = 0; h < 360; h += 5) {
      const seeds = deriveRoleSeeds({ l: 0.6, c: 0.2, h }, { house });
      const pairs = [
        ["danger", "warning"],
        ["warning", "success"],
        ["success", "danger"],
      ] as const;
      for (const [a, b] of pairs) {
        expect(hueDistance(seeds[a].seed.h, seeds[b].seed.h), `${a}/${b} @${h}`).toBeGreaterThan(
          20,
        );
      }
    }
  });

  it("does not turn statuses toward a grey brand, which has no hue to speak of, but quiets them", () => {
    const seeds = deriveRoleSeeds(grey, { house });
    for (const status of ["success", "warning", "danger", "info"] as const) {
      expect(seeds[status].seed.h).toBeCloseTo(house[status].h, 6);
      expect(seeds[status].seed.c).toBeLessThan(house[status].c);
      expect(seeds[status].seed.c).toBeGreaterThanOrEqual(house[status].c * 0.7 - 1e-9);
    }
  });

  it("never makes a status louder than the house one", () => {
    const loud = { l: 0.6, c: 0.32, h: 300 };
    const seeds = deriveRoleSeeds(loud, { house });
    for (const status of ["success", "warning", "danger", "info"] as const) {
      expect(seeds[status].seed.c).toBeLessThanOrEqual(house[status].c + 1e-9);
    }
  });

  it("tints the neutral with the brand hue, lightly", () => {
    const neutral = deriveRoleSeeds(blue, { house }).neutral.seed;
    expect(neutral.h).toBeCloseTo(blue.h, 6);
    expect(neutral.c).toBeGreaterThan(0.005);
    expect(neutral.c).toBeLessThanOrEqual(0.016);
    expect(deriveRoleSeeds(grey, { house }).neutral.seed.c).toBeLessThan(0.002);
  });

  it("pins a locked role to its colour, whatever the brand does", () => {
    const lock = { l: 0.55, c: 0.2, h: 10 };
    for (const brand of [blue, red, grey]) {
      const seeds = deriveRoleSeeds(brand, { house, locks: { danger: lock } });
      expect(seeds.danger).toEqual({ seed: lock, locked: true });
      expect(seeds.success.locked).toBe(false);
    }
  });
});

describe("generateSemanticPalette", () => {
  it("returns all six roles with twelve light and twelve dark steps", () => {
    const palette = generateSemanticPalette(blue, { house });
    expect(palette.roles.map((role) => role.id)).toEqual(ROLES.map((role) => role.id));
    for (const role of palette.roles) {
      expect(role.light, role.id).toHaveLength(12);
      expect(role.dark, role.id).toHaveLength(12);
    }
  });

  it("builds the brand ladder from the seed itself", () => {
    const palette = generateSemanticPalette(blue, { house, target: "apca" });
    const brand = palette.roles.find((role) => role.id === "brand");
    expect(brand?.light.map((step) => step.hex)).toEqual(
      generateScale(blue, "light", { target: "apca" }).map((step) => step.hex),
    );
  });

  it("warns when a red brand would read as an error, and stays quiet for blue", () => {
    const clash = generateSemanticPalette(red, { house }).collisions;
    expect(clash.map((entry) => entry.role)).toContain("danger");
    expect(generateSemanticPalette(blue, { house }).collisions).toEqual([]);
  });

  it("drops a collision once the clashing role is locked elsewhere", () => {
    const palette = generateSemanticPalette(red, {
      house,
      locks: { danger: { l: 0.5, c: 0.2, h: 340 } },
    });
    expect(palette.collisions.map((entry) => entry.role)).not.toContain("danger");
  });
});
