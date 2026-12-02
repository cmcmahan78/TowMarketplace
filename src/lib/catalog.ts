// icon + color are used by the category cards (src/components/CategoryCard.tsx).
export const CATEGORIES = [
  { slug: "rollback", name: "Rollbacks & Flatbeds", hint: "Car carriers · Tilt beds · LCG", icon: "rollback", color: "blue" },
  { slug: "wrecker-light", name: "Light-Duty Wreckers", hint: "Wheel-lift · Boom · Self-loaders", icon: "wreckerLight", color: "sky" },
  { slug: "wrecker-medium", name: "Medium-Duty Wreckers", hint: "16–25 ton · Integrated · Underlift", icon: "wreckerMedium", color: "indigo" },
  { slug: "wrecker-heavy", name: "Heavy-Duty Wreckers", hint: "Integrated · 35–75 ton · Tandem", icon: "wreckerHeavy", color: "violet" },
  { slug: "rotator", name: "Rotators", hint: "Heavy recovery · 50–75 ton · 360°", icon: "rotator", color: "red" },
  { slug: "repo", name: "Repo Trucks", hint: "Self-loaders · Hidden lifts · Quick pick", icon: "repo", color: "slate" },
  { slug: "carrier", name: "Multi-Car Carriers", hint: "Wedge · Stingers · Hydraulic decks", icon: "carrier", color: "teal" },
  { slug: "bodies", name: "Bodies & Beds", hint: "Off-truck beds · Wrecker units · Wheel-lifts", icon: "bodies", color: "cyan" },
  { slug: "equipment", name: "Recovery Gear", hint: "Dollies · Skates · Chains · Snatch blocks", icon: "gear", color: "amber" },
  { slug: "accessories", name: "Lights & Accessories", hint: "Light bars · Toolboxes · Winches · Cameras", icon: "lights", color: "orange" },
  { slug: "parts", name: "Parts & Hydraulics", hint: "Cylinders · PTOs · Controls · Cables", icon: "parts", color: "emerald" },
  { slug: "business", name: "Towing Businesses", hint: "Routes · Contracts · Yards · Fleets", icon: "business", color: "rose" },
] as const;

export function categoryName(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

export const BODY_MAKES = [
  "Jerr-Dan", "Century", "Vulcan", "Chevron", "Miller", "Dynamic", "NRC", "Zacklift",
  "Champion", "Holmes", "Danco", "Other",
];

export const TRUCK_MAKES = [
  "Ford", "Chevrolet", "GMC", "Ram", "International", "Freightliner", "Peterbilt",
  "Kenworth", "Western Star", "Mack", "Isuzu", "Hino", "Volvo", "Other",
];

export const US_STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
