import { logger } from "@nebutra/logger";
import type { WebhookConfig, WebhookProvider, WebhookProviderType } from "./types";

// =============================================================================
// Webhook Factory — Provider-agnostic webhook creation
// =============================================================================
// The factory resolves the correct provider at runtime based on:
//   1. Explicit config passed to `createWebhooks()`
//   2. `WEBHOOK_PROVIDER` environment variable
//   3. Auto-detection based on available env vars
//
// This lets customers switch backends without changing application code.
// =============================================================================

let defaultProvider: WebhookProvider | null = null;

/**
 * Detect which provider to use based on available environment variables.
 */
function detectProvider(): WebhookProviderType {
  return "custom";
}

function shouldAllowMemoryCustomProvider(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_MEMORY_WEBHOOKS_IN_PRODUCTION === "true";
}

/**
 * Create a webhooks provider instance.
 *
 * @example
 * ```ts
 * // Auto-detect from environment
 * const webhooks = await createWebhooks();
 *
 * // Explicit Custom (self-hosted)
 * const webhooks = await createWebhooks({
 *   provider: "custom",
 *   redisUrl: "redis://localhost:6379",
 *   maxRetries: 6,
 * });
 * ```
 */
export async function createWebhooks(config?: WebhookConfig): Promise<WebhookProvider> {
  const providerType =
    config?.provider ??
    (process.env.WEBHOOK_PROVIDER as WebhookProviderType | undefined) ??
    detectProvider();

  logger.info("[webhooks] Creating provider", { provider: providerType });

  switch (providerType) {
    case "custom": {
      const { CustomProvider } = await import("./providers/custom");
      const customConfig = config?.provider === "custom" ? config : undefined;
      const hasDurableStore = Boolean(customConfig?.stateStore);
      if (!hasDurableStore && !shouldAllowMemoryCustomProvider()) {
        throw new Error(
          "Refusing to use in-memory webhook delivery in production. Provide a durable stateStore or set ALLOW_MEMORY_WEBHOOKS_IN_PRODUCTION=true for an explicit temporary override.",
        );
      }
      return new CustomProvider({
        ...(customConfig?.redisUrl !== undefined ? { redisUrl: customConfig.redisUrl } : {}),
        ...(customConfig?.queueProvider !== undefined
          ? { queueProvider: customConfig.queueProvider }
          : {}),
        ...(customConfig?.webhookBaseUrl !== undefined
          ? { webhookBaseUrl: customConfig.webhookBaseUrl }
          : {}),
        ...(customConfig?.maxRetries !== undefined ? { maxRetries: customConfig.maxRetries } : {}),
        ...(customConfig?.initialBackoffSec !== undefined
          ? { initialBackoffSec: customConfig.initialBackoffSec }
          : {}),
        ...(customConfig?.deadLetterStore !== undefined
          ? { deadLetterStore: customConfig.deadLetterStore }
          : {}),
        ...(customConfig?.stateStore !== undefined ? { stateStore: customConfig.stateStore } : {}),
      });
    }

    default:
      throw new Error(`Unknown webhook provider: ${providerType as string}`);
  }
}

/**
 * Get or create the default (singleton) webhooks provider.
 * Uses lazy initialisation so import-time side effects are avoided.
 */
export async function getWebhooks(): Promise<WebhookProvider> {
  if (!defaultProvider) {
    defaultProvider = await createWebhooks();
  }
  return defaultProvider;
}

/**
 * Replace the default webhooks provider (useful in tests).
 */
export function setWebhooks(provider: WebhookProvider): void {
  defaultProvider = provider;
}

/**
 * Gracefully shut down the default webhooks provider.
 */
export async function closeWebhooks(): Promise<void> {
  if (defaultProvider) {
    await defaultProvider.close();
    defaultProvider = null;
  }
}
