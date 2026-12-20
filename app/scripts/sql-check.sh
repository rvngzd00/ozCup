#!/bin/sh
set -eu
d=$(mktemp -d)
initdb -D "$d/db" -A trust > /dev/null
pg_ctl -D "$d/db" -o "-k $d -c listen_addresses='' -p 57194" -l "$d/log" start
trap 'pg_ctl -D "$d/db" stop; rm -rf "$d"' EXIT
psql -p 57194 -h "$d" -d postgres -v ON_ERROR_STOP=1 <<'SQL'
create role anon;
create role authenticated;
create schema storage;
create schema auth;
create function auth.jwt() returns jsonb language sql as $$select current_setting('oz.claims')::jsonb$$;
create table storage.buckets(id text,name text, public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text);
grant usage on schema auth to authenticated;
\i supabase/migrations/202612200001_catalog.sql
\i supabase/seed.sql
set role anon;
do $$begin
 if has_table_privilege('public.catalog','select') then raise exception 'anon';end if;
 if jsonb_array_length(public.storefront()->'data'->'products')<>9 then raise exception 'seed';end if;
end$$;
set role authenticated;
set oz.claims='{}';
do $$begin
 if exists(select from public.catalog) or public.save_catalog(1,'{}') then raise exception 'forbidden';end if;
end$$;
set oz.claims='{"app_metadata":{"oz_admin":true}}';
do $$begin
 if not public.save_catalog(1,(select jsonb_set(data,'{products,0,enabled}','false') from public.catalog)) then raise exception 'edit';end if;
 if public.save_catalog(1,'{}') then raise exception 'stale';end if;
 if jsonb_array_length(public.storefront()->'data'->'products')<>8 then raise exception 'filter';end if;
end$$;
SQL
