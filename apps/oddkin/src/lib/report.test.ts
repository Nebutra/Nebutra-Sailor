import { describe, expect, it } from "vitest";
import { decodeAnswers, encodeAnswers, QUESTIONS } from "./quiz";
import { formOf, pairReport, personalCard } from "./report";

const all = (n: number) => QUESTIONS.map(() => n);

describe("answers codec", () => {
  it("round-trips and rejects malformed input", () => {
    const a = QUESTIONS.map((_, i) => i % 3);
    expect(decodeAnswers(encodeAnswers(a))).toEqual(a);
    expect(decodeAnswers("012")).toBeNull();
    expect(decodeAnswers("9".repeat(QUESTIONS.length))).toBeNull();
  });
});

describe("personal card", () => {
  it("maps outward answers to butter and inward to cloud", () => {
    expect(formOf(all(0))).toBe("butter");
    expect(formOf(all(2))).toBe("cloud");
  });
  it("quotes three traits from the answers", () => {
    const card = personalCard(all(0));
    expect(card.traits).toHaveLength(3);
    for (const t of card.traits) expect(t.a.length).toBeGreaterThan(0);
  });
});

describe("pair report", () => {
  it("finds no off-beat points for identical answers", () => {
    const r = pairReport(all(0), all(0), "friend");
    expect(r.offBeat).toHaveLength(0);
    expect(r.inSync.length).toBeGreaterThan(0);
    expect(r.talk.length).toBeGreaterThan(0);
  });
  it("cites both people's answers on every difference", () => {
    const r = pairReport(all(0), all(2), "partner");
    expect(r.offBeat.length).toBeGreaterThan(0);
    for (const e of r.offBeat) {
      expect(e.a).not.toBe(e.b);
      expect(e.b).toBeTruthy();
    }
    expect(r.talk).toHaveLength(3);
    expect(r.limits[0]).toContain("不能证明");
  });
});
