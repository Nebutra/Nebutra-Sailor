/**
 * Sub-package glyph registry — bespoke ~160px thumbnails.
 *
 * Coverage: 100% of the slugs that appear as children of any group on
 * `/[lang]/features/[group]`. Each glyph is a custom mini-visual hinting
 * at what its sub-package does, rendered as the hero band of the
 * sub-package card on the parent group's detail page.
 *
 * Lookup: `getSubpackageGlyph(slug)` → component or null.
 */

import type { PackageCatalogTranslator } from "../package-feature-data";
import { AccessGateGlyph } from "./access-gate-glyph";
import { AgentsGlyph } from "./agents-glyph";
import { AiProvidersGlyph } from "./ai-providers-glyph";
import { AlertingGlyph } from "./alerting-glyph";
import { AnalyticsGlyph } from "./analytics-glyph";
import { AuditGlyph } from "./audit-glyph";
import { AuthGlyph } from "./auth-glyph";
import { BillingGlyph } from "./billing-glyph";
import { BrandGlyph } from "./brand-glyph";
import { CacheGlyph } from "./cache-glyph";
import { CaptchaGlyph } from "./captcha-glyph";
import { ChinaComplianceGlyph } from "./china-compliance-glyph";
import { CliGlyph } from "./cli-glyph";
import { ContractsGlyph } from "./contracts-glyph";
import { CreateSailorGlyph } from "./create-sailor-glyph";
import { DbGlyph } from "./db-glyph";
import { DesignTokensGlyph } from "./design-tokens-glyph";
import { EmailGlyph } from "./email-glyph";
import { ErrorsGlyph } from "./errors-glyph";
import { EventBusGlyph } from "./event-bus-glyph";
import { FeatureFlagsGlyph } from "./feature-flags-glyph";
import { GatewayCoreGlyph } from "./gateway-core-glyph";
import { HealthGlyph } from "./health-glyph";
import { I18nGlyph } from "./i18n-glyph";
import { IconsGlyph } from "./icons-glyph";
import { LicenseGlyph } from "./license-glyph";
import { LoggerGlyph } from "./logger-glyph";
import { McpGlyph } from "./mcp-glyph";
import { MeteringGlyph } from "./metering-glyph";
import { NotificationsGlyph } from "./notifications-glyph";
import { OauthServerGlyph } from "./oauth-server-glyph";
import { OnboardingGlyph } from "./onboarding-glyph";
import { PermissionsGlyph } from "./permissions-glyph";
import { PresetGlyph } from "./preset-glyph";
import { ProviderFactoryGlyph } from "./provider-factory-glyph";
import { QueueGlyph } from "./queue-glyph";
import { RateLimitGlyph } from "./rate-limit-glyph";
import { RepositoriesGlyph } from "./repositories-glyph";
import { SanityGlyph } from "./sanity-glyph";
import { SearchGlyph } from "./search-glyph";
import { SmsGlyph } from "./sms-glyph";
import { StatusGlyph } from "./status-glyph";
import { TenantGlyph } from "./tenant-glyph";
import { ThemeGlyph } from "./theme-glyph";
import { TokensGlyph } from "./tokens-glyph";
import type { SubpackageGlyph } from "./types";
import { UiGlyph } from "./ui-glyph";
import { UploadsGlyph } from "./uploads-glyph";
import { VaultGlyph } from "./vault-glyph";
import { WaitlistGlyph } from "./waitlist-glyph";
import { WebhooksGlyph } from "./webhooks-glyph";

export type { SubpackageGlyph, SubpackageGlyphProps } from "./types";

export const SUBPACKAGE_GLYPHS: Record<string, SubpackageGlyph> = {
  "access-gate": AccessGateGlyph,
  agents: AgentsGlyph,
  "ai-providers": AiProvidersGlyph,
  alerting: AlertingGlyph,
  analytics: AnalyticsGlyph,
  audit: AuditGlyph,
  auth: AuthGlyph,
  billing: BillingGlyph,
  brand: BrandGlyph,
  cache: CacheGlyph,
  captcha: CaptchaGlyph,
  "china-compliance": ChinaComplianceGlyph,
  cli: CliGlyph,
  contracts: ContractsGlyph,
  "create-sailor": CreateSailorGlyph,
  db: DbGlyph,
  "design-tokens": DesignTokensGlyph,
  email: EmailGlyph,
  errors: ErrorsGlyph,
  "event-bus": EventBusGlyph,
  "feature-flags": FeatureFlagsGlyph,
  "gateway-core": GatewayCoreGlyph,
  health: HealthGlyph,
  i18n: I18nGlyph,
  icons: IconsGlyph,
  license: LicenseGlyph,
  logger: LoggerGlyph,
  mcp: McpGlyph,
  metering: MeteringGlyph,
  notifications: NotificationsGlyph,
  oauth: OauthServerGlyph,
  onboarding: OnboardingGlyph,
  permissions: PermissionsGlyph,
  preset: PresetGlyph,
  "provider-factory": ProviderFactoryGlyph,
  queue: QueueGlyph,
  "rate-limit": RateLimitGlyph,
  repositories: RepositoriesGlyph,
  sanity: SanityGlyph,
  search: SearchGlyph,
  sms: SmsGlyph,
  status: StatusGlyph,
  tenant: TenantGlyph,
  theme: ThemeGlyph,
  tokens: TokensGlyph,
  ui: UiGlyph,
  uploads: UploadsGlyph,
  vault: VaultGlyph,
  waitlist: WaitlistGlyph,
  webhooks: WebhooksGlyph,
};

export function getSubpackageGlyph(slug: string): SubpackageGlyph | null {
  return SUBPACKAGE_GLYPHS[slug] ?? null;
}

/**
 * Pre-resolved copy for the glyphs that render text beyond the shared entry
 * summary — `packageCatalog.glyphs.<slug>.*` in apps/landing/messages/*.json.
 * Glyphs are Client Components, so the page builds this plain object
 * server-side (via `t.raw()` for the nested shapes) and passes it down as a
 * prop instead of putting the whole `packageCatalog` namespace on the client.
 */
/** Glyphs whose own text lives under `packageCatalog.glyphs.<slug>`. */
const GLYPH_SLUGS_WITH_COPY = new Set([
  "access-gate",
  "analytics",
  "auth",
  "billing",
  "cache",
  "china-compliance",
  "db",
  "email",
  "feature-flags",
  "license",
  "metering",
  "notifications",
  "oauth",
  "onboarding",
  "preset",
  "rate-limit",
  "repositories",
  "sms",
  "theme",
  "vault",
  "waitlist",
]);

export function getGlyphCopy(
  slug: string,
  t: PackageCatalogTranslator,
): Record<string, unknown> | undefined {
  if (!GLYPH_SLUGS_WITH_COPY.has(slug)) return undefined;
  return t.raw(`glyphs.${slug}`) as Record<string, unknown>;
}
