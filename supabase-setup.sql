-- ===== SUPABASE SETUP FOR PORTFOLIO =====
-- Run this once in your Supabase Dashboard -> SQL Editor

-- 1. Create key-value JSON store for portfolio data
create table if not exists public.portfolio_store (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_store enable row level security;

-- New installations only. Keep access closed until the owner migration is complete.
-- Existing deployments should follow auth-migration/README.md instead.
insert into storage.buckets(id,name,public)
values ('portfolio-files','portfolio-files',true)
on conflict (id) do nothing;
