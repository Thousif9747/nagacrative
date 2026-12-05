# NAGA Creative Studio

Next.js storefront and central administration for a Malur creative studio. The current implementation is a development milestone.

## Run locally

Install Node.js 24 and run:

```text
npm install
npm run dev
```

Open http://localhost:3000. Development and production use Supabase by default. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Set `NAGA_DEMO=true` only when intentionally building or running a sample preview.

## Connect a development database

1. Copy `.env.example` to `.env.local` and configure the project URL, publishable key and trusted site origin. Keep private keys out of the browser and source control.
2. Apply all files in `supabase/migrations/` in order through the Supabase migration workflow. For the first real gift batch, review `docs/gift-import-review.csv`, then apply `supabase/gift-drafts.sql`. Populate NAGA's approved prices, stock, pickup estimates, and product imagery before publishing the drafts.
3. Configure email authentication and allow the exact `/auth/confirm` callback URL on the trusted site origin. Confirm the initial owner's account through Supabase.
4. In the SQL editor, insert the confirmed account UUID into `public.staff(user_id,role)` with the role `owner`. Sign in at `/account?next=/admin`.
5. Optionally apply `supabase/seed.sql` to development. Its example rows are drafts. Review, replace and publish selected rows from the admin. The seeded first birthday package price is provisional.

## Owner guide

Use **Hero banners**, **Navigation**, **Website builder** and **Business settings** to publish the homepage. Display position controls order. A section's additional JSON uses a `type` such as `product`, `package` or `portfolio`. Add `entries` with an array of slugs to select specific cards. Navigation uses `href`. Package lists use `features`. Equipment uses an integer `deposit` in paise. Prices everywhere are entered in paise. Omit contact information until the studio verifies it. Owners can unpublish listings from the same editor.

Add physical equipment units on the dashboard before confirming a rental. Orders and service requests appear on the same dashboard. The gift workflow currently supports pickup and pay at the studio. Status changes are constrained in SQL.

## Customer guide

Browse gifts and services without a login. Create an account with email to send a request, upload a product photo or place a pickup order. View status under Orders or Bookings. The installation UI is supplied by the browser. Use **Install app** or **Add to Home screen** in Android Chrome, or **Share → Add to Home Screen** in iPhone Safari. Use a production build on HTTPS or localhost for service worker testing.

## Delivery status

See [implementation tracker](docs/IMPLEMENTATION.md), [architecture](docs/ARCHITECTURE.md), and [design system](docs/DESIGN.md). The database and integrations require staging verification. Production deployment should follow that verification and an approved recovery rehearsal.
