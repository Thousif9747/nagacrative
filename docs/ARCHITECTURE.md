# Architecture

Next.js renders public studio pages and serves the authenticated admin and customer account. One Supabase project owns public content, customer requests, stock and orders. Session cookies carry the user identity to server actions. Row-level policies separate publication, customer ownership and privileged writes. Storage policies isolate private files by owner. Database functions coordinate stock and rental allocation atomically and calculate prices in paise. Explicit development demo content supports design review when no backend is configured.
