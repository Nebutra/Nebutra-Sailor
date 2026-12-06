import { listOffers } from "@nebutra/billing";

export interface PublicBillingPlan {
  slug: string;
  name: string;
  priceMonthly: number | null;
}

/**
 * Derive the public plan catalog from the live `@nebutra/billing` offer catalog
 * (configured via `BILLING_OFFERS_JSON` or `configureOffers()`).
 *
 * Includes the baseline `FREE` tier ($0), every active monthly membership tier
 * in the `"app"` product catalog, and the custom `ENTERPRISE` contact tier.
 */
export function getPublicBillingPlans(): PublicBillingPlan[] {
  const plans: PublicBillingPlan[] = [{ slug: "FREE", name: "Free", priceMonthly: 0 }];
  const seenSlugs = new Set<string>(["FREE"]);

  for (const offer of listOffers("app")) {
    if (offer.fulfillment.type !== "membership") continue;
    const rawTier = offer.fulfillment.params.tier;
    const rawDays = offer.fulfillment.params.days;
    if (typeof rawTier !== "string" || !rawTier.trim()) continue;
    // Prefer monthly billing intervals (<= 31 days) for monthly plan listing.
    if (typeof rawDays === "number" && rawDays > 31) continue;

    const slug = rawTier.trim().toUpperCase();
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    plans.push({
      slug,
      name: offer.name,
      priceMonthly: offer.prices?.USD ?? null,
    });
  }

  if (!seenSlugs.has("ENTERPRISE")) {
    plans.push({ slug: "ENTERPRISE", name: "Enterprise", priceMonthly: null });
  }

  return plans;
}
