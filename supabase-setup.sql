-- STRAVEN members table for the Join form.
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query).
-- Uses only the publishable/anon key on the client — never a secret or
-- service_role key.

create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  college    text not null check (char_length(btrim(college)) between 1 and 150),
  state      text not null check (char_length(btrim(state)) between 1 and 100),
  created_at timestamptz not null default now()
);

-- Row Level Security: anon can only INSERT (no select/update/delete).
alter table public.members enable row level security;

grant insert on public.members to anon;

drop policy if exists "anon can insert members" on public.members;

create policy "anon can insert members"
  on public.members
  for insert
  to anon
  with check (true);
