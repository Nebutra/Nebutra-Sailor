import type { PublicOffer } from "./public-offers";

/**
 * Products whose offers exist in the catalog (and still check out) but are not
 * shown on /pricing yet. Para is not launching yet: its offers stay in
 * ops/nebutra/offers.json, untouched; only the public price page leaves it out.
 * Remove the id here to list it again.
 */
export const UNLISTED_PRICING_PRODUCTS: ReadonlySet<string> = new Set(["para"]);

export function listedOffers(offers: readonly PublicOffer[]): PublicOffer[] {
  return offers.filter((offer) => !UNLISTED_PRICING_PRODUCTS.has(offer.product));
}
