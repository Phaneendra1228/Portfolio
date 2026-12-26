-- Stage 1. Only after confirming the owner in Auth > Users and backing up the database.
-- Replace the one placeholder with the verified owner's UUID. No passwords here.
begin;
create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
create table if not exists portfolio_private.owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique,
  verified_at timestamptz
);
alter table portfolio_private.owner enable row level security;
revoke all on portfolio_private.owner from public, anon, authenticated;
do $setup$
declare candidate uuid := 'REPLACE_WITH_OWNER_UUID';
begin
  if not exists (select 1 from auth.users where id=candidate and email_confirmed_at is not null and deleted_at is null)
  then raise exception 'Owner must have a verified Supabase email'; end if;
  if exists (select 1 from portfolio_private.owner where user_id<>candidate)
  then raise exception 'A different owner is already configured'; end if;
  insert into portfolio_private.owner (user_id) values (candidate)
    on conflict (singleton) do update set verified_at=null;
end $setup$;

create or replace function public.portfolio_verify_owner()
returns boolean language plpgsql security definer set search_path='' as $fn$
begin
  update portfolio_private.owner set verified_at=now()
    where user_id=auth.uid() and exists (
      select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
    );
  return found;
end $fn$;
revoke all on function public.portfolio_verify_owner() from public, anon;
grant execute on function public.portfolio_verify_owner() to authenticated;
notify pgrst, 'reload schema';
commit;
