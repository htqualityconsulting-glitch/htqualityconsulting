begin;
create table if not exists public.ht_profile (
 id integer primary key check(id=1),
 years integer not null check(years between 1 and 99),
 plus boolean not null,
 staff integer not null check(staff between 1 and 999999),
 sites integer not null check(sites between 1 and 9999),
 revision integer not null default 1
);
alter table public.ht_profile enable row level security;
revoke all on public.ht_profile from public, anon, authenticated;
grant select, update on public.ht_profile to service_role;
insert into public.ht_profile(id,years,plus,staff,sites) values(1,17,true,55,3) on conflict(id) do nothing;
commit;
