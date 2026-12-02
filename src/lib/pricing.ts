// All prices live here so they can be tuned in one place.

export const LISTING_PLANS = {
  "30d": { days: 30, cents: 499, label: "30 days" },
  "45d": { days: 45, cents: 799, label: "45 days" },
  "60d": { days: 60, cents: 1299, label: "60 days" },
} as const;
export type ListingPlanKey = keyof typeof LISTING_PLANS;

export const BOOSTS = {
  FEATURED: {
    days: 7,
    cents: 500,
    label: "Hot Listing",
    blurb: "🔥 badge, pinned to the Hot Listings row on the home page, and ranked above regular listings for 7 days.",
  },
  TOP: {
    days: 7,
    cents: 999,
    label: "Top of Search",
    blurb: "Pinned above everything else in search results and its category for 7 days, plus the 🔥 badge.",
  },
} as const;
export type BoostKind = keyof typeof BOOSTS;

// What a buyer pays to unlock messaging + phone number for one listing.
export const UNLOCK_CENTS = 499;

export const DEALER_PLAN = {
  cents: 19900,
  listingsPerMonth: 20,
  listingDays: 60,
  freeBoostsPerMonth: 2,
};

export function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}
