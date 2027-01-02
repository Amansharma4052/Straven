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
