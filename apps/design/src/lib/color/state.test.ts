import { describe, expect, it } from "vitest";
import { hexToOklch } from "./oklch";
import { generateSemanticPalette, houseColors } from "./semantic";
import { decodeState, encodeState, type PaletteState } from "./state";

const fallback: PaletteState = {
  seed: hexToOklch("#2e65ee"),
  name: "brand",
  target: "wcag",
  locks: {},
};

describe("encodeState", () => {
  it("writes an sRGB seed as a bare hex, the form older links used", () => {
    expect(encodeState(fallback)).toBe("seed=2e65ee");
  });

  it("writes a seed hex cannot hold exactly as oklch()", () => {
    const query = encodeState({ ...fallback, seed: { l: 0.66, c: 0.27, h: 145 } });
    expect(new URLSearchParams(query).get("seed")).toBe("oklch(0.66 0.27 145)");
  });

  it("omits defaults and writes locks, name and target when set", () => {
    const params = new URLSearchParams(
      encodeState({
        ...fallback,
        name: "acme",
        target: "apca",
        locks: { danger: hexToOklch("#d31212") },
      }),
    );
    expect(params.get("name")).toBe("acme");
    expect(params.get("target")).toBe("apca");
    expect(params.get("danger")).toBe("d31212");
    expect(params.has("success")).toBe(false);
  });
});

describe("decodeState", () => {
  it("reads older ?seed=rrggbb links", () => {
    expect(decodeState("?seed=e5484d", fallback).seed).toEqual(hexToOklch("#e5484d"));
  });

  it("falls back field by field on values it cannot read", () => {
    const state = decodeState("?seed=nope&name=Bad Name&target=aaa&danger=zzz", fallback);
    expect(state).toEqual(fallback);
  });

  it("round-trips: the link reproduces the palette exactly", () => {
    const house = houseColors();
    const states: PaletteState[] = [
      { ...fallback, seed: { l: 0.6123, c: 0.1834, h: 33.21 } },
      { ...fallback, seed: { l: 0.66, c: 0.27, h: 145 }, target: "apca" },
      { ...fallback, name: "acme", locks: { neutral: { l: 0.5, c: 0.004, h: 90 } } },
    ];
    for (const state of states) {
      const back = decodeState(`?${encodeState(state)}`, fallback);
      const a = generateSemanticPalette(state.seed, { house, locks: state.locks });
      const b = generateSemanticPalette(back.seed, { house, locks: back.locks });
      expect(b.roles.map((role) => role.light.map((step) => step.hex))).toEqual(
        a.roles.map((role) => role.light.map((step) => step.hex)),
      );
      expect(back.name).toBe(state.name);
      expect(back.target).toBe(state.target);
    }
  });
});
