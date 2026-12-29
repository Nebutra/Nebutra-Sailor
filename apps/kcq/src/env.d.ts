/** Vite handles CSS imports as assets rather than TypeScript modules. */
declare module "*.css";
declare module "*.ts?raw" {
  const source: string;
  export default source;
}

/** Public-page build inputs from the pinned chart source (scripts/landing-plugin.mjs). */
declare module "virtual:kcq-tokens.css";
declare module "virtual:kcq-presets" {
  interface PreviewPalette {
    accent: string;
    background: string;
    surface: string;
    grid: string;
    axis: string;
    text: string;
    muted: string;
    border: string;
    up: string;
    down: string;
  }
  const presets: Record<
    "pro" | "exchange" | "terminal" | "zen" | "quant",
    Record<"light" | "dark", PreviewPalette>
  >;
  export default presets;
}
declare module "virtual:kcq-facts" {
  interface Fact {
    href: string;
  }
  const facts: {
    commit: string;
    repository: string;
    upstream: string;
    version: string;
    license: string;
    license_href: string;
    workbench: Fact & { name: string; license: string; vue: string; node: string };
    tools: Fact & {
      count: number;
      names: string[];
      safety: Record<string, "read-only" | "destructive">;
    };
    backends: Fact & { names: string[] };
    drawingKinds: Fact & { count: number };
    bindings: Fact & { names: string[] };
    presets: Fact & { count: number };
  };
  export default facts;
}
declare module "virtual:kcq-provider-icons" {
  const icons: Readonly<Record<"tradingview" | "binance", string>>;
  export default icons;
}
declare module "virtual:kcq-code" {
  /** Build-time Shiki output per developer snippet: the lines inside `<code>`. */
  const code: {
    id: string;
    file: string;
    docs: string;
    code: string;
    icon: string;
    html: string;
  }[];
  export default code;
}
declare module "*.webp" {
  const url: string;
  export default url;
}
declare module "*.svg" {
  const url: string;
  export default url;
}
/** A file URL even under the inline limit (a lazy image stays out of the HTML). */
declare module "*.webp?no-inline" {
  const url: string;
  export default url;
}
/** A data URI in the HTML (the hero poster is the LCP image: no extra request). */
declare module "*.webp?inline" {
  const uri: string;
  export default uri;
}
declare module "*.woff2?url" {
  const url: string;
  export default url;
}
declare const __KCQ_CHART_REVISION__: string;
interface ImportMetaEnv {
  readonly VITE_PUBLIC_POSTHOG_KEY?: string;
  readonly VITE_PUBLIC_POSTHOG_HOST?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "*?sharedworker&url" {
  const url: string;
  export default url;
}
