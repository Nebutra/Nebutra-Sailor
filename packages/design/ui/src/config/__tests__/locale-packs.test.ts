import * as config from "@nebutra/ui/config";
import { DEFAULT_UI_LABELS, enUS, type Locale, zhCN } from "@nebutra/ui/config";
import { describe, expect, it } from "vitest";

/**
 * Every pack must carry exactly the keys of `enUS`. At type level that is `satisfies Locale` on
 * each pack (a missing or extra key fails `tsc`); this file is the runtime half, and it finds the
 * packs by shape so a new one is covered the day it is exported.
 */
function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "labels" in value &&
    "dateLocale" in value
  );
}

const packs = Object.entries(config).filter((entry): entry is [string, Locale] =>
  isLocale(entry[1]),
);

function leaves(value: unknown, path: string[] = []): Array<[string, unknown]> {
  if (typeof value !== "object" || value === null) return [[path.join("."), value]];
  return Object.entries(value).flatMap(([key, child]) => leaves(child, [...path, key]));
}

function placeholders(text: string) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

const english = new Map(leaves(enUS.labels));

describe("locale packs", () => {
  it("finds the shipped packs", () => {
    expect(packs.map(([name]) => name).sort()).toEqual(["enUS", "zhCN"]);
  });

  it("enUS is the library's English, string for string", () => {
    expect(enUS.labels).toBe(DEFAULT_UI_LABELS);
  });

  for (const [name, pack] of packs) {
    describe(name, () => {
      it("has exactly the label keys of enUS", () => {
        const keys = leaves(pack.labels).map(([key]) => key);
        expect(keys.sort()).toEqual([...english.keys()].sort());
      });

      it("has only non-empty strings", () => {
        for (const [key, value] of leaves(pack.labels)) {
          expect(typeof value, key).toBe("string");
          expect((value as string).trim().length, key).toBeGreaterThan(0);
        }
      });

      it("keeps the English placeholders in every template", () => {
        for (const [key, value] of leaves(pack.labels)) {
          expect(placeholders(value as string), key).toEqual(
            placeholders(english.get(key) as string),
          );
        }
      });

      it("names itself with a canonical BCP-47 tag that matches its date locale", () => {
        expect(Intl.getCanonicalLocales(pack.code)).toEqual([pack.code]);
        expect(pack.dateLocale.code).toBe(pack.code);
      });
    });
  }

  it("zhCN translates every string rather than copying the English", () => {
    const copied = leaves(zhCN.labels)
      .filter(([key, value]) => value === english.get(key))
      .map(([key]) => key);
    expect(copied).toEqual([]);
  });
});
