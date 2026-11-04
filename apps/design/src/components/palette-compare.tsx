"use client";

import { LANGUAGES, useDesignLanguage } from "@nebutra/theme/language-switcher";
import * as React from "react";
import {
  type CompareRow,
  compareLadder,
  compareSystem,
  type LadderRow,
  referenceLadders,
  type Verdict,
} from "@/lib/color/compare";
import type { Mode } from "@/lib/color/scale";
import type { SemanticPalette } from "@/lib/color/semantic";
import { Chip, Table, Td, Th, Tr } from "../app/(tokens)/tokens/_components/primitives";
import { Segmented } from "./segmented";

const VERDICT_TONE = { same: "pass", close: "neutral", different: "accent" } as const;
const VERDICT_LABEL: Record<Verdict, string> = {
  same: "same",
  close: "close",
  different: "different",
};

const MODES = { Light: "light", Dark: "dark" } as const;
type ModeLabel = keyof typeof MODES;

function Dot({ hex, label }: { hex: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-5 shrink-0 rounded-sm ring-1 ring-border ring-inset"
        // Generated or reference colour: the thing being compared.
        style={{ backgroundColor: hex }}
      />
      <span className="font-mono text-muted-foreground text-xs">
        <bdi>{label}</bdi>
      </span>
    </span>
  );
}

function LadderCompare({ title, rows }: { title: string; rows: readonly LadderRow[] }) {
  const same = rows.filter((row) => row.verdict === "same").length;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span className="text-foreground">{title}</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          <bdi>
            {same} of {rows.length} steps within ΔE 0.02
          </bdi>
        </span>
      </p>
      <div
        aria-label={`${title}: generated ladder above, reference below`}
        className="grid grid-cols-12 overflow-hidden rounded-md border border-border"
        role="img"
      >
        {rows.map((row) => (
          <span
            className="block h-6 transition-colors duration-flow ease-out motion-reduce:transition-none"
            key={`g-${row.step}`}
            style={{ backgroundColor: row.generated }}
          />
        ))}
        {rows.map((row) => (
          <span
            className="block h-6"
            key={`r-${row.step}`}
            style={{ backgroundColor: row.reference }}
          />
        ))}
      </div>
      <div className="grid grid-cols-12 text-center font-mono text-2xs text-muted-foreground tabular-nums">
        {rows.map((row) => (
          <span
            className={row.verdict === "same" ? "text-success-strong" : undefined}
            key={`d-${row.step}`}
          >
            {row.delta.toFixed(2)}
          </span>
        ))}
      </div>
    </div>
  );
}

function SystemTable({ rows }: { rows: readonly CompareRow[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th className="text-start">Variable</Th>
          <Th className="text-start">Generated</Th>
          <Th className="text-start">Design language</Th>
          <Th className="text-start">ΔE OK</Th>
          <Th className="text-start">Verdict</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <Tr index={index} key={row.variable}>
            <Td>
              <p className="m-0 text-foreground text-sm">{row.label}</p>
              <p className="m-0 font-mono text-muted-foreground text-xs">
                <bdi>{row.variable}</bdi>
              </p>
            </Td>
            <Td>
              <Dot hex={row.generated} label={row.generated} />
            </Td>
            <Td>
              <Dot hex={row.reference} label={row.reference} />
            </Td>
            <Td className="text-foreground tabular-nums">{row.delta.toFixed(3)}</Td>
            <Td>
              <Chip tone={VERDICT_TONE[row.verdict]}>{VERDICT_LABEL[row.verdict]}</Chip>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}

/**
 * The generated palette beside the design language the header has selected:
 * the same semantic variables, and the ladders where the language ships one.
 * Distance is OKLab ΔE, so 0.02 is a difference most people will not see side
 * by side and anything over 0.06 is a different colour.
 */
export function PaletteCompare({ palette }: { palette: SemanticPalette }) {
  const { active, ready } = useDesignLanguage();
  const [modeLabel, setModeLabel] = React.useState<ModeLabel>("Light");
  const mode: Mode = MODES[modeLabel];
  const language = LANGUAGES.find((entry) => entry.id === active);
  const name = language?.name ?? active;

  const rows = React.useMemo(() => compareSystem(palette, active, mode), [palette, active, mode]);
  const ladders = React.useMemo(() => {
    const reference = referenceLadders(active, mode);
    const brand = palette.roles.find((role) => role.id === "brand")?.[mode] ?? [];
    const neutral = palette.roles.find((role) => role.id === "neutral")?.[mode] ?? [];
    return {
      brand: reference.brand ? compareLadder(brand, reference.brand) : null,
      neutral: reference.neutral ? compareLadder(neutral, reference.neutral) : null,
    };
  }, [palette, active, mode]);
  const same = rows.filter((row) => row.verdict === "same").length;
  const close = rows.filter((row) => row.verdict === "close").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" className="m-0 text-muted-foreground text-sm">
          Against <span className="font-medium text-foreground">{ready ? name : "…"}</span>, the
          language picked in the header.{" "}
          <span className="tabular-nums">
            <bdi>
              {same} of {rows.length} variables match, {close} are close.
            </bdi>
          </span>
        </p>
        <Segmented
          label="Mode to compare"
          onValueChange={setModeLabel}
          options={Object.keys(MODES) as ModeLabel[]}
          value={modeLabel}
        />
      </div>

      {ladders.brand || ladders.neutral ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {ladders.brand ? (
            <LadderCompare rows={ladders.brand} title="Brand against --blue-1…12" />
          ) : null}
          {ladders.neutral ? (
            <LadderCompare rows={ladders.neutral} title={`Neutral against ${name}'s neutral`} />
          ) : null}
        </div>
      ) : null}

      <SystemTable rows={rows} />
      {active === "factory" ? (
        <p className="m-0 max-w-3xl text-muted-foreground text-xs">
          Factory paints its primary action in ink, not in the brand solid, so Primary action reads
          as different by design. The preview puts the brand solid there so the palette is visible.
        </p>
      ) : null}
    </div>
  );
}
