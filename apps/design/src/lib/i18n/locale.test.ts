import { existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import {
  counterpart,
  isTranslated,
  linksToEnglish,
  localeAlternates,
  localeFromPath,
  localizePath,
  stripLocale,
  TRANSLATED_PATHS,
} from "@/lib/i18n/locale";

describe("localeFromPath", () => {
  it("reads Chinese from the /zh segment and English everywhere else", () => {
    expect(localeFromPath("/zh")).toBe("zh-CN");
    expect(localeFromPath("/zh/")).toBe("zh-CN");
    expect(localeFromPath("/zh/design")).toBe("zh-CN");
    expect(localeFromPath("/")).toBe("en");
    expect(localeFromPath("/design")).toBe("en");
  });

  it("matches the whole segment, not a prefix", () => {
    expect(localeFromPath("/zhx")).toBe("en");
    expect(localeFromPath("/components/zh")).toBe("en");
  });
});

describe("stripLocale", () => {
  it("removes the locale segment and leaves the English path", () => {
    expect(stripLocale("/zh")).toBe("/");
    expect(stripLocale("/zh/develop")).toBe("/develop");
    expect(stripLocale("/develop")).toBe("/develop");
    expect(stripLocale("/zhx")).toBe("/zhx");
  });
});

describe("localizePath", () => {
  it("points a translated page at its Chinese URL", () => {
    expect(localizePath("/", "zh-CN")).toBe("/zh");
    expect(localizePath("/design", "zh-CN")).toBe("/zh/design");
    expect(localizePath("/design#principles", "zh-CN")).toBe("/zh/design#principles");
  });

  it("leaves a page that is not translated on its English URL", () => {
    expect(localizePath("/tokens/color", "zh-CN")).toBe("/tokens/color");
    expect(localizePath("/components/button", "zh-CN")).toBe("/components/button");
  });

  it("never touches files, other sites or protocol-relative URLs", () => {
    expect(localizePath("/llms.txt", "zh-CN")).toBe("/llms.txt");
    expect(localizePath("https://example.com/design", "zh-CN")).toBe("https://example.com/design");
    expect(localizePath("//example.com/design", "zh-CN")).toBe("//example.com/design");
  });

  it("returns the English URL for English, even from a Chinese one", () => {
    expect(localizePath("/design", "en")).toBe("/design");
    expect(localizePath("/zh/design", "en")).toBe("/design");
    expect(localizePath("/zh", "en")).toBe("/");
  });
});

describe("isTranslated", () => {
  it("knows the first slice and nothing else", () => {
    for (const path of TRANSLATED_PATHS) expect(isTranslated(path), path).toBe(true);
    expect(isTranslated("/zh/design")).toBe(true);
    expect(isTranslated("/design/")).toBe(true);
    expect(isTranslated("/tokens")).toBe(false);
  });
});

describe("linksToEnglish", () => {
  it("is true for a page of this site that has no version in the language being read", () => {
    expect(linksToEnglish("/tokens/color", "zh-CN")).toBe(true);
    expect(linksToEnglish("/palette#export", "zh-CN")).toBe(true);
  });

  it("is false for a translated page, a file, another site, or an English reader", () => {
    expect(linksToEnglish("/design", "zh-CN")).toBe(false);
    expect(linksToEnglish("/zh/develop", "zh-CN")).toBe(false);
    expect(linksToEnglish("/llms.txt", "zh-CN")).toBe(false);
    expect(linksToEnglish("https://example.com/tokens", "zh-CN")).toBe(false);
    expect(linksToEnglish("//example.com/tokens", "zh-CN")).toBe(false);
    expect(linksToEnglish("/tokens/color", "en")).toBe(false);
  });
});

describe("the Chinese routes", () => {
  const zhRoot = join(__dirname, "..", "..", "app", "zh");

  /** Every `page.tsx` under `app/zh`, as the English path it translates. */
  function zhPages(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return entry.name.startsWith("[") ? [] : zhPages(path);
      if (entry.name !== "page.tsx") return [];
      const segments = relative(zhRoot, dir).split(sep).filter(Boolean);
      return [`/${segments.join("/")}`];
    });
  }

  it("has a page under app/zh for every translated path", () => {
    for (const path of TRANSLATED_PATHS) {
      const file = join(zhRoot, ...path.split("/").filter(Boolean), "page.tsx");
      expect(existsSync(file), path).toBe(true);
    }
  });

  it("lists every page under app/zh as translated, so its links and switcher find it", () => {
    expect(zhPages(zhRoot).sort()).toEqual([...TRANSLATED_PATHS].sort());
  });
});

describe("counterpart", () => {
  it("maps a translated page to the same page in the other language", () => {
    expect(counterpart("/develop", "zh-CN")).toBe("/zh/develop");
    expect(counterpart("/zh/develop", "en")).toBe("/develop");
    expect(counterpart("/", "zh-CN")).toBe("/zh");
    expect(counterpart("/zh", "en")).toBe("/");
  });

  it("goes to the other language's home when the page has no twin", () => {
    expect(counterpart("/tokens/color", "zh-CN")).toBe("/zh");
    expect(counterpart("/zh/nope", "en")).toBe("/");
  });

  it("stays put when asked for the language already shown", () => {
    expect(counterpart("/zh/design", "zh-CN")).toBe("/zh/design");
    expect(counterpart("/tokens", "en")).toBe("/tokens");
  });
});

describe("localeAlternates", () => {
  it("names both versions and an English default, and points canonical at itself", () => {
    expect(localeAlternates("/design", "zh-CN")).toEqual({
      canonical: "/zh/design",
      languages: { en: "/design", "zh-CN": "/zh/design", "x-default": "/design" },
    });
    expect(localeAlternates("/", "en")).toEqual({
      canonical: "/",
      languages: { en: "/", "zh-CN": "/zh", "x-default": "/" },
    });
  });

  it("refuses a page that has no Chinese version", () => {
    expect(() => localeAlternates("/tokens", "en")).toThrow(/not translated/);
  });
});
