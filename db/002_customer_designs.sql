-- Additive only. Review and approve before applying to the production branch.
CREATE TABLE IF NOT EXISTS studio_design_assets (
 id uuid PRIMARY KEY, owner_scope text NOT NULL, object_key text UNIQUE NOT NULL,
 content_type text NOT NULL, byte_size integer NOT NULL CHECK(byte_size BETWEEN 1 AND 3145728),
 role text NOT NULL CHECK(role IN ('original','preview','print')), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS studio_design_assets_owner ON studio_design_assets(owner_scope,created_at);
CREATE TABLE IF NOT EXISTS studio_saved_designs (
 id uuid PRIMARY KEY, owner_scope text NOT NULL, product_id text NOT NULL REFERENCES studio_catalog(id),
 name text NOT NULL, snapshot jsonb NOT NULL, archived boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS studio_saved_designs_owner ON studio_saved_designs(owner_scope,updated_at);
CREATE TABLE IF NOT EXISTS studio_orders (
 id uuid PRIMARY KEY, owner_scope text NOT NULL, customer_email text NOT NULL,
 status text NOT NULL DEFAULT 'placed' CHECK(status IN ('placed','processing','ready','completed','cancelled')),
 amount bigint NOT NULL CHECK(amount>=0), payment_status text NOT NULL DEFAULT 'pay_at_studio',
 idempotency_key uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(owner_scope,idempotency_key)
);
CREATE TABLE IF NOT EXISTS studio_order_items (
 id uuid PRIMARY KEY, order_id uuid NOT NULL REFERENCES studio_orders(id),product_id text NOT NULL REFERENCES studio_catalog(id),
 title text NOT NULL, quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 50),
 base_price bigint NOT NULL CHECK(base_price>=0),personalisation_charge bigint NOT NULL CHECK(personalisation_charge>=0),
 variant text NOT NULL DEFAULT '', product_snapshot jsonb NOT NULL, design_snapshot jsonb
);
CREATE INDEX IF NOT EXISTS studio_orders_owner ON studio_orders(owner_scope,created_at);
CREATE INDEX IF NOT EXISTS studio_order_items_order ON studio_order_items(order_id);

CREATE OR REPLACE FUNCTION studio_place_pickup_order(scope_value text,email_value text,lines jsonb,request_key uuid)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE order_key uuid; line jsonb; product studio_catalog%ROWTYPE; design studio_saved_designs%ROWTYPE; qty integer; charge bigint; subtotal bigint:=0; variant_value text; custom boolean;
BEGIN
 IF scope_value NOT LIKE 'neon:%' AND scope_value NOT LIKE 'supabase:%' THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF jsonb_typeof(lines) IS DISTINCT FROM 'array' OR jsonb_array_length(lines) NOT BETWEEN 1 AND 25 THEN RAISE EXCEPTION 'Invalid bag'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(scope_value||request_key::text,0));
 SELECT id INTO order_key FROM studio_orders WHERE owner_scope=scope_value AND idempotency_key=request_key;
 IF FOUND THEN RETURN order_key; END IF;
 order_key:=gen_random_uuid();
 INSERT INTO studio_orders(id,owner_scope,customer_email,amount,idempotency_key) VALUES(order_key,scope_value,email_value,0,request_key);
 FOR line IN SELECT value FROM jsonb_array_elements(lines) ORDER BY value->>'id' LOOP
  qty:=(line->>'quantity')::integer; variant_value:=coalesce(line->>'variant','');
  IF qty IS NULL OR qty NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  SELECT * INTO product FROM studio_catalog WHERE id=line->>'id' AND kind='product' AND published FOR UPDATE;
  IF NOT FOUND OR product.price IS NULL OR product.data->>'available'='false' THEN RAISE EXCEPTION 'Product unavailable'; END IF;
  IF product.data ? 'stock' AND (product.data->>'stock')::integer<qty THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
  IF jsonb_typeof(product.data->'variants')='array' AND jsonb_array_length(product.data->'variants')>0 AND NOT (product.data->'variants' ? variant_value) THEN RAISE EXCEPTION 'Variant unavailable'; END IF;
  custom:=coalesce((product.data->>'customisable')::boolean,false);charge:=0;
  design:=NULL;
  IF custom THEN
   IF line->>'designId' IS NULL THEN RAISE EXCEPTION 'Design required'; END IF;
   SELECT * INTO design FROM studio_saved_designs WHERE id=(line->>'designId')::uuid AND owner_scope=scope_value AND product_id=product.id AND NOT archived FOR SHARE;
   IF NOT FOUND OR design.snapshot->>'variant' IS DISTINCT FROM variant_value THEN RAISE EXCEPTION 'Design unavailable'; END IF;
   IF design.snapshot->'personalisation' IS DISTINCT FROM product.data->'personalisation' THEN RAISE EXCEPTION 'Product template changed. Reopen the design.'; END IF;
   IF product.data->>'photoRequired'='true' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(design.snapshot->'slots') s WHERE s->>'assetId' IS NOT NULL) THEN RAISE EXCEPTION 'Photo required'; END IF;
   IF jsonb_array_length(design.snapshot->'outputs')<1 THEN RAISE EXCEPTION 'Artwork required'; END IF;
   charge:=coalesce((product.data->'personalisation'->>'charge')::bigint,0);
   IF charge<0 OR charge>10000000 THEN RAISE EXCEPTION 'Invalid personalisation charge'; END IF;
  END IF;
  IF product.data ? 'stock' THEN UPDATE studio_catalog SET data=jsonb_set(data,'{stock}',to_jsonb((data->>'stock')::integer-qty)) WHERE id=product.id; END IF;
  INSERT INTO studio_order_items(id,order_id,product_id,title,quantity,base_price,personalisation_charge,variant,product_snapshot,design_snapshot)
  VALUES(gen_random_uuid(),order_key,product.id,product.title,qty,product.price,charge,variant_value,to_jsonb(product),CASE WHEN custom THEN design.snapshot ELSE NULL END);
  subtotal:=subtotal+(product.price+charge)*qty;
 END LOOP;
 UPDATE studio_orders SET amount=subtotal WHERE id=order_key;
 RETURN order_key;
END $$;
