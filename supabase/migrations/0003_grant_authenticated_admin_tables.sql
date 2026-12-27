-- 0003: Table-level privileges for the signed-in role on admin-managed tables.
-- Why: 0001 revoked/granted privileges on contact_submissions only for anon, and never granted anything on
-- content_versions. Without a table-level grant, `authenticated` gets "permission denied" before RLS is even evaluated,
-- so the Admin dashboard cannot read contact submissions or publication history.
-- Security model is unchanged: the existing RLS policies still decide which ROWS are visible/writable.
--   contact_submissions: policy admin_all (is_admin()) governs select/update/delete; anon_insert governs inserts.
--   content_versions:    policy admin_read (is_admin()) governs select.
-- A signed-in non-admin therefore still sees 0 rows. anon, ai_provider_configs and function settings are NOT touched.

grant select, insert, update, delete on public.contact_submissions to authenticated;
grant select on public.content_versions to authenticated;
