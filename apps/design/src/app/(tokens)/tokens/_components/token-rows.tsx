/**
 * Row renderers shared by the token reference tables.
 *
 * Clean by default: every token name or Tailwind utility is one-click copyable
 * via `CopyTokenPill`, and verbose JSON `$description` memos are no longer
 * dumped below every row.
 */

import { Tooltip, TooltipContent, TooltipTrigger } from "@nebutra/ui/primitives";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";
import type { MeasuredColor, Pairing, SimpleToken, Token } from "@/lib/tokens";
import { formatRatio, TIER_LABEL } from "@/lib/tokens";
import { Chip, Mono, Td, Th, Tr, VarName } from "./primitives";
import { CopyTokenPill } from "./token-interactive";

function ChipWithTooltip({
  tone = "neutral",
  tooltip,
  children,
}: {
  tone?: Parameters<typeof Chip>[0]["tone"];
  tooltip: string;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a tooltip trigger has to be reachable by keyboard
          tabIndex={0}
          className="inline-flex rounded-sm"
        >
          <Chip tone={tone}>{children}</Chip>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

/** A colour chip painted with the token's own resolved value. */
export function Swatch({
  hex,
  size = "md",
  title,
}: {
  hex: string | null;
  size?: "sm" | "md" | "lg";
  title?: string;
}) {
  const dimension = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-5 w-5" : "h-9 w-9";
  const tooltipLabel = hex === null ? "Resolves at runtime via CSS var()" : (title ?? hex);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a tooltip trigger has to be reachable by keyboard
          tabIndex={0}
          className={
            hex === null
              ? `${dimension} shrink-0 rounded-md border border-border bg-muted`
              : `${dimension} shrink-0 rounded-md border border-border/60 shadow-ambient-sm`
          }
          style={hex === null ? undefined : { backgroundColor: hex }}
        />
      </TooltipTrigger>
      <TooltipContent className="text-xs">{tooltipLabel}</TooltipContent>
    </Tooltip>
  );
}

/** OKLCH read-out. Computed from the resolved value; never stored. */
export function OklchCell({ entry }: { entry: MeasuredColor }) {
  if (!entry.oklch) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  const { l, c, h } = entry.oklch;
  return (
    <span className="font-mono text-muted-foreground text-xs tabular-nums">
      L* {(l * 100).toFixed(1)} · C {c.toFixed(3)} · H {h.toFixed(1)}°
    </span>
  );
}

function verdictTone(pairing: Pairing) {
  if (pairing.verdict.passes === null) return "neutral" as const;
  if (pairing.verdict.passes) return "pass" as const;
  return pairing.normative ? ("fail" as const) : ("warn" as const);
}

function verdictLabel(pairing: Pairing): string {
  const { verdict } = pairing;
  if (verdict.required === null) return formatRatio(verdict.ratio);
  if (verdict.passes) return formatRatio(verdict.ratio);
  return `${formatRatio(verdict.ratio)} · <${verdict.required}:1`;
}

export function PairingChip({ pairing }: { pairing: Pairing }) {
  const large =
    pairing.verdict.passes === false && pairing.verdict.passesLarge
      ? " · clears 3:1 large-text"
      : "";
  return (
    <ChipWithTooltip
      tone={verdictTone(pairing)}
      tooltip={`vs --${pairing.backdrop.cssVar}: ${pairing.basis}${large}`}
    >
      {verdictLabel(pairing)}
      <span className="font-normal opacity-70">on --{pairing.backdrop.cssVar}</span>
    </ChipWithTooltip>
  );
}

export function PairingList({ entry }: { entry: MeasuredColor }) {
  if (entry.pairings.length === 0) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {entry.pairings.map((pairing) => (
        <PairingChip key={`${pairing.backdrop.cssVar}-${pairing.basis}`} pairing={pairing} />
      ))}
    </span>
  );
}

export function Provenance({ token }: { token: Token }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      <ChipWithTooltip
        tone="neutral"
        tooltip={`Declared in tokens/${token.source === "core" || token.source === "semantic" ? "" : "themes/"}${token.source}.json`}
      >
        {token.source}.json
      </ChipWithTooltip>
      {token.derivation ? (
        <ChipWithTooltip tone="accent" tooltip={`Derived in ${token.derivation.space}`}>
          computed
        </ChipWithTooltip>
      ) : null}
      {token.isAlias && !token.derivation ? (
        <ChipWithTooltip tone="neutral" tooltip={`Alias of {${token.aliasTarget}}`}>
          → {token.aliasTarget}
        </ChipWithTooltip>
      ) : null}
      {token.runtimeOnly ? (
        <ChipWithTooltip tone="neutral" tooltip="Resolves in the browser via var()">
          var()
        </ChipWithTooltip>
      ) : null}
    </span>
  );
}

export function ColorTableHead() {
  return (
    <thead>
      <tr>
        <Th className="w-[13rem]">
          <LocaleText en="Token" zh="令牌" />
        </Th>
        <Th className="w-[9rem]">
          <LocaleText en="Value" zh="色值" />
        </Th>
        <Th className="w-[12.5rem]">OKLCH</Th>
        <Th>
          <LocaleText en="Contrast" zh="实测对比度" />
        </Th>
        <Th className="w-[13rem]">
          <LocaleText en="Source" zh="来源" />
        </Th>
      </tr>
    </thead>
  );
}

export function ColorRow({ entry, index }: { entry: MeasuredColor; index: number }) {
  const { token } = entry;
  const copyTarget = token.cssVar ? `var(--${token.cssVar})` : token.resolved;
  return (
    <Tr index={index}>
      <Td>
        <span className="flex items-center gap-2.5">
          <Swatch hex={entry.hex} size="sm" />
          <span className="min-w-0">
            {token.cssVar ? (
              <CopyTokenPill label={`--${token.cssVar}`} value={copyTarget} />
            ) : (
              <VarName name={token.cssVar} />
            )}
            <span className="mt-0.5 block ps-2 text-2xs text-muted-foreground">
              {entry.role === "unknown" ? TIER_LABEL[token.tier] : entry.role}
            </span>
          </span>
        </span>
      </Td>
      <Td>
        <Mono>{token.resolved}</Mono>
        {entry.alpha < 1 ? (
          <span className="block text-2xs text-muted-foreground">α {entry.alpha}</span>
        ) : null}
      </Td>
      <Td>
        <OklchCell entry={entry} />
      </Td>
      <Td>
        <PairingList entry={entry} />
      </Td>
      <Td>
        <Provenance token={token} />
      </Td>
    </Tr>
  );
}

/** Kept as a clean no-op export so any legacy call site compiles without noise. */
export function DescriptionRow(_props: { entry: MeasuredColor; index: number }) {
  return null;
}

export function SimpleRow({ item, index }: { item: SimpleToken; index: number }) {
  const utilityOrFallback = item.use.utility ?? item.use.fallback;
  return (
    <Tr index={index}>
      <Td className="w-[14rem]">
        {item.token.cssVar ? (
          <CopyTokenPill label={`--${item.token.cssVar}`} value={`var(--${item.token.cssVar})`} />
        ) : (
          <VarName name={item.token.cssVar} />
        )}
      </Td>
      <Td className="w-[15rem]">
        <Mono>{item.token.resolved}</Mono>
      </Td>
      <Td className="w-[14rem]">
        <CopyTokenPill value={utilityOrFallback} />
      </Td>
      <Td>
        <Provenance token={item.token} />
      </Td>
    </Tr>
  );
}

export function SimpleTableHead({
  valueLabel = "Value",
  valueLabelZh = "参数值",
}: {
  valueLabel?: string;
  valueLabelZh?: string;
}) {
  return (
    <thead>
      <tr>
        <Th>
          <LocaleText en="Token" zh="令牌" />
        </Th>
        <Th>
          <LocaleText en={valueLabel} zh={valueLabelZh} />
        </Th>
        <Th>
          <LocaleText en="Class / CSS" zh="推荐写法" />
        </Th>
        <Th>
          <LocaleText en="Source" zh="来源" />
        </Th>
      </tr>
    </thead>
  );
}
