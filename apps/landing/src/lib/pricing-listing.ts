import type { PublicOffer } from "./public-offers";

/**
 * Products whose offers exist in the catalog (and still check out) but are not
 * shown on /pricing yet.
 */
export const UNLISTED_PRICING_PRODUCTS: ReadonlySet<string> = new Set();

export function listedOffers(
  offers: readonly PublicOffer[],
  unlisted: ReadonlySet<string> = UNLISTED_PRICING_PRODUCTS,
): PublicOffer[] {
  return offers.filter((offer) => !unlisted.has(offer.product));
}
