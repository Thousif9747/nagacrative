# Staging, deployment and recovery

Use independent Supabase projects for development, staging and production. Before deployment, record the application version and database migration versions. Provision a staging project, verify the owner and customer authentication paths, and review application logs. Confirm the domain and environment on the hosting platform. Use HTTPS. Store provider credentials in the hosting secret manager.

Before applying a production migration, verify the available database recovery point and separately back up object storage, including original customer photographs. Record retention policies and restrict backup access to authorised operators. Restore backups into an isolated project, reconnect a staging build and verify a sample order, customer-media permissions and rental allocation. Database recovery may not recover storage objects.

Roll back application code by redeploying the preceding compatible release. For data issues, stop writes, retain an incident snapshot and use a forward repair or the verified recovery point according to the incident. Reconcile orders and rental commitments created after the recovery point before reopening production.

Production readiness requires an HTTPS smoke test, real Supabase RLS tests from multiple user sessions, concurrent checkout and rental tests, device installation tests, an approved content review, live workflow tests for every enabled provider, and owner training. These gates remain open.
