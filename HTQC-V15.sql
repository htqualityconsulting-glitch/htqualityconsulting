-- HTQC V15. Run after V14. Existing products, purchases and member access are retained.
begin;
alter table public.ht_products
 add column if not exists sku text,
 add column if not exists collection text,
 add column if not exists title_vi text,
 add column if not exists summary_vi text,
 add column if not exists list_price integer,
 add column if not exists sample_n integer,
 add column if not exists demo_case integer,
 add column if not exists preview_id uuid references public.ht_assets(id);
create unique index if not exists ht15_sku on public.ht_products(upper(sku)) where sku is not null;
create table if not exists public.ht15_promos(
 code text primary key check(code ~ '^[A-Z0-9_-]{3,32}$'),
 pct int not null check(pct between 1 and 100),
 expires date not null, enabled boolean not null default true,
 product uuid references public.ht_products(id), created_at timestamptz not null default now()
);
create table if not exists public.ht15_downloads(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.ht_orders(id),
 served_at timestamptz not null default now()
);
create index if not exists ht15_dl_order on public.ht15_downloads(order_id);
alter table public.ht15_promos enable row level security;
alter table public.ht15_downloads enable row level security;
revoke all on public.ht15_promos, public.ht15_downloads from public,anon,authenticated;
grant select,insert,update on public.ht15_promos to service_role;
grant select,insert on public.ht15_downloads to service_role;

create or replace function public.ht15_import(item jsonb) returns text
language plpgsql security invoker set search_path='' as $$
declare k text:=upper(item->>'sku'); aid uuid; img uuid;
begin
 if k is null or k !~ '^HTQ-([0-9]{2}|[A-Z]{2,16})$' or coalesce(item->>'payload','')='' then return 'invalid';end if;
 perform pg_advisory_xact_lock(hashtext(k));
 if exists(select 1 from public.ht_products where upper(sku)=k) then return 'skipped'; end if;
 insert into public.ht_assets(filename,content) values(item->>'filename',item->>'payload') returning id into aid;
 if coalesce(item->>'png','')<>'' then
 insert into public.ht_assets(filename,content) values(k||'.png',item->>'png') returning id into img; end if;
 insert into public.ht_products(category,sku,title,summary,title_vi,summary_vi,collection,price,visibility,asset,preview_id,sample_n,demo_case)
 values('Excel',k,item->>'title',item->>'summary',item->>'title_vi',item->>'summary_vi',item->>'collection',(item->>'price')::int,'draft',aid,img,(item->>'sample_n')::int,(item->>'demo_case')::int);
 return 'created';
end;$$;

create or replace function public.ht15_checkout(uid uuid,addr text,pid uuid,rev int,promo text,expected int)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.ht_products; v public.ht15_promos; total int; oid uuid; code_in text:=upper(trim(coalesce(promo,'')));
begin
 perform pg_advisory_xact_lock(hashtext(uid::text));
 select id into oid from public.ht_orders where buyer=uid and product=pid and state in ('active','pending');
 if found then return jsonb_build_object('id',oid,'existing',true);end if;
 select * into p from public.ht_products where id=pid and revision=rev and visibility='live' for share;
 if not found then return jsonb_build_object('error','stale');end if;
 total:=p.price;
 if code_in<>'' then
 select * into v from public.ht15_promos where code=code_in and enabled and expires>=(now() at time zone 'Asia/Ho_Chi_Minh')::date and (product is null or product=pid) for share;
 if not found or total=0 then return jsonb_build_object('error','coupon');end if;
 total:=round(total::numeric*(100-v.pct)/100)::int;
 end if;
 if expected is null then return jsonb_build_object('amount',total,'discount',p.price-total);end if;
 if expected<>total then return jsonb_build_object('error','stale');end if;
 if total>0 and (not exists(select 1 from public.ht_checkout where id=1 and trim(instructions)<>'') or (select count(*) from public.ht_orders where buyer=uid and state='pending')>=20) then return jsonb_build_object('error','payment');end if;
 insert into public.ht_orders(buyer,email,product,snapshot,amount,state,activated_at)
 values(uid,addr,pid,to_jsonb(p)||jsonb_build_object('coupon',code_in,'discount',p.price-total),total,
 case when total=0 then 'active' else 'pending' end,case when total=0 then now() end)
 returning id into oid;
 return jsonb_build_object('id',oid,'amount',total,'existing',false);
end;$$;

create or replace function public.ht15_metrics() returns jsonb language sql security invoker set search_path='' as $$
 with sales as (
 select product,count(*) filter(where state='active' and amount>0) as paid,
 count(*) filter(where state='active' and amount=0) as free,
 count(*) filter(where state='pending') as pending,
 coalesce(sum(amount) filter(where state='active'),0) as revenue,
 coalesce(sum(amount) filter(where state='pending'),0) as awaiting
 from public.ht_orders group by product),
 dl as (select o.product,count(*) as downloads from public.ht15_downloads d join public.ht_orders o on d.order_id=o.id group by o.product)
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'paid',coalesce(s.paid,0),'free',coalesce(s.free,0),'pending',coalesce(s.pending,0),'revenue',coalesce(s.revenue,0),'awaiting',coalesce(s.awaiting,0),'downloads',coalesce(d.downloads,0))),'[]'::jsonb)
 from public.ht_products p left join sales s on p.id=s.product left join dl d on p.id=d.product
$$;
revoke all on function public.ht15_checkout(uuid,text,uuid,int,text,int),public.ht15_import(jsonb),public.ht15_metrics() from public,anon,authenticated;
grant execute on function public.ht15_checkout(uuid,text,uuid,int,text,int),public.ht15_import(jsonb),public.ht15_metrics() to service_role;
commit;
notify pgrst,'reload schema';
