import { describe, expect, it } from "vitest";
import { CHARACTERS, cpMatches, PAIRS, sameType, WORKS } from "./catalog";

describe("catalog integrity", () => {
  it("every pair references known characters of its own work", () => {
    const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
    for (const p of PAIRS) {
      expect(byId.get(p.a)?.work).toBe(p.work);
      expect(byId.get(p.b)?.work).toBe(p.work);
    }
    expect(WORKS.length).toBeGreaterThan(0);
  });
});

describe("lookups", () => {
  it("same-type lookup only returns that type", () => {
    for (const c of sameType("INTJ", [])) expect(c.mbti).toBe("INTJ");
  });
  it("never offers a romantic pair involving a minor", () => {
    for (const a of ["ENFP", "INTJ", "ISFJ"] as const)
      for (const b of ["ESTP", "INFP", "ENTJ"] as const)
        for (const m of cpMatches(a, b, "partner", [], 10).matches) {
          expect(["minor", "child"]).not.toContain(m.asA.age_band);
          expect(["minor", "child"]).not.toContain(m.asB.age_band);
        }
  });
});
