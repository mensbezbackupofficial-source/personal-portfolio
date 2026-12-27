# Niloy Dewan — Portfolio + AI-assisted Admin CMS
Stage 1: scaffold, public frontend, DB schema/RLS, provider-config Edge Functions.
## Run
`npm install && cp .env.example .env && npm run dev` (works without Supabase; shows dev placeholders).
## Supabase setup (needed from Stage 2 onward)
1. Create a project; in Auth settings **disable sign-ups**; create your user manually.
2. Run `supabase/migrations/0001_schema.sql`, then `supabase/seed.sql` (SQL editor or `supabase db push`).
3. `insert into public.admin_users(user_id) select id from auth.users where email = 'YOU@EMAIL';`
4. `supabase secrets set AI_KEY_ENCRYPTION_SECRET=$(openssl rand -base64 48)` then `supabase functions deploy ai-provider-config ai-provider-test`.
5. Put URL + anon key in `.env` and in GitHub repo secrets `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; enable Pages → "GitHub Actions".
Never commit the service-role key or AI keys.
