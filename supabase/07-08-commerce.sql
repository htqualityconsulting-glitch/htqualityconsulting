-- HTQC V7 and V8. Apply after V6.
begin;
create table if not exists public.ht_assets(
 id uuid primary key default gen_random_uuid(), filename text not null, content text not null, created_at timestamptz default now()
);
create table if not exists public.ht_products(
 id uuid primary key default gen_random_uuid(), category text not null check(category in ('SOP','CAPA','OOS','Excel','Academy')),
 title text not null, summary text not null, price integer not null default 0 check(price>=0),
 visibility text not null default 'draft' check(visibility in ('draft','preview','live')),
 asset uuid references public.ht_assets, lessons jsonb not null default '[]', revision integer not null default 1,
 created_at timestamptz default now()
);
create table if not exists public.ht_orders(
 id uuid primary key default gen_random_uuid(), buyer uuid not null, email text not null,
 product uuid not null references public.ht_products, snapshot jsonb not null, amount integer not null,
 state text not null check(state in ('pending','active','cancelled','revoked')), created_at timestamptz not null default now(),
 activated_at timestamptz, completed integer not null default 0, finished_at timestamptz
);
create unique index if not exists ht_one_purchase on public.ht_orders(buyer,product) where state in ('active','pending');
create table if not exists public.ht_checkout(id integer primary key check(id=1),instructions text not null default '');
insert into public.ht_checkout(id) values(1) on conflict do nothing;
alter table public.ht_checkout enable row level security;
alter table public.ht_orders enable row level security;
alter table public.ht_products enable row level security;
alter table public.ht_assets enable row level security;
revoke all on public.ht_checkout,public.ht_orders,public.ht_products,public.ht_assets from public,anon,authenticated;
grant select,insert,update on public.ht_checkout,public.ht_orders,public.ht_products,public.ht_assets to service_role;

create or replace function public.ht_purchase(uid uuid,addr text,pid uuid,rev integer)
returns uuid language plpgsql security invoker set search_path='' as $$
declare p public.ht_products; oid uuid;
begin
 perform pg_advisory_xact_lock(hashtext(uid::text));
 select id into oid from public.ht_orders where buyer=uid and product=pid and state in ('active','pending');
 if found then return oid;end if;
 select * into p from public.ht_products where id=pid and revision=rev and visibility='live' for share;
 if not found or (p.price>0 and not exists(select 1 from public.ht_checkout where id=1 and trim(instructions)<>'')) then return null;end if;
 if p.price>0 and (select count(*) from public.ht_orders where buyer=uid and state='pending')>=20 then return null;end if;
 insert into public.ht_orders(buyer,email,product,snapshot,amount,state,activated_at)
 values(uid,addr,pid,to_jsonb(p),p.price,case when p.price=0 then 'active' else 'pending' end,case when p.price=0 then now() end) returning id into oid;
 return oid;
end;$$;
revoke all on function public.ht_purchase(uuid,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.ht_purchase(uuid,text,uuid,integer) to service_role;
commit;
notify pgrst,'reload schema';
