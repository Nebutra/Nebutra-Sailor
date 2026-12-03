import { useSyncExternalStore } from "react";

export type ViteTheme = "system" | "light" | "dark";
export type ResolvedViteTheme = "light" | "dark";

const STORAGE_KEY = "theme";

type Listener = () => void;
const listeners = new Set<Listener>();
let initialized = false;

function readStoredTheme(): ViteTheme {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // storage blocked
  }
  return "system";
}

function prefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveTheme(theme: ViteTheme): ResolvedViteTheme {
  if (theme === "dark") return "dark";
  if (theme === "light") return "light";
  return prefersDark() ? "dark" : "light";
}

function applyThemeToDocument(theme: ViteTheme): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(theme);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
}

let currentTheme: ViteTheme = readStoredTheme();

function ensureSystemListener(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  if (typeof window.matchMedia === "function") {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", () => {
      if (currentTheme === "system") {
        applyThemeToDocument("system");
        for (const listener of listeners) listener();
      }
    });
  }
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    currentTheme = readStoredTheme();
    applyThemeToDocument(currentTheme);
    for (const listener of listeners) listener();
  });
}

function subscribe(listener: Listener): () => void {
  ensureSystemListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ViteTheme {
  return currentTheme;
}

function getServerSnapshot(): ViteTheme {
  return "system";
}

export function setViteTheme(next: ViteTheme): void {
  currentTheme = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked
    }
  }
  applyThemeToDocument(next);
  for (const listener of listeners) listener();
}

export function useViteTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const resolvedTheme = resolveTheme(theme);
  const toggleTheme = () => {
    setViteTheme(resolvedTheme === "dark" ? "light" : "dark");
  };
  return {
    theme,
    resolvedTheme,
    setTheme: setViteTheme,
    toggleTheme,
  };
}
