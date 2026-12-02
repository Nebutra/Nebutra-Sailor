import { type CSSProperties, useId } from "react";
import brand from "@/generated/brand.json";

/**
 * The KCQ lockup: canonical Leaf Green (`#2E6B3A`) solid disc with faint frosted-glass
 * Candle-Chevron K glyph + `KLineChartQuant` wordmark (Outfit 600, v3.0 Leaf Green Lockup Standard)
 * as vector outlines generated from the font. The wordmark outline is one cached SVG drawn as a CSS
 * mask in currentColor, so it follows the theme and no display face loads. Never translated.
 */
export function BrandMark() {
  const frostId = `kcq-mark-frost-${useId()}`;
  const word = {
    "--kcq-wordmark": `url("${brand.wordmark}")`,
    aspectRatio: `${brand.width} / ${brand.height}`,
  } as CSSProperties;
  return (
    <span className="kcq-brand" translate="no">
      <svg
        className="kcq-brand-glyph"
        viewBox="0 0 256 256"
        width="20"
        height="20"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={frostId} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#FFFFFF" stopOpacity="0.97" />
            <stop offset="0.65" stopColor="#F7F9FB" stopOpacity="0.92" />
            <stop offset="1" stopColor="#EDF1F5" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <circle cx="128" cy="128" r="124" fill="#2E6B3A" />
        <g transform="translate(54 54) scale(0.58)">
          <path
            fill={`url(#${frostId})`}
            stroke="#FFFFFF"
            strokeOpacity="0.18"
            strokeWidth="0.9"
            d={brand.glyph256}
          />
        </g>
      </svg>
      <span className="kcq-brand-word" style={word} role="img" aria-label="KLineChartQuant" />
    </span>
  );
}
