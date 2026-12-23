-- Run once in the same Supabase project as V2. Safe to rerun.
begin;
create table if not exists public.ht_inquiries(
 id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),
 client text not null,email text not null,service text not null,language text not null,
 message text not null,consent boolean not null check(consent),
 status text not null default 'new' check(status in ('new','contacted','quoted','closed'))
);
create table if not exists public.ht_slots(
 id uuid primary key default gen_random_uuid(), starts timestamptz not null,
 meeting text not null, state text not null default 'open' check(state in ('open','booked','cancelled')),
 constraint half_hour check(mod(extract(epoch from starts),1800)=0)
);
create unique index if not exists ht_one_time on public.ht_slots(starts) where state<>'cancelled';
alter table public.ht_inquiries add column if not exists notes text not null default '';
alter table public.ht_inquiries add column if not exists slot_id uuid references public.ht_slots(id);
create unique index if not exists ht_one_booking on public.ht_inquiries(slot_id) where slot_id is not null;
create index if not exists ht_time on public.ht_inquiries(created_at desc);
create table if not exists public.ht_daily(day date primary key,views bigint not null default 0);
create table if not exists public.ht_outbox(
 id uuid primary key default gen_random_uuid(), inquiry uuid not null references public.ht_inquiries(id) on delete cascade,
 event text not null check(event in ('request','booked','cancelled')),
 recipient text not null check(recipient in ('client','admin')),
 created_at timestamptz not null default now(),attempts integer not null default 0,
 due timestamptz not null default now(), state text not null default 'waiting',result text,
 unique(inquiry,event,recipient)
);
alter table public.ht_daily enable row level security;
alter table public.ht_slots enable row level security;
alter table public.ht_inquiries enable row level security;
alter table public.ht_outbox enable row level security;
revoke all on public.ht_daily, public.ht_slots, public.ht_inquiries, public.ht_outbox from public,anon,authenticated;
grant select,insert,update on public.ht_daily, public.ht_slots, public.ht_inquiries, public.ht_outbox to service_role;
create or replace function public.ht_view() returns void language sql security invoker set search_path='' as $$
 insert into public.ht_daily as d(day,views) values((now() at time zone 'Asia/Ho_Chi_Minh')::date,1)
 on conflict(day) do update set views=d.views+1;
$$;
create or replace function public.ht_submit(payload jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare sid uuid:=(payload->>'slot')::uuid; rid uuid; addr text:=lower(payload->>'email');
begin
 perform pg_advisory_xact_lock(hashtext(addr));
 if (select count(*) from public.ht_inquiries where lower(email)=addr and created_at>now()-interval '1 hour')>=5 then
 raise exception 'LIMIT_REACHED';end if;
 if sid is not null then
 update public.ht_slots set state='booked' where id=sid and state='open' and starts>now()+interval '15 minutes';
 if not found then raise exception 'SLOT_TAKEN';end if;
 end if;
 insert into public.ht_inquiries(client,email,service,message,consent,language,slot_id)
 values(payload->>'client',addr,payload->>'service',payload->>'message',true,payload->>'language',sid) returning id into rid;
 insert into public.ht_outbox(inquiry,event,recipient)
 select rid,case when sid is null then 'request' else 'booked' end,r from unnest(array['client','admin']) r;
 return rid;
end;$$;
create or replace function public.ht_cancel(sid uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare rid uuid;
begin
 update public.ht_slots set state='cancelled' where id=sid and state<>'cancelled' and starts>now();
 if not found then return false; end if;
 select id into rid from public.ht_inquiries where slot_id=sid;
 if found then
 update public.ht_outbox set state='skipped' where inquiry=rid and state in ('waiting','failed','sending');
 insert into public.ht_outbox(inquiry,event,recipient) values (rid,'cancelled','client'),(rid,'cancelled','admin');
 end if;
 return true;
end;$$;
create or replace function public.ht_claim() returns setof public.ht_outbox language sql security invoker set search_path='' as $$
 update public.ht_outbox set state='sending',attempts=attempts+1,due=now()+interval '5 minutes'
 where id in (select id from public.ht_outbox where state in ('waiting','sending') and due<=now() order by created_at limit 4 for update skip locked)
 returning *;
$$;
revoke all on function public.ht_view(),public.ht_submit(jsonb),public.ht_cancel(uuid),public.ht_claim() from public,anon,authenticated;
grant execute on function public.ht_view(),public.ht_submit(jsonb),public.ht_cancel(uuid),public.ht_claim() to service_role;
commit;
notify pgrst,'reload schema';
select 'HT V4 OK' as result, count(*) as inquiries_preserved from public.ht_inquiries;
