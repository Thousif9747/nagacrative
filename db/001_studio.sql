CREATE TABLE IF NOT EXISTS studio_catalog (
 id text PRIMARY KEY, kind text NOT NULL, slug text NOT NULL,
 title text NOT NULL, description text NOT NULL DEFAULT '', image text NOT NULL DEFAULT '',
 price bigint CHECK(price IS NULL OR price>=0), position integer NOT NULL DEFAULT 0,
 published boolean NOT NULL DEFAULT false, data jsonb NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(kind,slug)
);
CREATE INDEX IF NOT EXISTS studio_catalog_kind_position ON studio_catalog(kind,position);
CREATE TABLE IF NOT EXISTS studio_owners(email text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS studio_media(
 id uuid PRIMARY KEY, object_key text UNIQUE NOT NULL, content_type text NOT NULL,
 filename text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS studio_audit(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner_email text NOT NULL,
 action text NOT NULL, record_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
