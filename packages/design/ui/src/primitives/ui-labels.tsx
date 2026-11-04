/**
 * The labels contract's data and types, at the path it has always had.
 *
 * The strings live in `src/config/labels.ts` and the hooks and providers in
 * `@nebutra/ui/config` (ConfigProvider, UiLabelsProvider, useUiLabels,
 * UiLabelText), which `@nebutra/ui/primitives` re-exports. This file stays
 * free of React so the architecture tests can import DEFAULT_UI_LABELS without
 * a build; import the hooks from `@nebutra/ui/config`, never from here, or a
 * bundle gets its own copy of the context.
 */
export * from "../config/labels";
