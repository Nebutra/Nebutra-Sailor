import { type SystemPairResult, systemPairs } from "@/lib/color/bridge";
import type { SemanticPalette } from "@/lib/color/semantic";
import { Chip, Table, Td, Th, Tr } from "../app/(tokens)/tokens/_components/primitives";

/**
 * The pairings the system's components put on screen, with the generated
 * palette assigned the way the house language assigns its own: page and card
 * from the neutral, the primary action from the brand, the status text from
 * each status's step 11. Each is measured with WCAG 2.2 and with APCA.
 */

function Sample({ pair }: { pair: SystemPairResult }) {
  if (pair.kind === "text") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-8 w-12 items-center justify-center rounded-md border border-border font-medium text-sm"
        // Generated colours: the pairing being measured.
        style={{ color: pair.fgHex, backgroundColor: pair.bgHex }}
      >
        Aa
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-12 items-center justify-center rounded-md border border-border"
      style={{ backgroundColor: pair.bgHex }}
    >
      <span className="block h-4 w-7 rounded-sm border-2" style={{ borderColor: pair.fgHex }} />
    </span>
  );
}

function Reading({
  label,
  value,
  pass,
  min,
  unit,
}: {
  label: string;
  value: string;
  pass: boolean;
  min: number;
  unit: "ratio" | "lc";
}) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="w-14 text-foreground tabular-nums">
        <span className="sr-only">{label} </span>
        {unit === "lc" ? <span className="text-muted-foreground">Lc </span> : null}
        {value}
        {unit === "ratio" ? <span className="text-muted-foreground">:1</span> : null}
      </span>
      <Chip tone={pass ? "pass" : "fail"}>
        {pass ? "Pass" : "Miss"} · {min}
      </Chip>
    </span>
  );
}

/** One mode's cell: the sample, then WCAG 2 over APCA, so both modes fit a desktop column. */
function Readings({ pair }: { pair: SystemPairResult }) {
  return (
    <Td>
      <span className="flex items-center gap-3">
        <Sample pair={pair} />
        <span className="flex flex-col gap-1">
          <Reading
            label="WCAG 2"
            min={pair.wcagMin}
            pass={pair.passesWcag}
            unit="ratio"
            value={pair.wcag.toFixed(2)}
          />
          <Reading
            label="APCA"
            min={pair.apcaMin}
            pass={pair.passesApca}
            unit="lc"
            value={Math.abs(pair.apca).toFixed(0)}
          />
        </span>
      </span>
    </Td>
  );
}

function summary(pairs: readonly SystemPairResult[]) {
  return {
    wcag: pairs.filter((pair) => pair.passesWcag).length,
    apca: pairs.filter((pair) => pair.passesApca).length,
  };
}

export function PaletteContrast({ palette }: { palette: SemanticPalette }) {
  const light = systemPairs(palette, "light");
  const dark = systemPairs(palette, "dark");
  const totals = {
    light: { ...summary(light), of: light.length },
    dark: { ...summary(dark), of: dark.length },
  };

  return (
    <div className="flex flex-col gap-4">
      <dl className="m-0 grid gap-3 sm:grid-cols-2">
        {(["light", "dark"] as const).map((mode) => (
          <div className="rounded-lg border border-border bg-card px-4 py-3" key={mode}>
            <dt className="text-muted-foreground text-xs">{mode === "light" ? "Light" : "Dark"}</dt>
            <dd className="m-0 mt-1 text-foreground text-sm tabular-nums">
              <bdi>
                {totals[mode].wcag} of {totals[mode].of} pass WCAG 2 · {totals[mode].apca} of{" "}
                {totals[mode].of} pass APCA
              </bdi>
            </dd>
          </div>
        ))}
      </dl>
      <Table>
        <thead>
          <tr>
            <Th className="text-start">Pairing</Th>
            <Th className="text-start">Light · WCAG 2 and APCA</Th>
            <Th className="text-start">Dark · WCAG 2 and APCA</Th>
          </tr>
        </thead>
        <tbody>
          {light.map((pair, index) => {
            const night = dark[index];
            return (
              <Tr index={index} key={pair.id}>
                <Td className="min-w-56">
                  <p className="m-0 text-foreground text-sm">{pair.label}</p>
                  <p className="m-0 whitespace-nowrap font-mono text-2xs text-muted-foreground">
                    <bdi>
                      {pair.fg} on {pair.bg}
                    </bdi>
                  </p>
                </Td>
                <Readings pair={pair} />
                {night ? <Readings pair={night} /> : <Td>—</Td>}
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
