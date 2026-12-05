create table public.staff (
 user_id uuid primary key references auth.users on delete cascade,
 role text not null check(role in ('owner','manager','designer','photographer','rentals','production','accounts','support'))
);
create function public.studio_owner() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.staff where user_id=auth.uid() and role='owner')
$$;
create table public.catalog (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('settings','hero','navigation','section','division','category','collection','occasion','product','photo','package','portfolio','design','equipment','page','faq','testimonial','media')),
 slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check(length(title) between 1 and 200),
 description text not null default '',
 image text not null default '',
 price bigint check(price between 0 and 1000000000),
 stock integer not null default 0 check(stock>=0),
 position integer not null default 0,
 published boolean not null default false,
 data jsonb not null default '{}' check(jsonb_typeof(data)='object'),
 created_at timestamptz not null default now(),
 unique(kind,slug)
);
create index catalog_browse on public.catalog(kind,position,created_at) where published;
create table public.requests(
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references auth.users,
 entry_id uuid references public.catalog,
 division text not null check(division in ('photo','design','equipment','support')),
 status text not null default 'received' check(status in ('received','in_review','confirmed','completed','cancelled')),
 details jsonb not null,
 created_at timestamptz not null default now()
);
create index requests_owner on public.requests(customer_id,created_at desc);
create table public.orders(
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references auth.users,
 status text not null default 'placed' check(status in ('placed','processing','ready','completed','cancelled')),
 amount bigint not null check(amount>=0),
 created_at timestamptz not null default now()
);
create index orders_owner on public.orders(customer_id,created_at desc);
create table public.order_items(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders,
 entry_id uuid not null references public.catalog,
 title text not null,
 unit_price bigint not null check(unit_price>=0),
 quantity integer not null check(quantity between 1 and 50),
 customisation text not null default '',
 photo_path text
);
create index order_items_order on public.order_items(order_id);
alter table public.staff enable row level security;
alter table public.catalog enable row level security;
alter table public.requests enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
grant select on public.catalog to anon,authenticated;
grant insert,update,delete on public.catalog to authenticated;
grant select on public.requests,public.orders,public.order_items to authenticated;
create policy catalog_public on public.catalog for select using(published or public.studio_owner());
create policy catalog_owner_insert on public.catalog for insert to authenticated with check (public.studio_owner());
create policy catalog_owner_update on public.catalog for update to authenticated using(public.studio_owner()) with check(public.studio_owner());
create policy catalog_owner_delete on public.catalog for delete to authenticated using(public.studio_owner());
create policy requests_read on public.requests for select to authenticated using(customer_id=auth.uid() or public.studio_owner());
create policy orders_read on public.orders for select to authenticated using(customer_id=auth.uid() or public.studio_owner());
create policy items_read on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('customer-files','customer-files',false,10485760,array['image/jpeg','image/png','image/webp']),
      ('studio-media','studio-media',true,10485760,array['image/jpeg','image/png','image/webp']);
create policy files_upload on storage.objects for insert to authenticated with check(bucket_id='customer-files' and (storage.foldername(name))[1]=auth.uid()::text);
create policy files_read on storage.objects for select to authenticated using(bucket_id='customer-files' and ((storage.foldername(name))[1]=auth.uid()::text or public.studio_owner()));
create policy studio_media_upload on storage.objects for insert to authenticated with check(bucket_id='studio-media' and public.studio_owner());

create function public.place_pickup_order(lines jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); order_key uuid; line jsonb; product public.catalog%rowtype; qty integer; subtotal bigint:=0; photo text;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines) not between 1 and 25 then raise exception 'Invalid cart'; end if;
 insert into public.orders(customer_id,amount) values(uid,0) returning id into order_key;
 for line in select value from jsonb_array_elements(lines) order by value->>'id' loop
  qty:=(line->>'quantity')::integer;
  photo:=nullif(line->>'photo','');
  if qty is null or qty not between 1 and 50 or length(coalesce(line->>'message',''))>500 then raise exception 'Invalid cart item'; end if;
  if photo is not null and (split_part(photo,'/',1)<>uid::text or not exists(select 1 from storage.objects where bucket_id='customer-files' and name=photo)) then raise exception 'Invalid customer photograph'; end if;
  select * into product from public.catalog where id=(line->>'id')::uuid and kind='product' and published for update;
  if not found or product.price is null or product.stock<qty then raise exception 'Product unavailable'; end if;
  if product.data->>'photoRequired'='true' and photo is null then raise exception 'A photograph is required'; end if;
  update public.catalog set stock=stock-qty where id=product.id;
  insert into public.order_items(order_id,entry_id,title,unit_price,quantity,customisation,photo_path)
  values(order_key,product.id,product.title,product.price,qty,coalesce(line->>'message',''),photo);
  subtotal:=subtotal+product.price*qty;
 end loop;
 update public.orders set amount=subtotal where id=order_key;
 return order_key;
end $$;
revoke all on function public.place_pickup_order(jsonb) from public;
grant execute on function public.place_pickup_order(jsonb) to authenticated;

create function public.studio_request(entry uuid,service text,details jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); request_key uuid;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 if service not in ('photo','design','equipment','support') or jsonb_typeof(details) is distinct from 'object'
    or coalesce(length(details->>'email'),0) not between 3 and 254 or coalesce(length(details->>'name'),0) not between 1 and 120
    or length(details::text)>6000 then raise exception 'Invalid request'; end if;
 if entry is not null and not exists(select 1 from public.catalog c where c.id=entry and c.published and (c.kind=service or (c.kind='package' and service='photo'))) then raise exception 'Service unavailable'; end if;
 if service='equipment' and (entry is null or (details->>'date')::date is null or (details->>'end')::date is null or (details->>'end')::date<=(details->>'date')::date) then raise exception 'Invalid rental period'; end if;
 insert into public.requests(customer_id,entry_id,division,details) values(uid,entry,service,details) returning id into request_key;
 return request_key;
end $$;
revoke all on function public.studio_request(uuid,text,jsonb) from public;
grant execute on function public.studio_request(uuid,text,jsonb) to authenticated;

create extension if not exists btree_gist;
create table public.rental_assets(
 id uuid primary key default gen_random_uuid(),
 equipment_id uuid not null references public.catalog,
 asset_tag text not null unique,
 available boolean not null default true
);
create table public.rental_allocations(
 id uuid primary key default gen_random_uuid(),
 asset_id uuid not null references public.rental_assets,
 request_id uuid unique references public.requests,
 period daterange not null check(not isempty(period)),
 rate bigint,
 deposit bigint,
 exclude using gist(asset_id with =,period with &&)
);
alter table public.rental_assets enable row level security;
alter table public.rental_allocations enable row level security;
grant select,insert,update,delete on public.rental_assets,public.rental_allocations to authenticated;
create policy rental_assets_owner on public.rental_assets for all to authenticated using(public.studio_owner()) with check(public.studio_owner());
create policy rental_allocations_owner on public.rental_allocations for all to authenticated using(public.studio_owner()) with check(public.studio_owner());

create function public.advance_request(request_id uuid,next_status text) returns void language plpgsql security definer set search_path='' as $$
declare request public.requests%rowtype; asset uuid; dates daterange; rate bigint; deposit bigint;
begin
 if not public.studio_owner() then raise exception 'Owner access required'; end if;
 select * into request from public.requests where id=request_id for update;
 if not found or not coalesce((request.status='received' and next_status='in_review') or (request.status='in_review' and next_status='confirmed') or (request.status='confirmed' and next_status='completed') or (request.status in ('received','in_review','confirmed') and next_status='cancelled'),false) then raise exception 'Invalid transition'; end if;
 if request.division='equipment' and next_status='confirmed' then
  dates:=daterange((request.details->>'date')::date,(request.details->>'end')::date,'[)');
  if lower(dates)<(now() at time zone 'Asia/Kolkata')::date then raise exception 'Rental period has started'; end if;
  select c.price,coalesce((c.data->>'deposit')::bigint,0) into rate,deposit from public.catalog c where c.id=request.entry_id and c.published;
  if rate is null or deposit<0 then raise exception 'Rental pricing unavailable'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(request.entry_id::text,0));
  select a.id into asset from public.rental_assets a where a.equipment_id=request.entry_id and a.available
    and not exists(select 1 from public.rental_allocations x where x.asset_id=a.id and x.period && dates) order by a.asset_tag limit 1 for update;
  if asset is null then raise exception 'No equipment is available for these dates'; end if;
  insert into public.rental_allocations(asset_id,request_id,period,rate,deposit) values(asset,request_id,dates,rate,deposit);
 end if;
 if request.division='equipment' and next_status='cancelled' then delete from public.rental_allocations a where a.request_id=request.id; end if;
 update public.requests set status=next_status where id=request.id;
end $$;
revoke all on function public.advance_request(uuid,text) from public;
grant execute on function public.advance_request(uuid,text) to authenticated;

create function public.advance_order(order_id uuid,next_status text) returns void language plpgsql security definer set search_path='' as $$
declare current_status text; product record;
begin
 if not public.studio_owner() then raise exception 'Owner access required'; end if;
 select status into current_status from public.orders where id=order_id for update;
 if not coalesce((current_status='placed' and next_status='processing') or (current_status='processing' and next_status='ready') or (current_status='ready' and next_status='completed') or (current_status in ('placed','processing') and next_status='cancelled'),false) then raise exception 'Invalid transition'; end if;
 if next_status='cancelled' then
  for product in select entry_id,sum(quantity)::integer as qty from public.order_items i where i.order_id=advance_order.order_id group by entry_id order by entry_id loop
   update public.catalog set stock=stock+product.qty where id=product.entry_id;
  end loop;
 end if;
 update public.orders set status=next_status where id=order_id;
end $$;
revoke all on function public.advance_order(uuid,text) from public;
grant execute on function public.advance_order(uuid,text) to authenticated;
