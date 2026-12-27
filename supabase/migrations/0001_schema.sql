-- ===== Admin authorization =====
create table public.admin_users (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz default now());
alter table public.admin_users enable row level security;  -- no policies: unreachable from clients
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public; grant execute on function public.is_admin() to authenticated;

create or replace function public.touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;

-- ===== Content tables with separated draft/published snapshots =====
do $$
declare t text;
begin
  foreach t in array array['skills','projects','businesses','ventures','experiments','creative_works','timeline_entries'] loop
    execute format($f$
      create table public.%1$I (
        id uuid primary key default gen_random_uuid(),
        slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
        status text not null default 'draft' check (status in ('draft','published','unpublished','archived')),
        visibility text not null default 'public' check (visibility in ('public','private')),
        draft_data jsonb not null default '{}',
        published_data jsonb,
        sort_order int not null default 0,
        is_featured boolean not null default false,
        version int not null default 0,
        published_at timestamptz,
        created_by uuid default auth.uid() references auth.users(id),
        updated_by uuid references auth.users(id),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );
      create index on public.%1$I (status, visibility, sort_order);
      create trigger touch before update on public.%1$I for each row execute function public.touch();
      alter table public.%1$I enable row level security;
      create policy admin_all on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin());
      create policy public_read on public.%1$I for select to anon, authenticated using (status = 'published' and visibility = 'public');
      -- Column-level privileges: anon can NEVER read draft_data, even on published rows.
      revoke all on public.%1$I from anon, authenticated;
      grant select (id, slug, published_data, is_featured, sort_order, published_at, version, status, visibility) on public.%1$I to anon;
      grant select, insert, update, delete on public.%1$I to authenticated; -- gated by admin_all policy
    $f$, t);
  end loop;
end $$;

-- ===== Version history =====
create table public.content_versions (
  id bigint generated always as identity primary key, table_name text not null, record_id uuid not null,
  version int not null, snapshot jsonb not null, published_by uuid references auth.users(id), published_at timestamptz default now(),
  unique (table_name, record_id, version));
alter table public.content_versions enable row level security;
create policy admin_read on public.content_versions for select to authenticated using (public.is_admin());

-- ===== Publish / unpublish (trusted, transactional, admin-only) =====
create or replace function public.publish_content(_table text, _id uuid) returns void language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if _table <> all (array['skills','projects','businesses','ventures','experiments','creative_works','timeline_entries']) then raise exception 'invalid table'; end if;
  execute format('update public.%I set published_data = draft_data, status = ''published'', published_at = now(), version = version + 1 where id = $1 returning version', _table) into v using _id;
  if v is null then raise exception 'record not found'; end if;
  execute format('insert into public.content_versions(table_name, record_id, version, snapshot, published_by) select %L, id, version, published_data, auth.uid() from public.%I where id = $1', _table, _table) using _id;
end $$;
create or replace function public.unpublish_content(_table text, _id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if _table <> all (array['skills','projects','businesses','ventures','experiments','creative_works','timeline_entries']) then raise exception 'invalid table'; end if;
  execute format('update public.%I set status = ''unpublished'' where id = $1', _table) using _id;
end $$;
revoke all on function public.publish_content(text, uuid), public.unpublish_content(text, uuid) from public, anon;
grant execute on function public.publish_content(text, uuid), public.unpublish_content(text, uuid) to authenticated;

-- ===== Singleton-ish tables: profiles, site_settings, navigation =====
create table public.profiles (id int primary key default 1 check (id = 1), draft_data jsonb not null default '{}', published_data jsonb, version int default 0, published_at timestamptz, updated_at timestamptz default now(), updated_by uuid);
create table public.site_settings (key text primary key, draft_value jsonb, published_value jsonb, updated_at timestamptz default now());
create table public.navigation_items (id uuid primary key default gen_random_uuid(), label_en text not null, label_bn text, href text not null, is_external boolean default false, is_visible boolean default false, sort_order int default 0);
create table public.media_assets (id uuid primary key default gen_random_uuid(), bucket text not null check (bucket in ('public-media','private-media')), path text not null, mime text, size_bytes int, alt_en text, alt_bn text, created_by uuid default auth.uid(), created_at timestamptz default now(), unique (bucket, path));
do $$ declare t text; begin
  foreach t in array array['profiles','site_settings','navigation_items','media_assets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;
-- Public reads: only published columns
create policy public_read on public.profiles for select to anon using (published_data is not null);
create policy public_read on public.site_settings for select to anon using (published_value is not null);
create policy public_read on public.navigation_items for select to anon using (is_visible);
revoke all on public.profiles, public.site_settings from anon;
grant select (id, published_data) on public.profiles to anon;
grant select (key, published_value) on public.site_settings to anon;
grant select on public.navigation_items to anon;

-- ===== Contact submissions: anyone may insert, only admin may read =====
create table public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 5000),
  is_read boolean not null default false, is_archived boolean not null default false, created_at timestamptz not null default now());
alter table public.contact_submissions enable row level security;
create policy anon_insert on public.contact_submissions for insert to anon, authenticated with check (is_read = false and is_archived = false);
create policy admin_all on public.contact_submissions for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.contact_submissions from anon; grant insert (name, email, subject, message) on public.contact_submissions to anon;
-- Basic rate limit: max 5 submissions / 10 min globally per email
create or replace function public.contact_rate_limit() returns trigger language plpgsql as $$
begin if (select count(*) from public.contact_submissions where email = new.email and created_at > now() - interval '10 minutes') >= 5 then raise exception 'rate limit'; end if; return new; end $$;
create trigger rate_limit before insert on public.contact_submissions for each row execute function public.contact_rate_limit();

-- ===== AI provider configs: PRIVATE. No client policies at all; only Edge Functions (service role) touch it. =====
create table public.ai_provider_configs (
  id uuid primary key default gen_random_uuid(),
  name text not null, provider_type text not null check (provider_type in ('openai_compatible','anthropic','gemini')),
  base_url text not null, model text not null, api_version text, org_id text, extra_params jsonb default '{}',
  key_cipher text not null, key_last4 text not null,   -- AES-GCM ciphertext; encryption secret lives only in Edge Function secrets
  is_active boolean not null default false, status text not null default 'untested', last_tested_at timestamptz, last_error text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create unique index one_active_provider on public.ai_provider_configs (is_active) where is_active;
alter table public.ai_provider_configs enable row level security;
revoke all on public.ai_provider_configs from anon, authenticated;

-- ===== Storage =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('public-media','public-media',true, 5242880, array['image/jpeg','image/png','image/webp','image/svg+xml']),
 ('private-media','private-media',false, 10485760, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;
create policy "admin write public-media" on storage.objects for all to authenticated using (bucket_id in ('public-media','private-media') and public.is_admin()) with check (bucket_id in ('public-media','private-media') and public.is_admin());
