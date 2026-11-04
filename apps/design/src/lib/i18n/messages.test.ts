import { describe, expect, it } from "vitest";
import { pages as enPages, shell as enShell, visuals as enVisuals } from "@/lib/i18n/en";
import { placeholders } from "@/lib/i18n/format";
import { pageMessages, shellMessages, visualMessages } from "@/lib/i18n/messages";
import { pages as zhPages, shell as zhShell, visuals as zhVisuals } from "@/lib/i18n/zh-CN";

/** Every leaf as "a.b.c" → value. */
function flatten(value: unknown, prefix = ""): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      for (const [path, leaf] of flatten(child, prefix ? `${prefix}.${key}` : key)) {
        out.set(path, leaf);
      }
    }
  } else {
    out.set(prefix, value);
  }
  return out;
}

const PACKS = [
  { pack: "shell", en: enShell, zh: zhShell },
  { pack: "visuals", en: enVisuals, zh: zhVisuals },
  { pack: "pages", en: enPages, zh: zhPages },
] as const;

describe.each(PACKS)("the $pack pack", ({ en, zh }) => {
  const source = flatten(en);
  const target = flatten(zh);

  it("has the same keys in English and Chinese", () => {
    expect([...target.keys()].sort()).toEqual([...source.keys()].sort());
  });

  it("has no empty or non-string message", () => {
    for (const map of [source, target]) {
      for (const [key, value] of map) {
        expect(typeof value, key).toBe("string");
        expect(String(value).trim(), key).not.toBe("");
      }
    }
  });

  it("uses the same slots in every message", () => {
    for (const [key, value] of source) {
      expect(placeholders(String(target.get(key) ?? "")), key).toEqual(placeholders(String(value)));
    }
  });

  it("is actually translated, not copied", () => {
    // Names stay as they are (IconBox, GitHub); prose must not.
    const same = [...source].filter(
      ([key, value]) => target.get(key) === value && /\s\p{Ll}+\s/u.test(String(value)),
    );
    expect(same.map(([key]) => key)).toEqual([]);
  });
});

describe("pack accessors", () => {
  it("hand back the pack for the locale", () => {
    expect(shellMessages("en")).toBe(enShell);
    expect(shellMessages("zh-CN")).toBe(zhShell);
    expect(visualMessages("zh-CN")).toBe(zhVisuals);
    expect(pageMessages("en")).toBe(enPages);
    expect(pageMessages("zh-CN")).toBe(zhPages);
  });
});
