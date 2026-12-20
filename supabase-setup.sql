-- ===== SUPABASE SETUP FOR PORTFOLIO =====
-- Run this once in your Supabase Dashboard -> SQL Editor

-- 1. Create key-value JSON store for portfolio data
create table if not exists public.portfolio_store (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_store enable row level security;

-- Public read/write policies for the static portfolio & admin panel
drop policy if exists "Allow public read portfolio_store" on public.portfolio_store;
create policy "Allow public read portfolio_store"
  on public.portfolio_store
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert portfolio_store" on public.portfolio_store;
create policy "Allow public insert portfolio_store"
  on public.portfolio_store
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update portfolio_store" on public.portfolio_store;
create policy "Allow public update portfolio_store"
  on public.portfolio_store
  for update
  to anon, authenticated
  using (true)
  with check (true);

-- 2. Create public Storage bucket for Resume PDFs, Certificate PDFs, Blog & Profile images
insert into storage.buckets (id, name, public)
values ('portfolio-files', 'portfolio-files', true)
on conflict (id) do update set public = true;

-- Storage policies for portfolio-files bucket
drop policy if exists "Allow public read portfolio-files" on storage.objects;
create policy "Allow public read portfolio-files"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-files');

drop policy if exists "Allow public upload portfolio-files" on storage.objects;
create policy "Allow public upload portfolio-files"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'portfolio-files');

drop policy if exists "Allow public update portfolio-files" on storage.objects;
create policy "Allow public update portfolio-files"
  on storage.objects
  for update
  to anon, authenticated
  using (bucket_id = 'portfolio-files')
  with check (bucket_id = 'portfolio-files');

drop policy if exists "Allow public delete portfolio-files" on storage.objects;
create policy "Allow public delete portfolio-files"
  on storage.objects
  for delete
  to anon, authenticated
  using (bucket_id = 'portfolio-files');
