begin;
create table public.catalog (
 id smallint primary key check (id=1),
 revision integer not null default 1,
 data jsonb not null check (jsonb_typeof(data->'products')='array' and jsonb_typeof(data->'site')='object')
);
alter table public.catalog enable row level security;
revoke all on public.catalog from public, anon, authenticated;
grant select, update on public.catalog to authenticated;
create policy owner_read on public.catalog for select to authenticated using ((select auth.jwt()->'app_metadata'->>'oz_admin')='true');
create policy owner_write on public.catalog for update to authenticated using ((select auth.jwt()->'app_metadata'->>'oz_admin')='true') with check ((select auth.jwt()->'app_metadata'->>'oz_admin')='true');
create function public.save_catalog(expected integer,payload jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update public.catalog set revision=revision+1,data=payload where id=1 and revision=expected;
 return found;
end $$;
revoke all on function public.save_catalog(integer,jsonb) from public,anon;
grant execute on function public.save_catalog(integer,jsonb) to authenticated;
create function public.storefront() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('data',jsonb_build_object('site',data->'site','products',
 coalesce((select jsonb_agg(p order by pos) from jsonb_array_elements(data->'products') with ordinality as items(p,pos) where p->>'enabled'='true'),'[]'::jsonb)))
 from public.catalog where id=1
$$;
revoke all on function public.storefront() from public;
grant execute on function public.storefront() to authenticated,anon;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('oz-media','oz-media',true,8388608,array['image/webp']);
create policy oz_media_owner on storage.objects for all to authenticated
 using (bucket_id='oz-media' and (select auth.jwt()->'app_metadata'->>'oz_admin')='true')
 with check (bucket_id='oz-media' and (select auth.jwt()->'app_metadata'->>'oz_admin')='true');
commit;
