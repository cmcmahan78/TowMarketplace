# TowTruckMarket launch checklist

What's left to take the site from "working on a test server" to "live at towtruckmarket.com".
**You** = needs the owner (accounts, money, legal). **Code** = development work.

## 1. Accounts to open (you)

- [ ] **Domain**: buy towtruckmarket.com (Cloudflare, Porkbun or Namecheap, about $10–15/yr).
- [ ] **Business basics**: an LLC (or other entity) and a business bank account, because Stripe pays out to it.
- [ ] **Stripe**: create an account, finish identity and bank verification, and turn on the Customer Portal (for dealer billing).
- [ ] **Google Cloud**: create a project, set up the OAuth consent screen (app name, logo, support email, privacy and terms links), then create an OAuth client ID of type "Web application" with redirect URI `https://towtruckmarket.com/api/auth/google/callback`.
- [x] **Database and photo storage**: Supabase project **TowMarketplace** (US East). Tables created, every table locked against Supabase's public data API (tested), and the public `listing-photos` bucket created.
- [x] **App hosting**: Vercel project **towmarketplace**, live at https://towmarketplace.vercel.app (behind Vercel's login protection until launch). Database, photo storage and login settings are saved in Vercel.
- [ ] **Email sending** (Resend or Postmark, free tier to start), for password resets and notifications. Supabase only sends its own sign-in emails, so a separate service is still needed.
- [ ] **Support email address**, e.g. support@towtruckmarket.com.

## 2. Must-have code before launch

- [x] Switch the database to Postgres (Supabase), with migrations.
- [x] Photo storage on Supabase Storage (`npm run supabase:setup` creates the bucket once).
- [x] Photos upload from the browser straight to Supabase (gets around Vercel's 4.5 MB request limit); the server checks each one.
- [x] "Forgot password" (works once emails are switched on).
- [x] Email notifications (built): listing saved, new message (max one per conversation every 15 min), buyer unlocked contact, listing is live (receipt), listing expires in 3 days (daily job). One-click unsubscribe and an on/off switch on the Account page.
- [ ] **To switch emails on:** create a Resend account, verify the sending domain (towtruckmarket.com), then add `RESEND_API_KEY` and `EMAIL_FROM` in Vercel. Until then emails are skipped.
- [x] Large photos are shrunk in the browser before upload (max 2000px, JPEG).
- [x] Spam protection (limits on logins, sign-ups, reset emails, messages, saves, new listings; hidden bot trap on sign-up) and "Report listing" with admin review.
- [x] Sample listings removed from the live site.
- [x] Code merged into `main`; every push to `main` deploys the live site automatically.

Already done: listings, search and filters, Hot Listings boost, dealer plan, $1 contact unlock, messaging, saved listings, Google and email sign-in, admin page, phone layout, and safety guards (demo payments and the placeholder secret key are both blocked on the live site).

## 3. Settings on the hosting service

Already saved in Vercel: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (a site-only key named `vercel_site`), `SUPABASE_BUCKET`, `AUTH_SECRET`, `APP_URL`, and **temporarily** `ALLOW_DEMO_PAYMENTS=1`.

- [x] `ALLOW_DEMO_PAYMENTS` removed; Stripe (test mode) connected with its webhook.
- [ ] At launch: switch to Stripe **live** keys and create a live-mode webhook.
- [ ] Decide on Stripe **Managed Payments** (Stripe handles sales tax as merchant of record, extra fee). It's on by default in your Stripe account but switched off in our checkouts for now; turning it on needs a product tax code on each item.
- [ ] When the custom domain is added, change `APP_URL` to `https://towtruckmarket.com`.

| Setting | Value |
|---|---|
| `DATABASE_URL` | Supabase "Transaction pooler" string (port 6543) + `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Supabase "Session pooler" or direct string (port 5432) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase: Project Settings > API (the service role key is secret) |
| `AUTH_SECRET` | `openssl rand -hex 32` (long random value) |
| `APP_URL` | `https://towtruckmarket.com` |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | from the Stripe dashboard |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from Google Cloud |
| `ADMIN_EMAILS` | your email |

- [x] Tables and photo bucket are set up on Supabase. Future database changes run with `npm run db:migrate` (automatic on each Vercel deploy). Every new table needs `ENABLE ROW LEVEL SECURITY` in its migration.
- [ ] Point the domain's DNS at the host (HTTPS certificate is automatic).
- [ ] Add the Stripe webhook: `https://towtruckmarket.com/api/stripe/webhook` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `customer.subscription.deleted`.

## 4. Test on the live site before announcing

- [ ] With Stripe **test** keys: post a listing, feature it, unlock contact, join the dealer plan, cancel the dealer plan.
- [ ] Google sign-in from a phone and a computer.
- [ ] Switch to Stripe **live** keys; do one real $4.99 listing and refund it.

## 5. Legal (you, with a lawyer)

- [ ] Review Terms, Privacy Policy and Refund Policy (current versions are drafts).
- [ ] Ask an accountant whether listing fees need sales tax in your state (Stripe Tax can handle it).

## 6. Launch and growth

- [ ] Seed real listings: your own trucks, friendly dealers, local tow companies.
- [ ] Create "founding dealer" promo codes in Stripe (e.g. first month free).
- [ ] Add analytics (Plausible or Google Analytics) and error alerts (Sentry).
- [ ] Google Search Console: submit `https://towtruckmarket.com/sitemap.xml`.

## 7. Later: phone app stores

The site already installs to a phone's home screen. For App Store and Google Play listings, wrap it with Capacitor (Apple developer account $99/yr, Google Play $25 once). Apple also requires "Sign in with Apple" when an app offers Google sign-in.
