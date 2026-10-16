"use client";

/**
 * Headless share actions for result cards. Returns what happened so the caller
 * decides the feedback (toast, haptic, copy) — no UI coupling here.
 */
import { domToPng } from "modern-screenshot";
import type { RefObject } from "react";

export type ShareOutcome = "shared" | "copied" | "dismissed";

export async function saveNodeAsPng(node: HTMLElement, fileName: string, background = "#ffffff"): Promise<void> {
  const url = await domToPng(node, { scale: 3, backgroundColor: background });
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName}.png`;
  a.click();
}

export async function shareLink({ title, text, path }: { title: string; text: string; path: string }): Promise<ShareOutcome> {
  const url = new URL(path, window.location.origin).toString();
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch {
      // dismissed or unsupported payload — fall back to copying
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "dismissed";
  }
}

export function useShareCard(ref: RefObject<HTMLElement | null>, background?: string) {
  return {
    save: (fileName: string) => (ref.current ? saveNodeAsPng(ref.current, fileName, background) : Promise.resolve()),
    share: shareLink,
  };
}
