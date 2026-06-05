-- This Week's Question — Initial Schema
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/thxcyvvllakizjyyldum/sql

-- ============================================================
-- TABLES
-- ============================================================

create extension if not exists "uuid-ossp";

create table if not exists public.questions (
  id            uuid primary key default uuid_generate_v4(),
  question_text text not null,
  option_a_label text not null,
  option_b_label text not null,
  is_active     boolean not null default false,
  week_label    text not null,
  created_at    timestamptz not null default now(),
  closed_at     timestamptz
);

create table if not exists public.votes (
  id          uuid primary key default uuid_generate_v4(),
  question_id uuid not null references public.questions(id) on delete cascade,
  choice      text not null check (choice in ('a', 'b')),
  created_at  timestamptz not null default now()
);

create table if not exists public.suggestions (
  id             uuid primary key default uuid_generate_v4(),
  question_text  text not null,
  option_a_label text not null,
  option_b_label text not null,
  submitter_name text,
  upvote_count   integer not null default 0,
  is_promoted    boolean not null default false,
  created_at     timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.questions  enable row level security;
alter table public.votes      enable row level security;
alter table public.suggestions enable row level security;

-- questions: public read, authenticated write
create policy "Public can read questions"
  on public.questions for select using (true);

create policy "Admins can insert questions"
  on public.questions for insert
  with check (auth.role() = 'authenticated');

create policy "Admins can update questions"
  on public.questions for update
  using (auth.role() = 'authenticated');

-- votes: public insert only; no individual-row reads for anon
create policy "Anyone can vote"
  on public.votes for insert with check (true);

create policy "Admins can read votes"
  on public.votes for select
  using (auth.role() = 'authenticated');

-- suggestions: public read + insert; admin can delete/update
create policy "Public can read suggestions"
  on public.suggestions for select using (true);

create policy "Anyone can submit suggestions"
  on public.suggestions for insert with check (true);

create policy "Admins can update suggestions"
  on public.suggestions for update
  using (auth.role() = 'authenticated');

create policy "Admins can delete suggestions"
  on public.suggestions for delete
  using (auth.role() = 'authenticated');

-- ============================================================
-- RPC FUNCTIONS
-- ============================================================

-- Returns aggregate vote counts for a question (no individual rows exposed)
create or replace function public.get_vote_counts(p_question_id uuid)
returns table(
  count_a bigint,
  count_b bigint,
  total   bigint
)
language sql
security definer
set search_path = public
as $$
  select
    count(*) filter (where choice = 'a') as count_a,
    count(*) filter (where choice = 'b') as count_b,
    count(*)                              as total
  from public.votes
  where question_id = p_question_id;
$$;

-- Safely increments upvote_count by 1; skips promoted suggestions
create or replace function public.increment_upvote(p_suggestion_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.suggestions
  set upvote_count = upvote_count + 1
  where id = p_suggestion_id
    and is_promoted = false;
$$;

-- Grant execute to anonymous and authenticated roles
grant execute on function public.get_vote_counts(uuid) to anon, authenticated;
grant execute on function public.increment_upvote(uuid) to anon, authenticated;
