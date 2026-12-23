# Chethu Creations catalogue import

The storefront reads every `docs/chethu-*.json` file automatically and shows each file as a category on `/gifts`.

## Add a category

1. Create `docs/chethu-<category-slug>.json` with an array of products:

```json
[
  {
    "slug": "personalised-photo-frame",
    "name": "Personalised Photo Frame",
    "price": 49900,
    "originalPrice": 79900,
    "image": "https://chethucreations.in/wp-content/uploads/....png"
  }
]
```

- `price` and `originalPrice` are in **paise** (₹499 = `49900`).
- `category` is optional; by default it is derived from the filename (`chethu-photo-frames.json` → `Photo frames`). Include `"category": "..."` on an item to override or to mix categories in one file.
- `image` may be a public HTTPS URL or a local `/product-photos/...` path.

2. Put the product images in `public/product-photos/chethu/<category-slug>/<slug>.<ext>` (`.png`, `.jpg`, or `.webp`), matching the `slug` in the JSON.

   Existing mugs use `public/product-photos/chethu-mugs/<slug>.<ext>` from `docs/chethu-mugs.json`.

3. Validate (and optionally download provided public image URLs into the local folder):

```bash
npx tsx scripts/import-chethu.ts
npx tsx scripts/import-chethu.ts --download
```

4. Refresh `/gifts` — the new category chip, sidebar link, product cards, prices, and personalisation editor appear automatically.

Notes:
- Product names and prices are taken verbatim from the JSON; nothing is invented.
- No sign-in or authentication is bypassed. The `chethucreations.in` category pages are behind a Google sign-in gate, so only data supplied in these local JSON files is used.
- The production database is untouched; this is the local reference catalogue only.
