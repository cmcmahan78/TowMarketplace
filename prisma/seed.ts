// Demo data. Run with: npm run db:seed  (safe to re-run; it wipes demo users first)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const DAY = 86_400_000;
const days = (n: number) => new Date(Date.now() + n * DAY);

async function main() {
  await db.user.deleteMany({ where: { email: { endsWith: "@demo.towtruckmarket.com" } } });
  const hash = await bcrypt.hash("demo1234", 10);
  const [joe, dealer, buyer] = await Promise.all([
    db.user.create({ data: { email: "joe@demo.towtruckmarket.com", name: "Joe Ramirez", phone: "(555) 201-3344", passwordHash: hash } }),
    db.user.create({
      data: {
        email: "dealer@demo.towtruckmarket.com", name: "Sam Ortiz", companyName: "Lone Star Tow Equipment",
        phone: "(555) 410-7788", passwordHash: hash, dealerUntil: days(25), dealerPeriodStart: days(-5), dealerListingsUsed: 3,
      },
    }),
    db.user.create({ data: { email: "buyer@demo.towtruckmarket.com", name: "Riley Chen", phone: "(555) 987-1100", passwordHash: hash } }),
  ]);
  await db.user.upsert({
    where: { email: "admin@towtruckmarket.com" }, update: {},
    create: { email: "admin@towtruckmarket.com", name: "Admin", passwordHash: hash },
  });

  type Seed = Parameters<typeof db.listing.create>[0]["data"];
  const base = (sellerId: string, extra: Partial<Seed>) => ({
    sellerId, status: "ACTIVE", publishedAt: days(-Math.floor(Math.random() * 20)), expiresAt: days(30), durationDays: 30, ...extra,
  }) as Seed;

  const listings: Seed[] = [
    base(dealer.id, { category: "rollback", title: "2021 Ford F-550 XLT w/ 21' Jerr-Dan Steel Carrier", priceCents: 89_500_00, year: 2021, make: "Ford", model: "F-550 XLT", mileage: 64_000, engine: "6.7L Power Stroke", transmission: "Automatic", drivetrain: "2WD", fuel: "Diesel", gvwr: 19_500, cdlRequired: false, bodyMake: "Jerr-Dan", bedLengthFt: 21, towCapacityLbs: 10_000, wheelLiftLbs: 3_500, city: "Houston", state: "TX", photos: '["/demo/truck1.svg","/demo/truck3.svg"]', isDealer: true, featuredUntil: days(5), description: "One-owner municipal contract truck. 21' steel bed with self-loading wheel-lift, LED light bar, toolboxes both sides, wireless remote. New tires all around. Fleet maintained, records available." }),
    base(joe.id, { category: "rollback", title: "2017 Ram 5500 Century 10 Series 20' Rollback", priceCents: 54_900_00, year: 2017, make: "Ram", model: "5500", mileage: 188_000, engine: "6.7L Cummins", transmission: "Automatic", drivetrain: "2WD", fuel: "Diesel", gvwr: 19_500, cdlRequired: false, bodyMake: "Century", bedLengthFt: 20, towCapacityLbs: 9_600, wheelLiftLbs: 3_500, city: "Atlanta", state: "GA", openToTrades: true, photos: '["/demo/truck6.svg"]', featuredUntil: days(10), description: "Solid working truck, runs every day. Bed cylinders resealed last year. Selling because I'm upgrading to a heavy. Open to trades for a light-duty wrecker." }),
    base(dealer.id, { category: "rotator", title: "2019 Peterbilt 567 w/ Century 1150 50-Ton Rotator", priceCents: 685_000_00, year: 2019, make: "Peterbilt", model: "567", mileage: 98_000, engine: "Cummins X15", transmission: "Manual", drivetrain: "8x4", fuel: "Diesel", gvwr: 66_000, cdlRequired: true, bodyMake: "Century", towCapacityLbs: 100_000, wheelLiftLbs: 40_000, city: "Dallas", state: "TX", photos: '["/demo/truck5.svg"]', isDealer: true, featuredUntil: days(8), description: "50-ton rotator, 360° continuous rotation, 2 planetary winches, full recovery package. Fully serviced and ready to work." }),
    base(joe.id, { category: "wrecker-light", title: "2015 Chevy 4500 Vulcan 812 Wrecker", priceCents: 42_000_00, year: 2015, make: "Chevrolet", model: "Silverado 4500HD", mileage: 211_000, engine: "6.6L Duramax", transmission: "Automatic", drivetrain: "2WD", fuel: "Diesel", cdlRequired: false, bodyMake: "Vulcan", towCapacityLbs: 8_000, wheelLiftLbs: 3_500, city: "Phoenix", state: "AZ", photos: '["/demo/truck2.svg"]', description: "8-ton boom, wheel-lift, dual winches. Good daily driver for light-duty calls. Some rust on body, mechanically strong." }),
    base(dealer.id, { category: "wrecker-heavy", title: "2016 Kenworth T880 w/ Vulcan V-70 Integrated", priceCents: 289_000_00, year: 2016, make: "Kenworth", model: "T880", mileage: 240_000, engine: "Paccar MX-13", transmission: "Manual", drivetrain: "6x4", fuel: "Diesel", cdlRequired: true, bodyMake: "Vulcan", towCapacityLbs: 70_000, wheelLiftLbs: 30_000, city: "Oklahoma City", state: "OK", photos: '["/demo/truck4.svg"]', isDealer: true, description: "35-ton integrated wrecker. Underlift fully serviced, new hoses. Ready for heavy recovery work." }),
    base(joe.id, { category: "repo", title: "2018 Ford F-350 Dynamic Self-Loader Repo Truck", priceCents: 47_500_00, year: 2018, make: "Ford", model: "F-350", mileage: 132_000, engine: "6.2L V8", transmission: "Automatic", drivetrain: "4WD", fuel: "Gas", cdlRequired: false, bodyMake: "Dynamic", wheelLiftLbs: 4_000, city: "Columbus", state: "OH", photos: '["/demo/truck7.svg"]', description: "Quiet, fast self-loader set up for repo work. In-cab controls, hidden light package, 4x4." }),
    base(dealer.id, { category: "carrier", title: "2020 Freightliner M2 w/ Miller 4-Car Carrier", priceCents: 129_000_00, year: 2020, make: "Freightliner", model: "M2 106", mileage: 155_000, engine: "Cummins L9", transmission: "Automatic", drivetrain: "4x2", fuel: "Diesel", cdlRequired: true, bodyMake: "Miller", city: "Nashville", state: "TN", photos: '["/demo/truck8.svg"]', isDealer: true, description: "Hydraulic multi-car carrier, great for dealer transport and auction runs." }),
    base(joe.id, { category: "equipment", title: "Set of In The Ditch Wheel Dollies (pair) + Skates", priceCents: 1_850_00, condition: "USED", city: "Denver", state: "CO", photos: '["/demo/truck3.svg"]', description: "Pair of ITD aluminum dollies plus 4 skates and storage rack. Light use." }),
    base(dealer.id, { category: "bodies", title: "NEW Jerr-Dan 22' Aluminum Carrier Bed (off-truck)", priceCents: 38_900_00, condition: "NEW", bodyMake: "Jerr-Dan", bedLengthFt: 22, towCapacityLbs: 10_000, city: "Houston", state: "TX", photos: '["/demo/truck1.svg"]', isDealer: true, description: "Brand new aluminum carrier body, ready for install on your chassis. Install available." }),
    base(joe.id, { category: "accessories", title: "Whelen Legacy 54\" LED Light Bar, Amber/White", priceCents: 950_00, condition: "USED", city: "Columbus", state: "OH", photos: '["/demo/truck7.svg"]', description: "Pulled off a 2019 rollback. All modules work, includes mounting feet and controller." }),
    base(dealer.id, { category: "parts", title: "Jerr-Dan Bed Tilt Cylinder (new, OEM)", priceCents: 1_250_00, condition: "NEW", bodyMake: "Jerr-Dan", city: "Houston", state: "TX", photos: '["/demo/truck1.svg"]', isDealer: true, description: "New OEM tilt cylinder for steel and aluminum carriers. Ships same day." }),
  ];
  for (const data of listings) await db.listing.create({ data });

  // An expired listing and a draft, so the dashboard shows every state.
  await db.listing.create({ data: base(joe.id, { category: "wrecker-medium", title: "2008 International 4300 Century 3212", priceCents: 39_000_00, year: 2008, make: "International", city: "Tulsa", state: "OK", expiresAt: days(-2), photos: '["/demo/truck2.svg"]', description: "Medium-duty wrecker, 12 ton. Expired demo listing." }) });
  await db.listing.create({ data: { sellerId: joe.id, status: "DRAFT", category: "rollback", title: "2012 Hino 258 Rollback (draft)", priceCents: 33_000_00, city: "Atlanta", state: "GA", photos: '["/demo/truck6.svg"]', description: "Draft listing waiting to be published." } });

  // Demo addresses aren't real inboxes: never email them (bounces hurt sender reputation).
  await db.user.updateMany({ where: { email: { endsWith: "@demo.towtruckmarket.com" } }, data: { emailNotifications: false } });

  console.log("Seeded. Demo logins (password demo1234): joe@, dealer@, buyer@demo.towtruckmarket.com, admin@towtruckmarket.com");
}

main().finally(() => db.$disconnect());
