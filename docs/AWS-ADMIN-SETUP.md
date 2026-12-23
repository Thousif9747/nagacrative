# AWS PostgreSQL admin — prepared setup (not executed)

This admin uses **this project's own `studio_*` schema** (`db/001_studio.sql`, `db/002_customer_designs.sql`) and either **OIDC** or **scrypt password owner authentication**. It does not use Neon Auth, the Neon serverless driver, or the unrelated Django/RJ Agri Mart API.

## Required environment (not set here)

```
PG_CONNECTION_STRING=postgresql://<user>:<password>@<aws-host>:5432/nck
STUDIO_OIDC_ISSUER=https://<your-identity-provider>
STUDIO_OIDC_CLIENT_ID=<client-id>
STUDIO_OIDC_CLIENT_SECRET=<client-secret>
STUDIO_OIDC_REDIRECT_URI=https://<your-domain>/api/admin/auth/callback
STUDIO_SESSION_SECRET=<32+ random characters>
```

- `PG_CONNECTION_STRING` enables the `pg` pool in `lib/neon.ts` for `studioSql()`; the admin explicitly requires this (or `PG_LOCAL_SOCKET=true`) and never falls back to `DATABASE_URL`/Neon.
- `STUDIO_SESSION_SECRET` signs the OIDC HttpOnly admin session cookie (HMAC-SHA256). It is separate from Neon secrets.
- The OIDC provider must return an RS256/ES256 signed ID token with `email_verified: true` and a verified `email`.

**Password option (same local owner on AWS):** instead of (or alongside) OIDC, set:
```
NAGA_ADMIN_PREVIEW=false
STUDIO_LOCAL_ADMIN_EMAIL=nagacreatingking123@gmail.com
STUDIO_LOCAL_ADMIN_PASSWORD_HASH=<saltHex>:<scryptHashHex>
STUDIO_LOCAL_ADMIN_SECRET=<32+ random chars>
```
The hash is portable from local `.env.local` — no new password is created. On AWS it authenticates against AWS PostgreSQL (`studio_owners`), not PGlite. The login enforces same-origin `Origin`, rate limiting, timing-safe scrypt comparison, HttpOnly Secure (HTTPS) session cookie, and CSRF-protected POST logout. OIDC is the stronger option for production; use password mode only when you intentionally accept password-based admin sign-in.

- Only emails already present in `studio_owners(email)` are authorized. No credentials are created by this project.

## Provisioning steps (prepared only — do not run without approval)

1. Provision PostgreSQL on the AWS host using `scripts/bootstrap-ec2-postgres.sh` (creates `nck` database/user and loads `db/001_studio.sql` + `db/002_customer_designs.sql`).
2. Configure the OIDC application with redirect URI pointing to `/api/admin/auth/callback`.
3. Set the five environment variables above in the hosting environment.
4. Verify `/admin/login` shows "Sign in with approved studio identity", then sign in with an existing approved owner email.

**Migrations:** none are required for admin authentication — `studio_owners(email)` already exists in `db/001_studio.sql`. The customer-design schema is `db/002_customer_designs.sql`, already additive.

**Fail-closed behavior:** if any env value is missing, `/admin/login` reports that authentication is not configured and `/admin` redirects to `/admin/login`. No preview, demo data, or auth bypass exists.
