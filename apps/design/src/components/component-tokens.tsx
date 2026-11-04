// biome-ignore-all lint/a11y/noRedundantRoles: Below md the rows are display-overridden to stack, which drops native table semantics in Safari/VoiceOver; the explicit roles restore them.
"use client";

/**
 * The design tokens table on a component page.
 *
 * Which variables are listed is decided at build time, from the component's
 * source (lib/components/component-tokens.ts). What they are worth is read
 * here, in the browser, off an element on this page: the design language and
 * mode in the header decide the value, so the table shows the value the
 * preview above it renders with, and changes when they change.
 *
 * Whether the active language sets a token is also decided at build time, from
 * the same `emitBrandCss` output its skin file is generated from.
 */

import { useDesignLanguage } from "@nebutra/theme/language-switcher";
import { Badge, CopyButton } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import type { ComponentToken, TokenCategory } from "@/lib/components/component-tokens";

export interface TokenLanguage {
  id: string;
  name: string;
  /** The component's tokens this language's skin declares. */
  declares: string[];
}

const CATEGORY_LABEL: Record<TokenCategory, string> = {
  colour: "Colour",
  radius: "Radius",
  elevation: "Elevation",
  typography: "Typography",
  motion: "Motion",
  spacing: "Spacing",
  size: "Size",
  layer: "Layer",
  other: "Other",
};

const TH = "px-3 py-2 text-start font-medium text-muted-foreground text-xs";

/** `225 7.7% 10.2%`: an HSL triple the stylesheet wraps in hsl() where it is used. */
const HSL_CHANNELS = /^-?\d+(\.\d+)?(deg)?\s+\d+(\.\d+)?%\s+\d+(\.\d+)?%(\s*\/\s*[\d.]+%?)?$/;
const COLOUR_VALUE =
  /^(#[0-9a-f]{3,8}\b|(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix)\()/i;

function paintFor(name: string, value: string): string | null {
  if (HSL_CHANNELS.test(value)) return `hsl(var(${name}))`;
  if (COLOUR_VALUE.test(value) || value === "transparent") return `var(${name})`;
  return null;
}

interface Reading {
  values: Record<string, string>;
  dark: boolean;
}

/** Computed values of `names` on `probe`, re-read whenever <html> changes. */
function useComputedValues(
  probe: React.RefObject<HTMLElement | null>,
  names: readonly string[],
): Reading | null {
  const [reading, setReading] = React.useState<Reading | null>(null);

  React.useEffect(() => {
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const element = probe.current;
        if (!element) return;
        const style = getComputedStyle(element);
        const values: Record<string, string> = {};
        for (const name of names) values[name] = style.getPropertyValue(name).trim();
        setReading({ values, dark: document.documentElement.classList.contains("dark") });
      });
    };

    read();
    // The header writes the language and mode onto <html>: data-brand and the
    // dark class. Any attribute change there can move a value.
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [probe, names]);

  return reading;
}

export function ComponentTokens({
  tokens,
  languages,
}: {
  tokens: ComponentToken[];
  languages: TokenLanguage[];
}) {
  const probe = React.useRef<HTMLSpanElement>(null);
  const names = React.useMemo(() => tokens.map((token) => token.name), [tokens]);
  const reading = useComputedValues(probe, names);
  const { active, ready } = useDesignLanguage();
  const language = languages.find((entry) => entry.id === active) ?? languages[0];
  const declared = new Set(language?.declares ?? []);

  const groups = React.useMemo(() => {
    const map = new Map<TokenCategory, ComponentToken[]>();
    for (const token of tokens)
      map.set(token.category, [...(map.get(token.category) ?? []), token]);
    return [...map];
  }, [tokens]);

  const languageName = ready && language ? language.name : null;
  const modeName = reading ? (reading.dark ? "dark" : "light") : null;

  return (
    <div className="flex flex-col gap-4">
      <span aria-hidden className="hidden" ref={probe} />
      <p aria-live="polite" className="m-0 text-muted-foreground text-sm">
        {languageName && modeName ? (
          <>
            Values in <span className="font-medium text-foreground">{languageName}</span>,{" "}
            {modeName} mode. {tokens.length} {tokens.length === 1 ? "token" : "tokens"}
            {declared.size > 0 ? `, ${declared.size} set by ${languageName}` : ""}.
          </>
        ) : (
          <>Reading values from this page…</>
        )}
      </p>

      <div className="overflow-hidden rounded-lg border border-hairline bg-card shadow-xs">
        <table className="w-full border-collapse text-sm" role="table">
          <thead className="max-md:sr-only" role="rowgroup">
            <tr className="border-hairline border-b bg-background" role="row">
              <th className={cn(TH, "w-[30%]")} role="columnheader" scope="col">
                Token
              </th>
              <th className={cn(TH, "w-[26%]")} role="columnheader" scope="col">
                Used as
              </th>
              <th className={TH} role="columnheader" scope="col">
                Value
              </th>
              <th className={cn(TH, "w-[16%]")} role="columnheader" scope="col">
                Source
              </th>
            </tr>
          </thead>
          {groups.map(([category, rows]) => (
            <tbody key={category} role="rowgroup">
              <tr className="border-hairline border-b bg-muted/40" role="row">
                <th
                  className="px-3 py-1.5 text-start font-medium text-foreground text-xs"
                  colSpan={4}
                  scope="rowgroup"
                >
                  {CATEGORY_LABEL[category]}
                  <span className="ms-2 font-normal text-muted-foreground">{rows.length}</span>
                </th>
              </tr>
              {rows.map((token) => (
                <TokenRow
                  declared={declared.has(token.name)}
                  key={token.name}
                  languageName={languageName}
                  token={token}
                  value={reading ? (reading.values[token.name] ?? "") : null}
                />
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

const SHOWN_USAGES = 3;

function TokenRow({
  token,
  value,
  declared,
  languageName,
}: {
  token: ComponentToken;
  value: string | null;
  declared: boolean;
  languageName: string | null;
}) {
  // A compiled read has no runtime variable behind it: show what Tailwind
  // wrote into the class, which is what renders.
  const shown = token.compiled ? (token.literal ?? "") : value;
  const paint = shown && !token.compiled ? paintFor(token.name, shown) : null;
  const hidden = token.usages.length - SHOWN_USAGES;

  return (
    <tr
      className="border-hairline border-b align-top last:border-b-0 max-md:flex max-md:flex-col max-md:gap-1.5 max-md:px-4 max-md:py-3"
      role="row"
    >
      <td className="px-3 py-2 max-md:block max-md:p-0" role="cell">
        <CopyButton
          className="-ms-2 h-auto max-w-full justify-start whitespace-normal break-all py-0.5 text-start font-mono text-foreground text-xs"
          copiedLabel={false}
          label={token.name}
          size="tiny"
          successMessage={`Copied ${token.name}`}
          tooltipText={`Copy ${token.name}`}
          value={token.name}
          variant="ghost"
        />
      </td>
      <td className="px-3 py-2 max-md:block max-md:p-0" role="cell">
        <span className="block text-foreground text-xs">
          {token.roles.length > 0 ? token.roles.join(", ") : CATEGORY_LABEL[token.category]}
        </span>
        <span className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
          {token.usages.slice(0, SHOWN_USAGES).map((usage) => (
            <code className="break-all font-mono text-muted-foreground text-xs" key={usage}>
              {usage}
            </code>
          ))}
          {hidden > 0 ? (
            <span className="text-muted-foreground text-xs">and {hidden} more</span>
          ) : null}
        </span>
      </td>
      <td className="px-3 py-2 max-md:block max-md:p-0" role="cell">
        <ValueCell compiled={token.compiled} paint={paint} value={shown} />
      </td>
      <td className="px-3 py-2 max-md:block max-md:p-0" role="cell">
        {token.compiled ? (
          <span className="text-muted-foreground text-xs">Compiled in</span>
        ) : declared && languageName ? (
          <Badge size="sm" variant="secondary">
            Set by {languageName}
          </Badge>
        ) : (
          <span className="text-muted-foreground text-xs">Default</span>
        )}
      </td>
    </tr>
  );
}

function ValueCell({
  value,
  paint,
  compiled,
}: {
  value: string | null;
  paint: string | null;
  compiled: boolean;
}) {
  if (value === null) {
    return (
      <span className="text-muted-foreground text-xs">
        <span aria-hidden>–</span>
        <span className="sr-only">Reading</span>
      </span>
    );
  }
  if (value === "") {
    return (
      <span className="text-muted-foreground text-xs">
        Not set. The fallback in the component source applies.
      </span>
    );
  }
  return (
    <>
      <span className="flex items-start gap-2">
        {paint ? (
          <span
            aria-hidden
            className="mt-0.5 size-4 shrink-0 rounded-[var(--radius-sm)] border border-hairline"
            style={{ background: paint }}
          />
        ) : null}
        <code className="min-w-0 break-all font-mono text-foreground text-xs">{value}</code>
      </span>
      {compiled ? (
        <span className="mt-0.5 block text-muted-foreground text-xs">
          Written into the class at build time, so no design language can change it.
        </span>
      ) : null}
    </>
  );
}
