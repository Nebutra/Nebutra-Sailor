"use client";

// @brand-exempt: a verbatim recording of a real create-sailor run; its output names the upstream repository.

import { AnimatedSpan, CopyButton, Terminal, TypingAnimation } from "@nebutra/ui/primitives";

/**
 * A real run of the published CLI (`create-sailor@2.1.0`), replayed — not a mock.
 * Re-record when the CLI's output changes (`packages/ops/create-sailor/src/ui/done.ts`).
 */
const ACME_SITE = "https://acme.nebutra.com";
const LOCAL_URL = "http://localhost:3001/welcome";
const COMMAND = "npx create-sailor@latest acme";

const OUTPUT: { text: string; tone?: "muted" | "strong" }[] = [
  { text: "Sailor v2.1.0", tone: "strong" },
  { text: "Skip to production. · nebutra.com", tone: "muted" },
  { text: "  Resolving Nebutra/Sailor-Template@main…", tone: "muted" },
  { text: "  Downloading template  19.7 MB", tone: "muted" },
  { text: "  Extracting template…", tone: "muted" },
  { text: "  Writing project files…", tone: "muted" },
  { text: "  ✓ Template ready (from Nebutra/Sailor-Template@main)", tone: "strong" },
  {
    text: "  License: Apache-2.0 — commercial use, closed source, no fee.",
    tone: "muted",
  },
  { text: "   - Done in 17s · ./acme/", tone: "strong" },
  { text: "   Next:", tone: "muted" },
  { text: "     -> cd ./acme", tone: "muted" },
  { text: "     -> pnpm install", tone: "muted" },
  { text: "     -> pnpm dev            → http://localhost:3001/welcome", tone: "muted" },
  { text: "     -> pnpm nebutra status → what is live, what needs a key", tone: "muted" },
];

export interface SailorCliCopy {
  copyTooltip: string;
  copiedMessage: string;
  openSampleAria: string;
  captionBefore: string;
  captionAfter: string;
}

const DEFAULT_COPY: SailorCliCopy = {
  copyTooltip: "Copy command",
  copiedMessage: "Command copied",
  openSampleAria: "Open acme.nebutra.com — the deployed Sailor starter template",
  captionBefore:
    "A real run of create-sailor v2.1.0 — zero keys, local PGlite database, no Docker required. The localhost link opens",
  captionAfter: ", this exact template deployed.",
};

export function SailorCli({ copy = DEFAULT_COPY }: { copy?: SailorCliCopy }) {
  return (
    <figure>
      {/* The wrapper carries the terminal's width so the button anchors to the
          terminal's title bar, not to the full-width figure. */}
      <div className="relative w-full max-w-4xl">
        {/* The one thing a visitor would take from the recording. The check that
            replaces the icon for two seconds is the confirmation. */}
        <CopyButton
          value={COMMAND}
          showToast={false}
          tooltipText={copy.copyTooltip}
          successMessage={copy.copiedMessage}
          className="absolute top-1 right-2 z-10"
        />
        <Terminal className="w-full max-w-none max-h-none">
          <TypingAnimation>{COMMAND}</TypingAnimation>
          {OUTPUT.map((l) => (
            <AnimatedSpan
              key={l.text}
              className={l.tone === "strong" ? "text-foreground" : "text-muted-foreground"}
            >
              {l.text.endsWith(LOCAL_URL) ? (
                <span className="whitespace-pre">
                  {l.text.slice(0, -LOCAL_URL.length)}
                  <a
                    href={ACME_SITE}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={copy.openSampleAria}
                    // The CLI's verbatim output, shown — the link itself goes to ACME_SITE.
                    data-localhost-sample=""
                    className="text-foreground underline decoration-dotted underline-offset-4 hover:decoration-solid"
                  >
                    {LOCAL_URL}
                  </a>
                </span>
              ) : (
                l.text
              )}
            </AnimatedSpan>
          ))}
        </Terminal>
      </div>
      <figcaption className="mt-4 text-sm text-muted-foreground">
        {copy.captionBefore}{" "}
        <a
          href={ACME_SITE}
          target="_blank"
          rel="noreferrer"
          className="text-foreground underline-offset-4 hover:underline"
        >
          acme.nebutra.com
        </a>
        {copy.captionAfter}
      </figcaption>
    </figure>
  );
}
