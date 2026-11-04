/**
 * @nebutra/ui/config — locale, labels and reading direction for every component.
 *
 * Its own entry point: the other entries import it as `@nebutra/ui/config`, never by relative
 * path, so the context is one instance however many bundles an app loads.
 */
export {
  ConfigProvider,
  type ConfigProviderProps,
  type ConfigValue,
  UiLabelsProvider,
  type UiLabelsProviderProps,
  UiLabelText,
  useConfig,
  useLocale,
  useProvidedLocale,
  useUiLabels,
} from "./config-provider";
export * from "./labels";
export { enUS, type Locale, zhCN } from "./locales";
