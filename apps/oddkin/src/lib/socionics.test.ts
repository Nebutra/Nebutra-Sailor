import { describe, expect, it } from "vitest";
import { MBTI_TYPES, mbtiToSocionics, relation, SOCIONICS_TYPES, type SocionicsType } from "./socionics";

const TYPES = Object.keys(SOCIONICS_TYPES) as SocionicsType[];
const MIRROR: Record<string, string> = { supervisor: "supervisee", supervisee: "supervisor", benefactor: "beneficiary", beneficiary: "benefactor" };

describe("socionics relations", () => {
  it("every row holds all 16 relations exactly once", () => {
    for (const a of TYPES) expect(new Set(TYPES.map((b) => relation(a, b))).size).toBe(16);
  });
  it("is symmetric except for the directed pairs, which invert", () => {
    for (const a of TYPES)
      for (const b of TYPES) {
        const ab = relation(a, b);
        expect(relation(b, a)).toBe(MIRROR[ab] ?? ab);
      }
  });
  it("matches the research table spot checks (§1.5)", () => {
    expect(relation("ILE", "SEI")).toBe("duality");
    expect(relation("ILE", "ESE")).toBe("activation");
    expect(relation("ILE", "LII")).toBe("mirror");
    expect(relation("ILE", "ESI")).toBe("conflict");
    expect(relation("LSI", "ILE")).toBe("supervisor");
    expect(relation("ILE", "EII")).toBe("supervisor");
    expect(relation("EIE", "ILE")).toBe("benefactor");
    expect(relation("ILE", "LSE")).toBe("benefactor");
    expect(relation("ESE", "SLI")).toBe("supervisee");
  });
});

describe("mbti mapping", () => {
  it("maps extraverts directly and flips introverts by function", () => {
    expect(mbtiToSocionics("ENTP")).toBe("ILE");
    expect(mbtiToSocionics("ESTJ")).toBe("LSE");
    expect(mbtiToSocionics("INTJ")).toBe("ILI");
    expect(mbtiToSocionics("INTP")).toBe("LII");
    expect(mbtiToSocionics("ISFJ")).toBe("SEI");
    expect(mbtiToSocionics("INTJ", "literal")).toBe("LII");
  });
  it("is a bijection in both modes", () => {
    for (const mode of ["functions", "literal"] as const)
      expect(new Set(MBTI_TYPES.map((m) => mbtiToSocionics(m, mode))).size).toBe(16);
  });
});
