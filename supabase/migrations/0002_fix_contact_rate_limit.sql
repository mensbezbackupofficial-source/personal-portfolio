-- 0002: Fix anonymous contact submissions failing on the rate-limit trigger.
-- Cause: public.contact_rate_limit() ran as the inserting role (anon), which has INSERT-only
-- column grants and no SELECT on public.contact_submissions, so its internal SELECT raised
-- "permission denied". Fix: run the function as its (trusted) owner. anon still gets NO SELECT.
-- Behavior preserved: reject when 5 or more rows already exist for the same email in the last 10 minutes.

create or replace function public.contact_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if (
    select count(*)
    from public.contact_submissions
    where email = new.email
      and created_at > pg_catalog.now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'rate limit';
  end if;
  return new;
end
$$;

-- Owner must be a trusted role that owns the table (so it can SELECT regardless of anon's grants).
-- When run from the Supabase SQL Editor this is already "postgres"; stated explicitly for safety.
alter function public.contact_rate_limit() owner to postgres;

-- Trigger functions are never called directly; EXECUTE is checked when the trigger is created
-- (already done), not each time it fires, so the trigger keeps working after this revoke.
revoke all on function public.contact_rate_limit() from public, anon, authenticated;

-- Intentionally NOT touched: RLS policies, table grants (anon keeps INSERT on name,email,subject,message only),
-- and the existing "rate_limit" trigger, which continues to point at this function.
