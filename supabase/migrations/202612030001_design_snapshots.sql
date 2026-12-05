alter table public.order_items add column design_snapshot jsonb;

create or replace function public.place_pickup_order(lines jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); order_key uuid; line jsonb; product public.catalog%rowtype; qty integer; subtotal bigint:=0; photo text; snapshot jsonb; slot jsonb; slot_path text; layout text; expected_slots integer; variant text;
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
  layout:=product.data->>'layout';
  variant:=coalesce(line->>'variant','');
  if jsonb_typeof(product.data->'variants')='array' and jsonb_array_length(product.data->'variants')>0 and not (product.data->'variants' ? variant) then raise exception 'Select an available format'; end if;
  snapshot:=line->'design';
  if snapshot is not null or layout is not null then
   if jsonb_typeof(snapshot) is distinct from 'object' or length(snapshot::text)>12000 or jsonb_typeof(snapshot->'slots') is distinct from 'array' then raise exception 'Invalid design'; end if;
   if layout is not null and layout is distinct from snapshot->>'layout' then raise exception 'Incorrect design template'; end if;
   expected_slots:=case coalesce(layout,snapshot->>'layout') when 'collage' then 3 when 'text' then 0 when 'mug' then 1 when 'round' then 1 when 'frame' then 1 else -1 end;
   if jsonb_array_length(snapshot->'slots')<>expected_slots or variant is distinct from coalesce(snapshot->>'variant','') then raise exception 'Invalid design format'; end if;
   if expected_slots=0 and trim(coalesce(line->>'message',''))='' then raise exception 'Add engraving text'; end if;
   photo:=null;
   for slot in select value from jsonb_array_elements(snapshot->'slots') loop
    if jsonb_typeof(slot) is distinct from 'object' or not coalesce(
     (slot->>'x')::numeric between -50 and 50 and (slot->>'y')::numeric between -50 and 50 and
     (slot->>'zoom')::numeric between 1 and 3 and (slot->>'rotation')::integer in(0,90,180,270),false) then raise exception 'Invalid photo crop'; end if;
    slot_path:=nullif(slot->>'path','');
    if slot_path is null and (layout is not null and expected_slots>0) then raise exception 'Fill all required photo slots'; end if;
    if slot_path is not null and (split_part(slot_path,'/',1)<>uid::text or not exists(select 1 from storage.objects where bucket_id='customer-files' and name=slot_path)) then raise exception 'Invalid design photograph'; end if;
    photo:=coalesce(photo,slot_path);
   end loop;
   snapshot:=snapshot||jsonb_build_object('version',1,'message',coalesce(line->>'message',''));
  end if;
  if product.data->>'photoRequired'='true' and photo is null then raise exception 'A photograph is required'; end if;
  update public.catalog set stock=stock-qty where id=product.id;
  insert into public.order_items(order_id,entry_id,title,unit_price,quantity,customisation,photo_path,design_snapshot)
  values(order_key,product.id,product.title,product.price,qty,coalesce(line->>'message',''),photo,snapshot);
  subtotal:=subtotal+product.price*qty;
 end loop;
 update public.orders set amount=subtotal where id=order_key;
 return order_key;
end $$;
