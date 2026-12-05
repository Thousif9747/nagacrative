create table public.galleries(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique references public.requests,
 title text not null check(length(title) between 1 and 200),
 expires_at timestamptz not null,
 selection_limit integer not null check(selection_limit between 1 and 500),
 created_at timestamptz not null default now()
);
create table public.gallery_photos(
 id uuid primary key default gen_random_uuid(),
 gallery_id uuid not null references public.galleries,
 object_path text not null unique,
 caption text not null default '',
 created_at timestamptz not null default now()
);
create table public.gallery_selections(
 photo_id uuid primary key references public.gallery_photos,
 selected_at timestamptz not null default now()
);
alter table public.galleries enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.gallery_selections enable row level security;
grant select on public.galleries,public.gallery_photos,public.gallery_selections to authenticated;
grant insert on public.galleries,public.gallery_photos to authenticated;
create policy galleries_read on public.galleries for select to authenticated using(public.studio_owner() or (expires_at>now() and exists(select 1 from public.requests r where r.id=request_id and r.customer_id=auth.uid())));
create policy galleries_owner_insert on public.galleries for insert to authenticated with check(public.studio_owner() and exists(select 1 from public.requests r where r.id=request_id and r.division='photo'));
create policy gallery_photos_read on public.gallery_photos for select to authenticated using(exists(select 1 from public.galleries g where g.id=gallery_id));
create function public.studio_gallery_upload_exists(path text) returns boolean language sql stable security definer set search_path='' as $$
 select public.studio_owner() and exists(select 1 from storage.objects where bucket_id='private-galleries' and name=path)
$$;
revoke all on function public.studio_gallery_upload_exists(text) from public;
grant execute on function public.studio_gallery_upload_exists(text) to authenticated;
create policy gallery_photos_owner_insert on public.gallery_photos for insert to authenticated with check(public.studio_gallery_upload_exists(object_path));
create policy gallery_selections_read on public.gallery_selections for select to authenticated using(exists(select 1 from public.gallery_photos p where p.id=photo_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('private-galleries','private-galleries',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy gallery_objects_upload on storage.objects for insert to authenticated with check(bucket_id='private-galleries' and public.studio_owner());
create policy gallery_objects_read on storage.objects for select to authenticated using(bucket_id='private-galleries' and (public.studio_owner() or exists(select 1 from public.gallery_photos p where p.object_path=name)));
create function public.select_gallery_photo(photo_key uuid,selected boolean) returns void language plpgsql security definer set search_path='' as $$
declare gallery_key uuid; maximum integer;
begin
 select g.id,g.selection_limit into gallery_key,maximum from public.gallery_photos p join public.galleries g on g.id=p.gallery_id join public.requests r on r.id=g.request_id
 where p.id=photo_key and r.customer_id=auth.uid() and g.expires_at>now() for update of g;
 if not found then raise exception 'Gallery unavailable'; end if;
 if not selected then
  delete from public.gallery_selections where photo_id=photo_key;
 elsif not exists(select 1 from public.gallery_selections where photo_id=photo_key) then
  if (select count(*) from public.gallery_selections s join public.gallery_photos p on p.id=s.photo_id where p.gallery_id=gallery_key)>=maximum then raise exception 'Selection limit reached'; end if;
  insert into public.gallery_selections(photo_id) values(photo_key);
 end if;
end $$;
revoke all on function public.select_gallery_photo(uuid,boolean) from public;
grant execute on function public.select_gallery_photo(uuid,boolean) to authenticated;
