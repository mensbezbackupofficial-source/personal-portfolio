-- PROPOSED (NOT APPLIED, NOT in supabase/migrations/). Review, then run once, manually, in the Supabase SQL Editor.
-- Extends the EXISTING infrastructure from 0001 (buckets public-media / private-media, table media_assets, storage policy
-- "admin write public-media") instead of creating parallel structures. Does not alter any applied migration.
--
--  1. Buckets were limited to 5/10 MB and a few image/video MIME types -> any type up to 50 MB (the Supabase Free per-file cap).
--     Type safety moves to a restrictive policy (blocked executable/script extensions) + client-side signature checks.
--  2. media_assets only had bucket/path/mime/size/alt -> add title, description, tags, folder, category, status (archive),
--     dimensions, duration, sha256 (duplicate detection) and thumbnail path.
--  3. media_folders (collections) and media_settings (configurable size/quota limits).
--  4. media_references(): checked before permanent deletion so assets used by draft OR published content cannot be removed.
--  5. media_stats(): storage usage overview.
--  6. authenticated needs table privileges (same situation as 0003/0004); RLS (is_admin()) still gates every row.
-- Visibility model: public-media = public portfolio assets with stable public URLs; private-media = private files served only
-- through short-lived signed URLs. Visibility is chosen at upload time (bucket = visibility).

-- 1) Buckets
update storage.buckets set file_size_limit = 52428800, allowed_mime_types = null where id in ('public-media', 'private-media');

-- 2) Server-side block list for dangerous extensions (holds even if the frontend is bypassed)
create policy "media blocks dangerous extensions" on storage.objects as restrictive for all to authenticated
  using (true)
  with check (
    bucket_id not in ('public-media', 'private-media')
    or lower(storage.extension(name)) <> all (array[
      'exe','dll','bat','cmd','com','scr','msi','msp','sh','bash','zsh','ps1','psm1','vbs','vbe','js','jse','mjs','cjs','wsf','wsh',
      'jar','apk','ipa','app','dmg','pkg','deb','rpm','lnk','reg','hta','cpl','html','htm','xhtml','xht','php','phtml','asp','aspx',
      'jsp','cgi','pl','py','rb','swf','svgz'])
  );

-- 3) Folders / collections
create table public.media_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now());

-- 4) Extend media_assets
alter table public.media_assets
  add column title text check (char_length(title) <= 200),
  add column description text check (char_length(description) <= 2000),
  add column tags text[] not null default '{}' check (coalesce(array_length(tags, 1), 0) <= 30),
  add column folder_id uuid references public.media_folders(id) on delete set null,
  add column category text not null default 'other' check (category in ('images','video','audio','documents','design','web','other')),
  add column original_name text,
  add column ext text,
  add column status text not null default 'active' check (status in ('active','archived')),
  add column width int, add column height int, add column duration_seconds numeric,
  add column sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  add column thumb_path text,
  add column archived_at timestamptz,
  add column updated_at timestamptz not null default now(),
  add column updated_by uuid references auth.users(id);
create index media_assets_list_idx on public.media_assets (status, category, created_at desc);
create index media_assets_sha_idx on public.media_assets (sha256);
create index media_assets_folder_idx on public.media_assets (folder_id);
create index media_assets_tags_idx on public.media_assets using gin (tags);
create trigger touch before update on public.media_assets for each row execute function public.touch();

-- 5) Settings (single row)
create table public.media_settings (
  id int primary key default 1 check (id = 1),
  limits_mb jsonb not null default '{"images":25,"video":50,"audio":50,"documents":50,"design":50,"web":10,"other":25}',
  quota_mb int not null default 1024 check (quota_mb > 0),   -- informational; Supabase enforces the real plan quota
  extra_extensions text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id));
insert into public.media_settings (id) values (1) on conflict do nothing;

-- 6) RLS + privileges (admin only; anon gets nothing)
alter table public.media_folders enable row level security;
alter table public.media_settings enable row level security;
create policy admin_all on public.media_folders  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.media_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.media_assets, public.media_folders, public.media_settings from anon;
grant select, insert, update, delete on public.media_assets, public.media_folders to authenticated;
grant select, insert, update on public.media_settings to authenticated;

-- 7) Reference check: where is this asset used (draft or published)?
create or replace function public.media_references(_asset uuid)
returns table (source text, record text, state text)
language plpgsql security definer set search_path = pg_catalog as $$
declare a record; t text; needles text[];
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select m.path, m.id::text as idt into a from public.media_assets m where m.id = _asset;
  if not found then return; end if;
  needles := array[a.path, a.idt];   -- public URLs contain the path; the picker also stores the asset id
  foreach t in array array['projects','businesses','ventures','experiments','creative_works','timeline_entries','skills'] loop
    return query execute format('select %L::text, slug::text, %L::text from public.%I where exists (select 1 from unnest($1) n where strpos(draft_data::text, n) > 0)', t, 'draft', t) using needles;
    return query execute format('select %L::text, slug::text, %L::text from public.%I where published_data is not null and exists (select 1 from unnest($1) n where strpos(published_data::text, n) > 0)', t, 'published', t) using needles;
  end loop;
  return query select 'profiles'::text, 'profile'::text, 'draft'::text from public.profiles p where exists (select 1 from unnest(needles) n where strpos(p.draft_data::text, n) > 0);
  return query select 'profiles'::text, 'profile'::text, 'published'::text from public.profiles p where p.published_data is not null and exists (select 1 from unnest(needles) n where strpos(p.published_data::text, n) > 0);
  return query select 'site_settings'::text, s.key::text, 'draft'::text from public.site_settings s where exists (select 1 from unnest(needles) n where strpos(coalesce(s.draft_value::text, ''), n) > 0);
  return query select 'site_settings'::text, s.key::text, 'published'::text from public.site_settings s where exists (select 1 from unnest(needles) n where strpos(coalesce(s.published_value::text, ''), n) > 0);
end $$;

-- 8) Usage statistics
create or replace function public.media_stats()
returns table (category text, bucket text, status text, files bigint, bytes bigint)
language plpgsql security definer set search_path = pg_catalog as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select m.category, m.bucket, m.status, count(*), coalesce(sum(m.size_bytes), 0)::bigint from public.media_assets m group by 1, 2, 3;
end $$;

revoke all on function public.media_references(uuid), public.media_stats() from public, anon;
grant execute on function public.media_references(uuid), public.media_stats() to authenticated;

-- ===== Verification queries (run after applying) =====
-- select id, public, file_size_limit, allowed_mime_types from storage.buckets where id in ('public-media','private-media');   -- 52428800 / null
-- select policyname, permissive, cmd from pg_policies where schemaname='storage' and tablename='objects';                      -- includes the RESTRICTIVE policy
-- select has_table_privilege('authenticated','public.media_assets','SELECT') as auth_sel, has_table_privilege('anon','public.media_assets','SELECT') as anon_sel;   -- true,false
-- select column_name from information_schema.columns where table_schema='public' and table_name='media_assets' order by ordinal_position;
-- select * from public.media_settings;                                                                                         -- 1 row with defaults
