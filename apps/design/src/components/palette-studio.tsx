"use client";

import * as React from "react";
import { scalesOf } from "@/lib/color/export";
import { hexToOklch, type Oklch } from "@/lib/color/oklch";
import { parseColor } from "@/lib/color/parse";
import {
  generateSemanticPalette,
  houseColors,
  type LockableRoleId,
  ROLES,
} from "@/lib/color/semantic";
import {
  decodeState,
  encodeColor,
  encodeState,
  NAME_RE,
  type PaletteState,
} from "@/lib/color/state";
import { ModeFrame, Section } from "../app/(tokens)/tokens/_components/primitives";
import { PaletteBar } from "./palette-bar";
import { PaletteCompare } from "./palette-compare";
import { PaletteContrast } from "./palette-contrast";
import { PaletteExport } from "./palette-export";
import { PaletteModePanel } from "./palette-mode-panel";
import { PalettePreview } from "./palette-preview";
import { PaletteRoles } from "./palette-roles";
import { PaletteSeed } from "./palette-seed";

const ROLE_IDS = new Set<string>(
  ROLES.filter((role) => role.id !== "brand").map((role) => role.id),
);
/** Safari throttles history calls; a slider drag would otherwise trip it. */
const URL_DEBOUNCE_MS = 250;

/** What the colour field shows for a seed: `#hex` when exact, `oklch()` when not. */
function fieldText(seed: Oklch): string {
  const encoded = encodeColor(seed);
  return encoded.startsWith("oklch") ? encoded : `#${encoded}`;
}

function nameErrorOf(name: string): string | null {
  if (!NAME_RE.test(name)) {
    return 'Lowercase letters, digits and hyphens, starting with a letter. Exporting as "brand" until then.';
  }
  if (ROLE_IDS.has(name))
    return `"${name}" is already a role's name. Exporting as "brand" until then.`;
  return null;
}

/**
 * The palette generator.
 *
 * One seed in; six role ladders out (brand, neutral, four statuses), twelve
 * steps each for light and for dark, measured against the pairings the system
 * uses and shown on the system's own components. Everything that shapes the
 * output lives in the query string, so a palette is a link.
 */
export function PaletteStudio({ defaultSeed }: { defaultSeed: string }) {
  const fallback = React.useMemo<PaletteState>(
    () => ({ seed: hexToOklch(defaultSeed), name: "brand", target: "wcag", locks: {} }),
    [defaultSeed],
  );
  const [state, setState] = React.useState<PaletteState>(fallback);
  const [text, setText] = React.useState(defaultSeed);
  const [nameText, setNameText] = React.useState(fallback.name);
  const hydrated = React.useRef(false);

  // The URL wins on arrival; until it has been read, nothing writes back.
  React.useEffect(() => {
    const restored = decodeState(window.location.search, fallback);
    setState(restored);
    setText(fieldText(restored.seed));
    setNameText(restored.name);
    hydrated.current = true;
  }, [fallback]);

  const query = encodeState(state);
  React.useEffect(() => {
    if (!hydrated.current) return;
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      url.search = query;
      window.history.replaceState(window.history.state, "", url);
    }, URL_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const house = React.useMemo(() => houseColors(), []);
  // The controls answer at once; the twelve ladders and everything measured
  // from them follow when the main thread is free.
  const deferred = React.useDeferredValue(state);
  const palette = React.useMemo(
    () =>
      generateSemanticPalette(deferred.seed, {
        house,
        locks: deferred.locks,
        target: deferred.target,
      }),
    [deferred.seed, deferred.locks, deferred.target, house],
  );
  const scales = React.useMemo(() => scalesOf(palette, deferred.name), [palette, deferred.name]);
  const brand = palette.roles.find((role) => role.id === "brand");

  const setSeed = (seed: Oklch) => setState((current) => ({ ...current, seed }));
  const onText = (next: string) => {
    setText(next);
    const parsed = parseColor(next);
    if (parsed) setSeed(parsed.oklch);
  };
  const onOklch = (seed: Oklch) => {
    setSeed(seed);
    setText(fieldText(seed));
  };
  const onHex = (hex: string) => {
    setSeed(hexToOklch(hex));
    setText(hex);
  };
  const onName = (next: string) => {
    setNameText(next);
    setState((current) => ({ ...current, name: nameErrorOf(next) ? "brand" : next }));
  };
  const onLock = (id: LockableRoleId, seed: Oklch | null) =>
    setState((current) => {
      const locks = { ...current.locks };
      if (seed) locks[id] = seed;
      else delete locks[id];
      return { ...current, locks };
    });

  return (
    <>
      <PaletteBar palette={palette} query={query} seed={state.seed} />

      <Section
        note={
          <p>
            Type a colour in any CSS syntax, pick one, or move the OKLCH sliders. The seed becomes
            step 9 of the brand ladder, the solid that buttons and badges wear; the other roles are
            derived from it.
          </p>
        }
        title="Seed"
      >
        <PaletteSeed
          defaultSeed={defaultSeed}
          name={nameText}
          nameError={nameErrorOf(nameText)}
          onHex={onHex}
          onName={onName}
          onOklch={onOklch}
          onRevert={() => setText(fieldText(state.seed))}
          onTarget={(target) => setState((current) => ({ ...current, target }))}
          onText={onText}
          seed={state.seed}
          target={state.target}
          text={text}
        />
      </Section>

      <Section
        note={
          <p>
            Six ladders from one seed. Neutral takes the brand hue at a trace of chroma, never more
            than 0.016. Success, warning, danger and info keep the house lightness, turn halfway
            toward the brand hue (15° at most), and lose some chroma when the brand is quieter than
            the house blue. Lock a role to stop it following.
          </p>
        }
        title="Roles"
      >
        <PaletteRoles onLock={onLock} palette={palette} />
      </Section>

      <Section
        note={
          <p>
            Steps 1–2 are backgrounds, 3–5 component states, 6–8 borders, 9–10 solids, 11–12 text,
            the same meaning as <code className="font-mono">--blue-1…12</code> in the token source.
            A step marked P3 is richer on a wide-gamut screen; its hex is the sRGB fallback. Click a
            swatch to copy it as <code className="font-mono">oklch()</code>, or arrow along the
            ladder.
          </p>
        }
        title="Light"
      >
        <ModeFrame mode="light">
          {brand ? <PaletteModePanel mode="light" steps={brand.light} /> : null}
        </ModeFrame>
      </Section>

      <Section
        note={
          <p>
            Dark is generated, not inverted. The solid stays between lightness 0.52 and 0.78, where
            it shows on a dark ground and still takes a label, and the text steps are pushed until
            they clear WCAG 2 on the subtle background
            {state.target === "apca"
              ? ", and APCA Lc 60 and 75 as well."
              : ". APCA is measured, not steered, so a Miss there is a real reading."}
          </p>
        }
        title="Dark"
      >
        <ModeFrame mode="dark">
          {brand ? <PaletteModePanel mode="dark" steps={brand.dark} /> : null}
        </ModeFrame>
      </Section>

      <Section
        note={
          <p>
            The pairings the system&apos;s components put on screen, with the palette assigned the
            way the house assigns its own: page and card from the neutral, the primary action and
            focus ring from the brand, status text from each status&apos;s step 11. WCAG 2.2 bars
            are 4.5:1 for text and 3:1 for UI; APCA bars are Lc 75 for body text, 60 for labels and
            45 for UI.
          </p>
        }
        title="Contrast"
      >
        <PaletteContrast palette={palette} />
      </Section>

      <Section
        note={
          <p>
            The system&apos;s own components, repainted by re-declaring the variables they read on
            each frame, so nothing else on the page changes. Protanopia, deuteranopia and tritanopia
            use the Machado, Oliveira and Fernandes (2009) model at full severity, the far end of
            each condition; most people with one see something milder. Achromatopsia keeps luminance
            only.
          </p>
        }
        title="Preview"
      >
        <PalettePreview palette={palette} />
      </Section>

      <Section
        note={
          <p>
            How far the generated palette sits from the design language the site is wearing. Switch
            the language in the header to compare against another. A close or different reading is
            not a fault; it says how much a team adopting this palette would move.
          </p>
        }
        title="Compare"
      >
        <PaletteCompare palette={palette} />
      </Section>

      <Section
        note={
          <p>
            All six roles, light and dark, under the token name you chose for the brand. The colour
            values are the same in every format; only the file shape changes.
          </p>
        }
        title="Export"
      >
        <PaletteExport scales={scales} />
      </Section>
    </>
  );
}
