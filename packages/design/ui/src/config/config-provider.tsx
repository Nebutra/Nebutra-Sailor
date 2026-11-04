"use client";

import { DirectionProvider, useDirection } from "@base-ui/react/direction-provider";
import * as React from "react";
import { DEFAULT_UI_LABELS, type UiLabelMessages, type UiLabels } from "./labels";
import { enUS, type Locale } from "./locales";

/**
 * What the nearest providers set. `locale` stays undefined until a provider passes one, so a
 * component can tell "English because nobody asked" from "English because the app said so" and
 * keep its old formatting (often the browser's locale) in the first case.
 */
interface ConfigScope {
  locale: Locale | undefined;
  /** Catalog strings over the locale's labels, merged across providers since the last `locale`. */
  labels: UiLabelMessages | undefined;
}

// Lives in its own entry (@nebutra/ui/config) so every other entry reaches the same instance.
const ConfigContext = React.createContext<ConfigScope>({ locale: undefined, labels: undefined });

/** The entries of `value` that are set, so an `undefined` override never blanks a label. */
function defined<T extends object>(value: object | null | undefined): Partial<T> {
  if (!value) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined && v !== null),
  ) as Partial<T>;
}

function mergeCatalogs(
  outer: UiLabelMessages | undefined,
  inner: UiLabelMessages | null | undefined,
): UiLabelMessages | undefined {
  if (!inner) return outer;
  if (!outer) return inner;
  const merged: Record<string, object> = { ...outer };
  for (const [section, strings] of Object.entries(inner)) {
    merged[section] = { ...merged[section], ...defined(strings) };
  }
  return merged as UiLabelMessages;
}

export interface ConfigProviderProps {
  /**
   * A whole language: labels, the BCP-47 code for number and date formatting, and the calendar's
   * locale. Inherited when omitted. Setting it drops any `labels` catalog from outer providers,
   * since that was written for the outer language.
   */
  locale?: Locale;
  /**
   * Any subset of the labels, over the locale's: an app's message catalog (`loadUiLabels`) or a
   * few one-off changes. Merged key by key with the catalogs of outer providers.
   */
  labels?: UiLabelMessages | null;
  /**
   * Reading direction for keyboard navigation and slider maths, through Base UI's
   * `DirectionProvider`. Inherited when omitted. It does not set the `dir` attribute: put that on
   * `<html>` (or the subtree) as well, since layout follows the DOM. Where the two disagree, a
   * primitive that measures its surroundings follows the nearest `dir` attribute.
   */
  direction?: "ltr" | "rtl";
  children: React.ReactNode;
}

/**
 * App-wide defaults for @nebutra/ui: the language of the strings the components render on their
 * own, the locale they format with, and the reading direction. Renders no DOM. Nest it to change
 * part of the tree; an inner provider overrides only what it sets.
 */
export function ConfigProvider({ locale, labels, direction, children }: ConfigProviderProps) {
  const parent = React.use(ConfigContext);
  const inheritedDirection = useDirection();
  const scope = React.useMemo<ConfigScope>(
    () =>
      locale
        ? { locale, labels: labels ?? undefined }
        : { locale: parent.locale, labels: mergeCatalogs(parent.labels, labels) },
    [parent, locale, labels],
  );
  // Always rendered, so switching `direction` on and off never remounts the subtree.
  return (
    <DirectionProvider direction={direction ?? inheritedDirection}>
      <ConfigContext value={scope}>{children}</ConfigContext>
    </DirectionProvider>
  );
}

export interface UiLabelsProviderProps {
  /** The app's translations for this request's locale — any subset. */
  labels: UiLabelMessages | null | undefined;
  children: React.ReactNode;
}

/**
 * A `ConfigProvider` that only sets `labels`. Mount once near the root, fed from
 * `loadUiLabels(locale)`.
 */
export function UiLabelsProvider({ labels, children }: UiLabelsProviderProps) {
  return <ConfigProvider labels={labels ?? null}>{children}</ConfigProvider>;
}

/** One component's labels: English ← locale ← catalogs ← the component's own prop. */
export function useUiLabels<K extends keyof UiLabels>(
  section: K,
  overrides?: Partial<UiLabels[K]>,
): UiLabels[K] {
  const { locale, labels } = React.use(ConfigContext);
  return React.useMemo(
    () => ({
      ...(DEFAULT_UI_LABELS[section] as UiLabels[K]),
      ...defined<UiLabels[K]>(locale?.labels[section]),
      ...defined<UiLabels[K]>(labels?.[section]),
      ...defined<UiLabels[K]>(overrides),
    }),
    [locale, labels, section, overrides],
  );
}

/** The language in effect, with every catalog string merged in. English when no provider set one. */
export function useLocale(): Locale {
  const { locale, labels } = React.use(ConfigContext);
  return React.useMemo(() => {
    const base = locale ?? enUS;
    if (!labels) return base;
    const merged = Object.fromEntries(
      Object.entries(base.labels).map(([section, strings]) => [
        section,
        { ...strings, ...defined(labels[section as keyof UiLabels]) },
      ]),
    );
    return { ...base, labels: merged as unknown as UiLabels };
  }, [locale, labels]);
}

/**
 * The pack a provider set, or undefined. For formatting: a component given no locale keeps its
 * previous default (the browser's, or English), so an app without a provider sees no change.
 */
export function useProvidedLocale(): Locale | undefined {
  return React.use(ConfigContext).locale;
}

export interface ConfigValue {
  locale: Locale;
  direction: "ltr" | "rtl";
}

/** The resolved locale and reading direction around the caller. */
export function useConfig(): ConfigValue {
  const locale = useLocale();
  const direction = useDirection();
  return React.useMemo(() => ({ locale, direction }), [locale, direction]);
}

/** A label as a node, for components whose body is a single expression. */
export function UiLabelText<K extends keyof UiLabels>({
  section,
  name,
}: {
  section: K;
  name: keyof UiLabels[K] & string;
}) {
  const label = useUiLabels(section)[name];
  return <>{typeof label === "string" ? label : String(name)}</>;
}
