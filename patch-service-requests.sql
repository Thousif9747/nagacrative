-- Additive table for unified studio service / camera rental requests with Aadhaar verification
CREATE TABLE IF NOT EXISTS studio_service_requests (
 id text PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now(),
 service text NOT NULL,
 equipment_id text NOT NULL DEFAULT '',
 equipment_name text NOT NULL DEFAULT '',
 name text NOT NULL,
 email text NOT NULL DEFAULT '',
 phone text NOT NULL,
 address text NOT NULL,
 aadhaar_path text NOT NULL,
 start_date date,
 end_date date,
 days integer,
 daily_rate bigint,
 base_amount bigint,
 discount_percent integer NOT NULL DEFAULT 0,
 discount_amount bigint NOT NULL DEFAULT 0,
 total_amount bigint,
 notes text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending',
 reviewed_at timestamptz
);
