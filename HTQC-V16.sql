-- HTQC V16. Apply after V15.
begin;
alter table public.ht_checkout add column if not exists bank jsonb;
alter table public.ht_orders add column if not exists payment_ref text,
 add column if not exists destination jsonb, add column if not exists receipt_at timestamptz,
 add column if not exists sepay_id text;
create unique index if not exists ht16_ref on public.ht_orders(payment_ref);
create table if not exists public.ht16_receipts(
 order_id uuid primary key references public.ht_orders(id) on delete cascade,
 image text not null check(length(image)<=1400000)
);
create table if not exists public.ht16_events(
 transaction_id text primary key, seen_at timestamptz default now(),
 amount bigint not null, ref text, result text not null
);
alter table public.ht16_events enable row level security;
alter table public.ht16_receipts enable row level security;
revoke all on public.ht16_events,public.ht16_receipts from public,anon,authenticated;
grant select,insert,update on public.ht16_events to service_role;
grant select,insert,update,delete on public.ht16_receipts to service_role;
create or replace function public.ht16_order() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='INSERT' and new.state='pending' then
 new.payment_ref:='HTQC'||upper(left(replace(new.id::text,'-',''),12));
 select bank || jsonb_build_object('instructions',instructions) into new.destination from public.ht_checkout where id=1;
 elsif tg_op='UPDATE' and new.state<>'pending' and old.receipt_at is not null then
 delete from public.ht16_receipts where order_id=new.id;
 new.receipt_at:=null;
 end if;
 return new;
end;$$;
drop trigger if exists ht16_order on public.ht_orders;
create trigger ht16_order before insert or update on public.ht_orders for each row execute function public.ht16_order();

create or replace function public.ht16_upload(oid uuid,uid uuid,picture text) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 update public.ht_orders set receipt_at=now() where id=oid and buyer=uid and state='pending';
 if not found then return false; end if;
 insert into public.ht16_receipts values(oid,picture) on conflict(order_id) do update set image=excluded.image;
 return true;
end;$$;
create or replace function public.ht16_match(tx text,reference_in text,amount_in bigint,account_in text,bin_in text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare oid uuid;
begin
 insert into public.ht16_events(transaction_id,amount,ref,result)
 values(tx,amount_in,reference_in,'review') on conflict do nothing;
 if not found then return null;end if;
 update public.ht_orders set state='active',activated_at=now(),sepay_id=tx
 where payment_ref=reference_in and amount=amount_in and amount>0 and state='pending'
 and destination->>'account'=account_in and destination->>'bin'=bin_in
 returning id into oid;
 if found then update public.ht16_events set result='matched' where transaction_id=tx;end if;
 return oid;
end;$$;
revoke all on function public.ht16_order(),public.ht16_upload(uuid,uuid,text),public.ht16_match(text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.ht16_order(),public.ht16_upload(uuid,uuid,text),public.ht16_match(text,text,bigint,text,text) to service_role;
commit;
notify pgrst,'reload schema';
