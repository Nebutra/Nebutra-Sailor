/**
 * The browser half of exporting: colours as the page computes them, files
 * handed to the download manager, and SVG rasterised to PNG on a canvas.
 *
 * A downloaded file is opened with no page around it, so `currentColor` and
 * `var(--ds-…)` have nothing to resolve against. Both are baked in here, read
 * from the live page so the file matches the preview in the current theme and
 * design language. Tokens are written in oklch; design tools do not all read
 * that, so every colour goes through a 1px canvas and comes out as sRGB hex.
 */

let probe: CanvasRenderingContext2D | null = null;

/** Any CSS colour as `#rrggbb`, or `#rrggbbaa` when it is translucent. */
export function toHex(color: string): string | null {
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe || !color) return null;
  probe.clearRect(0, 0, 1, 1);
  // An invalid colour leaves fillStyle unchanged; reset first so it cannot leak through.
  probe.fillStyle = "transparent";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
  const hex = (value: number) => value.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}${a < 255 ? hex(a) : ""}`;
}

/** The colour `currentColor` means on an element right now. */
export function currentColorOf(element: Element | null): string | null {
  if (!element) return null;
  return toHex(getComputedStyle(element).color);
}

/** Resolves custom properties against the root, as hex. */
export function rootVarResolver(): (name: string) => string | undefined {
  const style = getComputedStyle(document.documentElement);
  return (name) => {
    const value = style.getPropertyValue(name).trim();
    return value ? (toHex(value) ?? undefined) : undefined;
  };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  // The click has started the download; give it a moment before the URL is released.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, type = "image/svg+xml") {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);
}

/**
 * Draws an SVG document onto a canvas of the given pixel size. The SVG should
 * already be serialised at that size, so the vector is rasterised once at full
 * resolution rather than drawn small and scaled.
 */
export async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const image = new Image();
  image.decoding = "async";
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  context.drawImage(image, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas produced no PNG"))),
      "image/png",
    );
  });
}
