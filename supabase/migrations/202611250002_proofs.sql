create table public.proofs(
 id uuid primary key default gen_random_uuid(),
 order_id uuid references public.orders,
 request_id uuid references public.requests,
 version integer not null check(version>0),
 object_path text not null unique,
 decision text not null default 'pending' check(decision in ('pending','approved','changes_requested')),
 note text not null default '',
 created_at timestamptz not null default now(),
 decided_at timestamptz,
 check(num_nonnulls(order_id,request_id)=1),
 unique(order_id,version),
 unique(request_id,version)
);
alter table public.proofs enable row level security;
grant select on public.proofs to authenticated;
create policy proofs_read on public.proofs for select to authenticated using(
 public.studio_owner() or
 exists(select 1 from public.orders o where o.id=order_id and o.customer_id=auth.uid()) or
 exists(select 1 from public.requests r where r.id=request_id and r.customer_id=auth.uid())
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('design-proofs','design-proofs',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy proofs_upload on storage.objects for insert to authenticated with check(bucket_id='design-proofs' and public.studio_owner());
create policy proofs_download on storage.objects for select to authenticated using(
 bucket_id='design-proofs' and (public.studio_owner() or exists(select 1 from public.proofs p where p.object_path=name))
);
create function public.publish_proof(record_id uuid,record_type text,path text) returns void language plpgsql security definer set search_path='' as $$
declare order_key uuid; request_key uuid; next_version integer;
begin
 if not public.studio_owner() then raise exception 'Owner access required'; end if;
 if record_type='order' then
  select id into order_key from public.orders where id=record_id and status in ('placed','processing') for update;
 elsif record_type='request' then
  select id into request_key from public.requests where id=record_id and division='design' and status in ('in_review','confirmed') for update;
 end if;
 if num_nonnulls(order_key,request_key)<>1 or not exists(select 1 from storage.objects where bucket_id='design-proofs' and name=path) then raise exception 'Invalid proof'; end if;
 select coalesce(max(version),0)+1 into next_version from public.proofs where order_id=order_key or request_id=request_key;
 insert into public.proofs(order_id,request_id,version,object_path) values(order_key,request_key,next_version,path);
end $$;
create function public.decide_proof(proof_id uuid,decision_value text,decision_note text) returns void language plpgsql security definer set search_path='' as $$
declare p public.proofs%rowtype; uid uuid:=auth.uid();
begin
 if uid is null or decision_value is null or decision_value not in ('approved','changes_requested') or decision_note is null or length(decision_note)>1000 then raise exception 'Invalid decision'; end if;
 select * into p from public.proofs x where x.id=proof_id;
 if not found then raise exception 'Proof unavailable'; end if;
 if p.order_id is not null then
  perform 1 from public.orders where id=p.order_id and customer_id=uid and status in ('placed','processing') for update;
 else
  perform 1 from public.requests where id=p.request_id and customer_id=uid and status in ('in_review','confirmed') for update;
 end if;
 if not found or exists(select 1 from public.proofs newer where (newer.order_id=p.order_id or newer.request_id=p.request_id) and newer.version>p.version) then raise exception 'Proof unavailable'; end if;
 update public.proofs set decision=decision_value,note=decision_note,decided_at=now() where id=p.id and decision='pending';
 if not found then raise exception 'Proof already decided'; end if;
end $$;
revoke all on function public.publish_proof(uuid,text,text),public.decide_proof(uuid,text,text) from public;
grant execute on function public.publish_proof(uuid,text,text),public.decide_proof(uuid,text,text) to authenticated;

create function public.check_proof_gate() returns trigger language plpgsql security definer set search_path='' as $$
declare latest text;
begin
 if TG_TABLE_NAME='orders' and new.status in ('processing','ready') and new.status<>old.status then
  select decision into latest from public.proofs where order_id=new.id order by version desc limit 1;
  if (latest is not null or exists(select 1 from public.order_items where order_id=new.id and (photo_path is not null or customisation<>''))) and latest is distinct from 'approved' then
   raise exception 'Customer approval is required';
  end if;
 elsif TG_TABLE_NAME='requests' and new.status='completed' and new.status<>old.status then
  if new.division='design' then
   select decision into latest from public.proofs where request_id=new.id order by version desc limit 1;
   if latest is distinct from 'approved' then raise exception 'Customer approval is required'; end if;
  end if;
 end if;
 return new;
end $$;
create trigger order_proof_gate before update of status on public.orders for each row execute function public.check_proof_gate();
create trigger request_proof_gate before update of status on public.requests for each row execute function public.check_proof_gate();
