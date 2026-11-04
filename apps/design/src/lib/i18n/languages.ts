import { fingerprint } from "./content";
import type { Locale } from "./locale";

/**
 * Chinese for the design languages' taglines, which the header's language
 * menu shows under the list. The English lives in @nebutra/theme's
 * languages.json and is edited there, so each translation records a
 * fingerprint of the English it came from, as `content.ts` does for the
 * ecosystem: when the English changes, a test fails, and until the Chinese is
 * updated the menu shows the new English, marked as English. Language names
 * (Linear, Vercel) are names and stay as they are.
 */

/** Keyed by language id. */
export const ZH_LANGUAGE_TAGLINES: Readonly<Record<string, { source: string; text: string }>> = {
  factory: { source: "b8b6e2af", text: "Token 的原貌，不加皮肤" },
  cosmos: { source: "759ba38d", text: "图片为主，界面框架退后" },
  gsap: { source: "401be8d7", text: "高饱和，快速缓动" },
  linear: { source: "581354b5", text: "小圆角，低对比的界面框架" },
  notion: { source: "017e20c6", text: "纸张般的表面，柔和的墨色" },
  raycast: { source: "8cca6a76", text: "深色玻璃与一圈彩色光晕" },
  stripe: { source: "ea50d9c4", text: "柔和的层次，舒展的字号" },
  vanta: { source: "64fe7a38", text: "值得信赖的企业蓝" },
  vercel: { source: "97bcbc90", text: "单色、硬朗的边缘、顶边高光" },
};

/** A language's tagline on a page in `locale`; `english` when it has to fall back. Null when it has none. */
export function languageTagline(
  language: { id: string; tagline: string | null },
  locale: Locale,
): { text: string; english?: true } | null {
  if (!language.tagline) return null;
  if (locale === "en") return { text: language.tagline };
  const zh = ZH_LANGUAGE_TAGLINES[language.id];
  return zh && zh.source === fingerprint(language.tagline)
    ? { text: zh.text }
    : { text: language.tagline, english: true };
}
