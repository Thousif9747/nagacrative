# NAGA Studio Console

The console uses the RJ Agri management structure adapted to NAGA's light ivory/teal design. Open `/admin` to manage products, categories, photography, design, rentals, advertisements, the hero slider, portfolio and business contact details.

## Owner access

Only `nagacreatingking123@gmail.com` is currently approved in `studio_owners`. Open `/admin/login`, choose first-time setup, create a password, and enter the verification code from Neon. All writes verify the authenticated, email-verified owner on the server. The development preview is read-only, requires `NAGA_ADMIN_PREVIEW=true`, and only works with a localhost host in development. It never authorizes mutations or works in production.

## Vercel environment

Import the server environment values from the ignored local `.env.local` into the existing Vercel project. Do not commit that file or paste its credentials into chat. Set `NEXT_PUBLIC_SITE_URL=https://nagacrative.vercel.app`. Omit `NAGA_ADMIN_PREVIEW` in Vercel. Redeploy after adding environment variables.

Required variables: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `NAGA_MEDIA_BUCKET=studio-media`, `NAGA_DEMO=false`.

Neon project: `raspy-paper-02820496`, branch `br-icy-smoke-bizaute7`. Owner email verification is enabled with the user's approval. Neon shared email is configured; configure the studio's own SMTP sender for production branding and deliverability.

## Content

Existing catalogue: 2,288 products, 18 categories, 7 photography services, 6 design services, 8 rental listings, 7 portfolio entries, 4 hero slides. The import is idempotent (`node --env-file=.env.local --import tsx scripts/seed-neon.ts`) and never overwrites edited rows. Product images are the existing illustrations until actual photographs are supplied.

Prices are entered in rupees and stored as integer paise. Publish/unpublish is reversible. Product, hero, advertisement and contact edits invalidate the storefront cache. Ads have top/middle/bottom placement and optional dates entered in India time; storefront schedule changes have up to one minute of cache delay.

The `studio-media` bucket is private. Only images attached to a published catalogue record are served anonymously via `/media/<id>`; unpublished images require owner authentication. Gallery URLs must also reference a published record. Uploads validate image signatures and types, and accept at most 3 MB combined per save to fit serverless request limits. Publishing intentionally makes the selected product/banner image visible on the website. Unpublishing removes anonymous access after existing cache entries expire (up to one minute).

## Scope

The Neon console manages catalogue and marketing content. Existing Supabase customer checkout, accounts, orders, proofs and galleries remain separate and require their original configuration. No payment processing or customer order migration is included in the catalogue migration.
