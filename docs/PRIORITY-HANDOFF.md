# Four-priority handoff — 10 December 2026

OpenCode work preserved on upgrade/storefront-personalisation. This report distinguishes implemented code from production acceptance.

| Priority | Implemented balance | Acceptance still needed |
| --- | --- | --- |
| Live product personalisation | Mockup compositing; configurable front/back/variant views, overlays/masks, physical print dimensions/DPI; independent text layers; real PNG DPI metadata | Approved blank mockup and dimensions for each sellable product; actual product/variant visual checks |
| Shopping UI | Quick-view and cart actions; admin Quick Shop selection; configured category rail and translations; campaign translations; conditional stock schema | Complete responsive/language/browser regression matrix; approved promotional content |
| Admin integration | Drag/resize printable area; mockup/overlay/mask uploads; limits/templates/charges; translation inputs; stock/variants/SEO; private order originals/preview/print links and status actions | Verified owner live order/download tests; real product setup |
| Multilingual | Five UI dictionaries retained; content translation editor and English fallback; product/card/category/banner consumers | Approved product/category/banner/page translations; remaining UI string coverage and five-language visual audit |

Approved db/002_customer_designs.sql applied to Neon. A read-only follow-up confirmed all four design/order tables exist. Published mockup visibility query passed against Neon. No products were fabricated or automatically enabled for personalisation.

Verification: nine automated tests passed, including ownership, server pricing, immutable order snapshots, idempotency, print bounds and actual PNG DPI. TypeScript and production build passed before the final homepage category wiring; final rebuild result is recorded in the tracker. Browser previously verified two text layers, print download (1800×1200 with DPI metadata), and numeric area editing on the development QA fixture. Full mobile, PWA, Lighthouse and authenticated live checkout/download matrix remains unverified.

Private uploads enforce session ownership, origin, format signature, per-file size and a declared request-length cap. Upload decoding/metadata removal, abandoned-file retention/cleanup and guest-to-account design transfer remain follow-up hardening work.

Local changes have not been pushed or deployed. Production customer accounts use verified authentication; local preview must not weaken production owner access.

Final verification: final production build including category/translation wiring passed; TypeScript passed; all nine tests passed. No deployment performed.
