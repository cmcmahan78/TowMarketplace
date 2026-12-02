// All prices live here so they can be tuned in one place.

export const LISTING_PLANS = {
  "30d": { days: 30, cents: 1900, label: "30 days" },
  "45d": { days: 45, cents: 2900, label: "45 days" },
  "60d": { days: 60, cents: 3900, label: "60 days" },
} as const;
export type ListingPlanKey = keyof typeof LISTING_PLANS;

export const BOOSTS = {
  FEATURED: {
    days: 14,
    cents: 1500,
    label: "Hot Listing",
    blurb: "🔥 badge, shown on the home page, and ranked above regular listings for 14 days.",
  },
  TOP: {
    days: 7,
    cents: 3500,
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
