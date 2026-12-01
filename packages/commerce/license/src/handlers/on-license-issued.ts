import { sendLicenseCreatedEmail } from "@nebutra/email";
import { logger } from "@nebutra/logger";
import type { LicenseIssuedEvent } from "../types";

const log = logger.child({ service: "license:on-issued" });

/**
 * Queue handler for `license.issued` events.
 *
 * Downstream effects of license creation:
 * - Send a welcome email with the license key
 *
 * Designed to be registered with `@nebutra/queue`:
 *   queue.registerHandler("license", "issued", onLicenseIssued)
 */
export async function onLicenseIssued(job: { data: LicenseIssuedEvent }): Promise<void> {
  const { licenseKey, userId, tier, displayName, email } = job.data;

  if (email) {
    await sendLicenseCreatedEmail({
      to: email,
      firstName: displayName,
      licenseKey,
      tier,
    }).catch((err: unknown) => log.error("Failed to send license email", { err, userId }));
  }
}
