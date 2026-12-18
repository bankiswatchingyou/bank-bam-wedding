-- =====================================================================
--  Bank & Bam Wedding — Supabase schema
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to run more than once.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. RSVP table — the mobile number (Thai mobile, 0XXXXXXXXX) is the unique id
--    side:        'groom' (Bank's side) or 'bride' (Bam's side)
--    guest_group: which group they belong to. The keys must match
--                 guestGroups in assets/js/config.js:
--                 groom → rj, swu, work, wat, family, other
--                 bride → act, tu, wat, family, other
-- ---------------------------------------------------------------------
create table if not exists public.rsvps (
  mobile       text primary key
               check (mobile ~ '^0[689][0-9]{8}$'),
  name         text not null
               check (char_length(name) between 1 and 100),
  side         text not null check (side in ('groom', 'bride')),
  guest_group  text not null,
  attending    boolean not null,
  guest_count  smallint not null check (guest_count between 0 and 2),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint guest_count_matches_attending check (
    (attending and guest_count in (1, 2)) or (not attending and guest_count = 0)
  ),
  constraint guest_group_matches_side check (
    (side = 'groom' and guest_group in ('rj', 'swu', 'work', 'wat', 'family', 'other')) or
    (side = 'bride' and guest_group in ('act', 'tu', 'wat', 'family', 'other'))
  )
);

-- Guests never touch the table directly: they go through submit_rsvp().
alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon, authenticated;
grant select on public.rsvps to authenticated;   -- still filtered by the policy below

-- ---------------------------------------------------------------------
-- 2. Who may open admin.html
--    After running this file, add your own emails (see step 5 at the bottom).
-- ---------------------------------------------------------------------
create table if not exists public.wedding_admins (
  email text primary key
);
alter table public.wedding_admins enable row level security;
revoke all on public.wedding_admins from anon, authenticated;

create or replace function public.is_wedding_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wedding_admins
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke all on function public.is_wedding_admin() from public, anon;
grant execute on function public.is_wedding_admin() to authenticated;

drop policy if exists "Admins can read RSVPs" on public.rsvps;
create policy "Admins can read RSVPs"
  on public.rsvps for select
  to authenticated
  using (public.is_wedding_admin());

-- ---------------------------------------------------------------------
-- 3. The one function guests can call.
--    (The drop removes the older 4-argument version if you ran an earlier
--    copy of this file.)
--    Creates the RSVP, or updates it if the mobile number already exists.
--    Returns 'created' or 'updated'.
-- ---------------------------------------------------------------------
drop function if exists public.submit_rsvp(text, text, boolean, int);

create or replace function public.submit_rsvp(
  p_name        text,
  p_mobile      text,
  p_side        text,
  p_group       text,
  p_attending   boolean,
  p_guest_count int
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  -- Keep in sync with rsvpDeadline in assets/js/config.js
  v_deadline constant timestamptz := '2027-10-31 23:59:59+07';
  v_name     text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_mobile   text := regexp_replace(coalesce(p_mobile, ''), '[^0-9+]', '', 'g');
  v_count    int;
  v_inserted boolean;
begin
  if now() > v_deadline then
    raise exception 'RSVP_CLOSED';
  end if;

  -- Normalise +66 / 0066 / 66 → 0 (Thai local format)
  if v_mobile like '+66%' then
    v_mobile := '0' || substr(v_mobile, 4);
  elsif v_mobile like '0066%' then
    v_mobile := '0' || substr(v_mobile, 5);
  elsif v_mobile ~ '^66[0-9]{9}$' then
    v_mobile := '0' || substr(v_mobile, 3);
  end if;

  if v_mobile !~ '^0[689][0-9]{8}$' then
    raise exception 'INVALID_MOBILE';
  end if;
  if char_length(v_name) not between 1 and 100 then
    raise exception 'INVALID_NAME';
  end if;
  if not ((p_side = 'groom' and p_group in ('rj', 'swu', 'work', 'wat', 'family', 'other')) or
          (p_side = 'bride' and p_group in ('act', 'tu', 'wat', 'family', 'other'))) then
    raise exception 'INVALID_GROUP';
  end if;
  if p_attending is null then
    raise exception 'INVALID_ATTENDING';
  end if;
  if p_attending and (p_guest_count is null or p_guest_count not in (1, 2)) then
    raise exception 'INVALID_GUEST_COUNT';
  end if;

  v_count := case when p_attending then p_guest_count else 0 end;

  insert into public.rsvps as r (mobile, name, side, guest_group, attending, guest_count)
  values (v_mobile, v_name, p_side, p_group, p_attending, v_count)
  on conflict (mobile) do update
    set name        = excluded.name,
        side        = excluded.side,
        guest_group = excluded.guest_group,
        attending   = excluded.attending,
        guest_count = excluded.guest_count,
        updated_at  = now()
  returning (xmax = 0) into v_inserted;

  return case when v_inserted then 'created' else 'updated' end;
end;
$$;

revoke all on function public.submit_rsvp(text, text, text, text, boolean, int) from public;
grant execute on function public.submit_rsvp(text, text, text, text, boolean, int) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Handy queries for the SQL editor
-- ---------------------------------------------------------------------
-- select
--   sum(guest_count)                       as total_guests,
--   count(*) filter (where attending)      as attending_replies,
--   count(*) filter (where not attending)  as declined_replies,
--   count(*)                               as total_replies
-- from public.rsvps;
--
-- Guests coming per side and group:
-- select side, guest_group, sum(guest_count) as guests_coming, count(*) as replies
-- from public.rsvps
-- group by side, guest_group
-- order by side, guest_group;

-- ---------------------------------------------------------------------
-- 5. Give yourselves admin access (edit the emails, then run these lines).
--    The same emails must exist under Authentication → Users.
-- ---------------------------------------------------------------------
-- insert into public.wedding_admins (email) values
--   ('bank@example.com'),
--   ('bam@example.com')
-- on conflict do nothing;
