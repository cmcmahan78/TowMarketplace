# TowTruckMarket

A paid-classifieds marketplace for tow trucks and towing equipment. Sellers pay a small fee to list. They can pay more to rank higher in search. Dealers pay monthly. Buyers pay a small fee to contact a seller.

Domain: **towtruckmarket.com**

## How the money works

All prices are in `src/lib/pricing.ts`. Change them there.

| What | Who pays | Price | What it does |
|---|---|---|---|
| Listing, 30 / 45 / 60 days | Seller | $4.99 / $7.99 / $12.99 | Publishes the listing for that long |
| 🔥 Feature in Hot Listings | Seller | +$5.00 for 7 days | Hot Listings row on the home page, first page of search, 🔥 badge |
| Dealer plan | Dealer | $199/month | 20 listings a month, 60-day runs, Dealer badge, 2 free Hot boosts a month |
| Contact unlock | Buyer | $1 per listing | Unlocks messaging and the seller's phone number |

**Search order:** page 1 of every search mixes featured (Hot Listing) listings in with regular ones, alternating, up to half the page. If more featured listings match than there are spots, they take turns hourly. After page 1, everything follows the buyer's chosen sort. When a boost runs out, the listing drops back on its own.

## Features

- Categories: rollbacks/flatbeds, light/medium/heavy wreckers, rotators, repo trucks, multi-car carriers, bodies & beds, equipment, towing businesses
- Tow-specific spec sheet: body/bed make (Jerr-Dan, Century, Vulcan, Miller…), bed length, bed/boom capacity, wheel-lift rating, GVWR, CDL required
- Search with filters: keywords, category, price, year, miles, chassis make, body make, state, CDL/non-CDL, condition, open to trades
- Seller dashboard: drafts, publish, extend or relist, boost, mark sold, payment history
- Buyer-to-seller messaging after unlock
- Dealer subscription with monthly allowance, Stripe billing portal, and promo codes for founding dealers
- Admin page (`/admin`): users, live listings, 30-day revenue by product, remove/restore listings
- Installs on phones as an app (PWA): manifest and icons included
- SEO: sitemap.xml, robots.txt, per-listing titles and share images
- Draft Terms, Privacy and Refund pages (**have a lawyer review these before launch**)

## Run it locally

```bash
npm install
cp .env.example .env   # then set DATABASE_URL and DIRECT_URL to a Postgres database (a Supabase dev project works)
npm run setup      # creates the tables in your Postgres database and loads demo listings
npm run dev        # http://localhost:3000
```

Demo logins (password `demo1234`): `joe@demo.towtruckmarket.com` (seller), `dealer@demo.towtruckmarket.com` (dealer), `buyer@demo.towtruckmarket.com` (buyer), `admin@towtruckmarket.com` (admin).

With no Stripe key set, the site runs in **demo payment mode**: a "Simulate successful payment" button replaces the real checkout.

## Going live: checklist

The full launch plan is in [LAUNCH.md](LAUNCH.md).

1. **Buy the domain** towtruckmarket.com (Cloudflare, Porkbun or Namecheap).
2. **Database:** create a Supabase project. Set `DATABASE_URL` (transaction pooler, port 6543) and `DIRECT_URL` (port 5432), then run `npm run db:migrate`.
3. **Photo storage:** set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then run `npm run supabase:setup` once to create the public `listing-photos` bucket. Without them, photos are saved to the local `uploads/` folder (fine for development).
4. **Stripe:** create an account. Set `STRIPE_SECRET_KEY`. Add a webhook pointing at `https://towtruckmarket.com/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid` and `customer.subscription.deleted`, then set `STRIPE_WEBHOOK_SECRET`. Turn on the Customer Portal in Stripe settings. Create promo codes such as `FOUNDINGDEALER` (100% off, first month) for dealer launch offers.
5. **Google sign-in:** in Google Cloud create an OAuth client (Web application) with redirect URI `https://towtruckmarket.com/api/auth/google/callback`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Without them the Google button shows a "not set up yet" message.
6. Set `AUTH_SECRET` (generate it with `openssl rand -hex 32`), `APP_URL=https://towtruckmarket.com`, and `ADMIN_EMAILS`.
7. Deploy with `npm run build` and `npm start`.

## Tech

Next.js 15 (App Router, server actions), React 19, Tailwind CSS 4, Prisma with Postgres (Supabase in production), Supabase Storage for photos, Stripe Checkout and Billing, email/password auth with signed httpOnly cookies.

## Next steps

- Native iOS/Android apps (Expo/React Native) on top of the same backend, or wrap the PWA with Capacitor for the app stores
- Email notifications (new message, listing about to expire) via Resend or Postmark
- Saved searches with alerts
- Search by distance from a ZIP code
- Photo resizing and compression
