export const CATEGORIES = [
  { slug: "rollback", name: "Rollbacks & Flatbeds", hint: "Car carriers · Tilt beds · LCG" },
  { slug: "wrecker-light", name: "Light-Duty Wreckers", hint: "Wheel-lift · Boom · Self-loaders" },
  { slug: "wrecker-medium", name: "Medium-Duty Wreckers", hint: "16–25 ton · Integrated" },
  { slug: "wrecker-heavy", name: "Heavy-Duty Wreckers", hint: "Integrated · 35+ ton" },
  { slug: "rotator", name: "Rotators", hint: "Heavy recovery · 50–75 ton" },
  { slug: "repo", name: "Repo Trucks", hint: "Self-loaders · Hidden lifts" },
  { slug: "carrier", name: "Multi-Car Carriers", hint: "Hydraulic · Wedge · Stingers" },
  { slug: "bodies", name: "Bodies & Beds", hint: "Off-truck units · Wheel lifts" },
  { slug: "equipment", name: "Equipment & Gear", hint: "Dollies · Skates · Lights · Winches" },
  { slug: "business", name: "Towing Businesses", hint: "Routes · Contracts · Yards" },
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
