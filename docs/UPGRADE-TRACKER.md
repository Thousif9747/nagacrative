# NCK upgrade verification tracker

Branch: `upgrade/storefront-personalisation`. OpenCode work preserved in `fbdd69f`.

## Audit

- Next.js 16.4.6 / React 19; existing CSS and Canvas editor retained.
- Neon catalogue/admin/auth/private S3 storage; Supabase customer auth, checkout, orders, proofs and galleries. These are separate systems, not a single working checkout integration.
- Baseline TypeScript passed on 10 December 2026. Existing saved designs use IndexedDB and contain File objects.
- Highest-risk gaps: generic print dimensions, unconfigured products offering customisation, unsupported arbitrary rotations in checkout validation, no server persistence for Neon product designs, inherited homepage canonicals and unconditional InStock structured data.
- User approved the additive migration; db/002_customer_designs.sql was applied successfully to Neon. No deployment authorised for this upgrade.

## Work queue

| Work | State | Evidence / dependency |
| --- | --- | --- |
| Verify OpenCode last batch | TypeScript passed; browser checks pending | fbdd69f |
| Product print configuration and visual area editor | Implemented; numeric control browser-tested | Requires approved blank mockups and physical sizes for each product |
| Mockup compositing and multiple text layers | Implemented; two text layers and PNG download browser-tested | Synthetic QA fixture only; physical product matrix pending |
| Content translation editor and storefront fallback | Implemented in code | Neon audit found zero translated published products; consumer coverage and language matrix pending |
| Secure saved designs / immutable order snapshots | Implemented in code; migration tested in local PGlite | Approved migration installed; authenticated live tests pending |
| Admin original/preview/artwork downloads | Implemented; live verification pending | Requires migration and verified owner; existing Supabase ownership retained |
| Backend configuration and pricing validation | Four new tests passed | Live tests pending; legacy Supabase compatibility still requires review |
| Responsive, PWA, security, SEO and performance matrix | Pending | Record measured results only |
| 22-point delivery report | Pending | Final report must distinguish code, verification and production blockers |

Policy text, translations, delivery promises and product dimensions must not be invented. Earlier chat requires a light website; retain white/ivory/aqua/teal/gold rather than the attachment's suggested dark footer.

See CURRENT-UPGRADE-AUDIT.md for the latest evidence and all 36 sections' remaining work. Latest read-only Neon audit: 2,286 published products, zero configured personalisation products, zero populated product translations; four new design/order tables now installed after explicit approval.

Final verification: final production build including category/translation wiring passed; TypeScript passed; all nine tests passed. No deployment performed.
