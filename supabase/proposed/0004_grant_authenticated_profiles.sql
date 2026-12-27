-- PROPOSED (NOT APPLIED, NOT in supabase/migrations/). Review, then run manually in the Supabase SQL Editor.
-- Why: 0001 enabled RLS on public.profiles with an admin_all policy (is_admin()) but granted table privileges only to
-- anon (column-level SELECT on id, published_data). As with contact_submissions (see 0003), the signed-in role has no
-- table-level privilege, so the Admin Profile module would get "permission denied" (42501) before RLS is evaluated.
-- Security model unchanged: admin_all still decides which rows may be touched; a signed-in non-admin sees/changes nothing.
-- anon is not touched. DELETE is intentionally NOT granted (profiles is a single permanent row, id = 1).

grant select, insert, update on public.profiles to authenticated;
