import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { describe, expect, it } from "vitest";
import { fingerprint } from "@/lib/i18n/content";
import { languageTagline, ZH_LANGUAGE_TAGLINES } from "@/lib/i18n/languages";

const LANGUAGES = LANGUAGE_REGISTRY.languages;

describe("the design languages' taglines in Chinese", () => {
  it("translate every language that has a tagline, and nothing else", () => {
    const tagged = LANGUAGES.filter((language) => language.tagline).map((language) => language.id);
    expect(Object.keys(ZH_LANGUAGE_TAGLINES).sort()).toEqual(tagged.sort());
  });

  it("were translated from the English that is there now", () => {
    // When this fails, a tagline changed in @nebutra/theme: update the Chinese, then its source.
    for (const language of LANGUAGES) {
      if (!language.tagline) continue;
      expect(ZH_LANGUAGE_TAGLINES[language.id]?.source, language.id).toBe(
        fingerprint(language.tagline),
      );
    }
  });

  it("hand back the English on an English page, and on a Chinese one when it went stale", () => {
    const linear = LANGUAGES.find((language) => language.id === "linear");
    expect(linear?.tagline).toBeTruthy();
    if (!linear) return;
    expect(languageTagline(linear, "en")).toEqual({ text: linear.tagline });
    expect(languageTagline(linear, "zh-CN")).toEqual({
      text: ZH_LANGUAGE_TAGLINES.linear?.text,
    });
    expect(languageTagline({ ...linear, tagline: "something new" }, "zh-CN")).toEqual({
      text: "something new",
      english: true,
    });
    expect(languageTagline({ ...linear, tagline: null }, "zh-CN")).toBeNull();
  });
});
