# Customer demo

Share the hosted demo URL or run the preview locally. The light website and mobile layout follow the studio design reference. The demo uses generated imagery, sample prices, example account activity and browser-local interactions.

## Walkthrough

1. On Home, move through the hero slides and browse all four divisions, occasions, featured packages, portfolio, gift personalisation, studio highlights, contact and FAQs.
2. In Gifts Store, filter by category or occasion. Save a gift, add a sample photograph and message, then add it to the bag.
3. Complete demo checkout with pickup or delivery. Open Orders and review the existing sample design proof.
4. Compare the birthday packages and walk through the booking form. In Bookings, try the album selection limit in the sample private gallery.
5. Request an invitation design and try the rental date and deposit review. See the resulting sample entries under Bookings.
6. On mobile, use the five bottom tabs to explore the app-style navigation. The demo retains the PWA manifest and offline fallback.

Use fictitious details and example photographs. Demo checkout and requests stay in the current browser. A refresh preserves sample activity, wishlist and album selections. No live contact, sign-in, payment, inventory or calendar is required for this walkthrough. The demo build excludes the admin entry point.

## Run locally

In PowerShell, set `$env:NAGA_DEMO='true'`, then run `npm run dev`. Open http://localhost:3000. For the service worker, build and start in production mode with the same flag.
