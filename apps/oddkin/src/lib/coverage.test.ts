import { describe, expect, it } from "vitest";
import { cpMatches, type Scene } from "./catalog";
import { MBTI_TYPES } from "./socionics";

// Coverage report, not a pass/fail gate yet: how often does a user pair get a
// character pair with the same Socionics relation? (research/06 §4.4)
describe("cp coverage", () => {
  it("reports relation-matched coverage per scene", () => {
    const report: Record<string, string> = {};
    for (const scene of ["friend", "partner", "work", "family"] as Scene[]) {
      let hit = 0;
      let total = 0;
      for (const a of MBTI_TYPES)
        for (const b of MBTI_TYPES) {
          total++;
          if (cpMatches(a, b, scene, [], 1).matches[0]?.sameRelation) hit++;
        }
      report[scene] = `${hit}/${total}`;
    }
    console.log("relation-matched coverage", report);
    expect(Object.keys(report)).toHaveLength(4);
  });
});
