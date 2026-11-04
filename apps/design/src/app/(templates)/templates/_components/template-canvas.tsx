"use client";

import { Toaster } from "@nebutra/ui/primitives";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { previewRouteFor } from "@/lib/templates";
import { useMounted } from "@/lib/use-mounted";

/**
 * The chrome-less stage a template preview renders on.
 *
 * The root layout draws no docs shell on a preview route (`DocsChrome`), so the
 * template is the page: its own `<main>`, the document's scroll, and no docs
 * shortcuts (⌘K, L) listening. It renders once mounted, as it always has: the
 * templates have only ever been rendered and checked in the browser, and
 * prerendering them is a change of its own.
 *
 * In a same-origin frame (the gallery and the device viewer) it follows the
 * parent's language, mode and direction live, so the frame never disagrees
 * with the page around it. It also turns clicks on app routes into the
 * preview that draws them, so the kit can be walked through like the app it
 * stands for.
 */
export function TemplateCanvas({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const router = useRouter();

  useEffect(() => mirrorParentTheme(), []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      // Any anchor: menus and dialogs portal outside the canvas, and there is
      // no docs shell on this route, so every live link belongs to the template.
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("#")) return;
      if (href.startsWith("/templates/")) return;
      event.preventDefault();
      const preview = previewRouteFor(href);
      if (!preview) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey)
        window.open(preview, "_blank", "noopener");
      else router.push(preview);
    };
    // Capture, so a router link inside a template sees the event as handled.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  if (!mounted) return null;
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}

const MIRRORED = ["data-brand", "dir", "lang"] as const;

/** Copies the parent document's language, mode and direction onto this one while framed. */
function mirrorParentTheme(): (() => void) | undefined {
  if (window.parent === window) return undefined;
  let parent: HTMLElement;
  try {
    parent = window.parent.document.documentElement;
  } catch {
    // A cross-origin parent: keep the stored preferences the boot script applied.
    return undefined;
  }
  const root = document.documentElement;
  const sync = () => {
    for (const name of MIRRORED) {
      const value = parent.getAttribute(name);
      if (value === null) root.removeAttribute(name);
      else root.setAttribute(name, value);
    }
    root.classList.toggle("dark", parent.classList.contains("dark"));
    root.style.colorScheme = parent.style.colorScheme;
    // Palette edits arrive as custom properties on the parent's <html>.
    for (const name of [...root.style]) if (name.startsWith("--")) root.style.removeProperty(name);
    for (const name of [...parent.style]) {
      if (name.startsWith("--")) root.style.setProperty(name, parent.style.getPropertyValue(name));
    }
  };
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(parent, { attributes: true, attributeFilter: ["class", "style", ...MIRRORED] });
  return () => observer.disconnect();
}
