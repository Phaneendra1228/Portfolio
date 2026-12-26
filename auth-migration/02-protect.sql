-- Stage 2. Run after checking the new sign-in. All changes commit together.
begin;
do $check$
begin
 if not exists (select 1 from portfolio_private.owner o join auth.users u on u.id=o.user_id
   where o.verified_at > now()-interval '30 minutes' and u.email_confirmed_at is not null and u.deleted_at is null)
 then raise exception 'Sign in with the verified portfolio owner within 30 minutes of cutover'; end if;
 if not exists (select 1 from storage.buckets where id='portfolio-files' and public)
 then raise exception 'Check portfolio bucket configuration'; end if;
end $check$;
create or replace function public.portfolio_is_owner() returns boolean
language sql stable security definer set search_path='' as $fn$
  select exists(select 1 from portfolio_private.owner o join auth.users u on u.id=o.user_id
    where o.user_id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null);
$fn$;
revoke all on function public.portfolio_is_owner() from public;
grant execute on function public.portfolio_is_owner() to anon, authenticated;

alter table public.portfolio_store enable row level security;
drop policy if exists "Allow public read portfolio_store" on public.portfolio_store;
drop policy if exists "Allow public insert portfolio_store" on public.portfolio_store;
drop policy if exists "Allow public update portfolio_store" on public.portfolio_store;
-- Cap other grants too. Public readers only see the published content keys.
create policy portfolio_read_limit on public.portfolio_store as restrictive for select to anon, authenticated
 using ((select public.portfolio_is_owner()) or key in (
 'profile_data','projects_data','education_data','certs_data','blogs_data','resume_data',
 'portfolio_intro','portfolio_leadership','portfolio_awards','portfolio_skills','portfolio_feed',
 'portfolio_moments','portfolio_building','portfolio_hiring','portfolio_contact','portfolio_navigation'));
create policy portfolio_read on public.portfolio_store for select to anon,authenticated using (true);
create policy portfolio_edit on public.portfolio_store for all to authenticated
 using ((select public.portfolio_is_owner())) with check ((select public.portfolio_is_owner()));
create policy portfolio_insert_limit on public.portfolio_store as restrictive for insert to anon, authenticated
 with check ((select public.portfolio_is_owner()));
create policy portfolio_update_limit on public.portfolio_store as restrictive for update to anon, authenticated
 using ((select public.portfolio_is_owner())) with check ((select public.portfolio_is_owner()));
create policy portfolio_delete_limit on public.portfolio_store as restrictive for delete to anon, authenticated
 using ((select public.portfolio_is_owner()));

drop policy if exists "Allow public read portfolio-files" on storage.objects;
drop policy if exists "Allow public upload portfolio-files" on storage.objects;
drop policy if exists "Allow public update portfolio-files" on storage.objects;
drop policy if exists "Allow public delete portfolio-files" on storage.objects;
create policy portfolio_files_limit on storage.objects as restrictive for all to anon,authenticated
 using (bucket_id <> 'portfolio-files' or (select public.portfolio_is_owner()))
 with check (bucket_id <> 'portfolio-files' or (select public.portfolio_is_owner()));
create policy portfolio_files_manage on storage.objects for all to authenticated
 using (bucket_id='portfolio-files' and (select public.portfolio_is_owner()))
 with check (bucket_id='portfolio-files' and (select public.portfolio_is_owner()));

-- Visitors may increment counters only. No arbitrary JSON input or private reads.
create or replace function public.portfolio_visit(first_visit boolean, country_name text)
returns void language plpgsql security definer set search_path='' as $fn$
declare stats jsonb; countries jsonb;
begin
 insert into public.portfolio_store(key,value) values ('analytics','{}') on conflict(key) do nothing;
 select value into stats from public.portfolio_store where key='analytics' for update;
 stats := jsonb_set(stats,'{views}',to_jsonb(coalesce((stats->>'views')::bigint,0)+1));
 if first_visit then
   stats := jsonb_set(stats,'{visitors}',to_jsonb(coalesce((stats->>'visitors')::bigint,0)+1));
   if country_name ~ '^[A-Za-z .()-]{1,64}$' then
     countries:=coalesce(stats->'countries','{}'::jsonb);
     countries:=jsonb_set(countries,array[country_name],to_jsonb(coalesce((countries->>country_name)::bigint,0)+1));
     stats:=jsonb_set(stats,'{countries}',countries);
   end if;
 end if;
 update public.portfolio_store set value=stats,updated_at=now() where key='analytics';
end $fn$;
revoke all on function public.portfolio_visit(boolean,text) from public;
grant execute on function public.portfolio_visit(boolean,text) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
