-- STRAVEN — Supabase setup for registration form members + ID cards
-- Run this once in the Supabase SQL Editor (project: dyxkbssajzvzhsiwfxuc).
-- Safe to run again: every step is idempotent, existing rows are kept,
-- and rows that have no member_no yet get one assigned here.
--
-- How the website saves a student now:
--   * It calls register_member(...) (security definer). That function
--     inserts the row and returns ONLY the new member_no, which the
--     site turns into the card ID (STR-2027-0001, ...). The anon key
--     gets NO direct read or insert on the table any more.
--   * If the email is already registered, register_member returns
--     NULL and inserts nothing. The site then just says
--     "Already registered. Log in to see your card" — it never sees
--     or reveals the existing student's name/state/anything else.
--   * The old get_member_by_email() lookup is dropped by this file.

create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name)   between 1 and 80),
  email      text not null unique check (char_length(email)  between 1 and 254),
  college    text not null check (char_length(college) between 1 and 150),
  course     text not null check (char_length(course)  between 1 and 50),
  year       text not null check (char_length(year)    between 1 and 20),
  state      text not null check (char_length(state)   between 1 and 80),
  source     text not null check (char_length(source)  between 1 and 50),
  created_at timestamptz not null default now()
);

-- member_no: auto-incrementing number used for the STRAVEN ID card
-- (STR-2027-0001, STR-2027-0002, ...). Backfills existing rows first,
-- then locks the column to NOT NULL with the sequence as its default.
create sequence if not exists public.members_member_no_seq;

alter table public.members add column if not exists member_no bigint;

update public.members m
set member_no = s.next_no
from (
  select id, nextval('public.members_member_no_seq') as next_no
  from public.members
  where member_no is null
  order by created_at, email
) s
where m.id = s.id;

alter table public.members
  alter column member_no set default nextval('public.members_member_no_seq');
alter table public.members alter column member_no set not null;
alter sequence public.members_member_no_seq owned by public.members.member_no;

create unique index if not exists members_member_no_key
  on public.members (member_no);

-- Row Level Security: on. Anon gets nothing on the table itself —
-- no select, no insert, no update, no delete. The only way in is the
-- register_member() function below, which runs as its owner and
-- returns just the new member_no.
alter table public.members enable row level security;

revoke all on public.members from anon;
drop policy if exists "anon insert members" on public.members;

-- register_member: validates the fields (same limits as the form),
-- stores the email lower-cased/trimmed so duplicates cannot slip
-- through in a different case, inserts the member and returns only
-- the new member_no. Returns NULL when the email already exists.
create or replace function public.register_member(
  p_name    text,
  p_email   text,
  p_college text,
  p_course  text,
  p_year    text,
  p_state   text,
  p_source  text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name    text := trim(p_name);
  v_email   text := lower(trim(p_email));
  v_college text := trim(p_college);
  v_course  text := trim(p_course);
  v_year    text := trim(p_year);
  v_state   text := trim(p_state);
  v_source  text := trim(p_source);
  v_member_no bigint;
begin
  if v_name is null or char_length(v_name) not between 1 and 80 then
    raise exception 'invalid name';
  end if;
  if v_email is null or char_length(v_email) not between 1 and 254
     or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email';
  end if;
  if v_college is null or char_length(v_college) not between 1 and 150 then
    raise exception 'invalid college';
  end if;
  if v_course is null or char_length(v_course) not between 1 and 50 then
    raise exception 'invalid course';
  end if;
  if v_year is null or char_length(v_year) not between 1 and 20 then
    raise exception 'invalid year';
  end if;
  if v_state is null or char_length(v_state) not between 1 and 80 then
    raise exception 'invalid state';
  end if;
  if v_source is null or char_length(v_source) not between 1 and 50 then
    raise exception 'invalid source';
  end if;

  -- Already registered: insert nothing, reveal nothing.
  if exists (
    select 1 from public.members m where lower(m.email) = v_email
  ) then
    return null;
  end if;

  insert into public.members (name, email, college, course, "year", state, source)
  values (v_name, v_email, v_college, v_course, v_year, v_state, v_source)
  returning member_no into v_member_no;

  return v_member_no;
exception
  when unique_violation then
    -- Lost a race with the same email: still just "already registered".
    return null;
end;
$$;

revoke all on function public.register_member(text, text, text, text, text, text, text) from public;
grant execute on function public.register_member(text, text, text, text, text, text, text) to anon;

-- The website no longer looks students up by email, and this function
-- must not stay available: anyone could have used it to harvest
-- names/states. Drop it (no-op if it does not exist).
drop function if exists public.get_member_by_email(text);
