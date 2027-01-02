-- STRAVEN — Supabase setup for registration form members
-- Run this once in the Supabase SQL Editor (project: dyxkbssajzvzhsiwfxuc).
-- The website only ever INSERTs with the publishable (anon) key.
-- No select/update/delete is granted to anon, and RLS blocks everything else.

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

-- Row Level Security: on, with insert-only access for anon.
alter table public.members enable row level security;

revoke all on public.members from anon;
grant insert on public.members to anon;

drop policy if exists "anon insert members" on public.members;
create policy "anon insert members"
  on public.members
  for insert
  to anon
  with check (true);

-- Returning-student lookup: the website calls this with the email typed
-- in the form. If that email already registered (even on another
-- device), it returns only that student's name + state so the site can
-- show their original registration instead of a fresh Join form.
-- The table itself stays insert-only for anon — no direct select.
create or replace function public.get_member_by_email(p_email text)
returns table (name text, state text)
language sql
security definer
set search_path = ''
as $$
  select m.name, m.state
  from public.members m
  where lower(m.email) = lower(trim(p_email))
  limit 1;
$$;

revoke all on function public.get_member_by_email(text) from public;
grant execute on function public.get_member_by_email(text) to anon;
