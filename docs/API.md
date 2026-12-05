# Data operations

The App Router reads the published catalogue through Supabase REST. The browser sends authenticated mutations through Next.js server actions. These functions are also available as Supabase RPCs subject to the checks in the migration.

| Operation | Inputs | Access |
|---|---|---|
| place_pickup_order | Array of product IDs, quantities, messages and optional private photo paths | Customer session |
| studio_request | Catalogue ID, division and contact or booking details | Customer session |
| advance_request | Request UUID and next allowed state | Owner |
| advance_order | Order UUID and next allowed state | Owner |
| studio_owner | Session identity | Returns owner membership |

Pickup orders use database prices and lock stock rows. Equipment confirmation reserves a physical unit across a date range. Private image uploads use authenticated owner-prefixed object paths.

There are no public write APIs. Online payments, granular staff operations and the native API contract remain open in the implementation tracker.
