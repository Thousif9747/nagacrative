# Gift catalogue import

The first batch contains eleven NAGA draft listings inspired by public product categories and specifications. Source links are recorded in gift-import-review.csv. The demo uses sample rates and estimated pickup days. The release draft SQL leaves prices and images empty, sets stock to zero, and leaves publication disabled.

Run node scripts/prepare-gift-import.mjs to regenerate the CSV and SQL. Apply the Supabase migrations in order, then run supabase/gift-drafts.sql in the intended project. Existing slugs are preserved on repeat imports. Confirm available sizes, product photographs, pricing, stock and estimated pickup time before publishing. Pickup estimates use calendar days.

The editor keeps editable drafts in browser IndexedDB and sends original images through private storage at live checkout. Order lines retain versioned crop settings, format and private photo references. Owners and buyers can see the submitted artwork on their existing order screens. The existing proof workflow governs production on personalised orders.

Demo product images live in public/studio. The built-in image generator was prompted for an ivory and teal catalogue sheet with a tabletop LED frame, a three-photo walnut collage, an engraved stylus pen, a bottle, a corporate desk gift set, and a ceramic mug. Each image is illustrative.

The product preview illustrates the selected artwork shape and the flat preview shows crop boundaries. Final manufacture still requires a proof. Live Supabase, shipping and payment providers need a separate integration check.
