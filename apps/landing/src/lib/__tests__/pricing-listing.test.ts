import { describe, expect, it } from "vitest";
import { listedOffers } from "../pricing-listing";
import type { PublicOffer } from "../public-offers";

const base = { account: "personal", kind: "credits", grants: { credits: 1 }, name: "x" } as const;

describe("pricing listing", () => {
  it("leaves unlisted products off the public price page", () => {
    const offers: PublicOffer[] = [
      { ...base, id: "b", product: "unlisted", prices: { USD: 1 } },
      { ...base, id: "c", product: "kcq", prices: { USD: 1 } },
      { ...base, id: "d", product: "router", prices: { USD: 1 } },
    ];
    expect(listedOffers(offers, new Set(["unlisted"])).map((o) => o.id)).toEqual(["c", "d"]);
    expect(listedOffers(offers.slice(1)).map((o) => o.id)).toEqual(["c", "d"]);
  });
});
