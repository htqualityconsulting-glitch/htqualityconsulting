-- HTQC V5 + V6. Run after 04-calendar.sql.
begin;
alter table public.ht_slots add column if not exists channel text not null default 'video'
 check(channel in ('choice','video','phone','whatsapp','zalo','viber'));
alter table public.ht_inquiries add column if not exists channel text not null default 'email'
 check(channel in ('email','video','phone','whatsapp','zalo','viber'));
alter table public.ht_inquiries add column if not exists phone text check(phone ~ '^[+][1-9][0-9]{7,14}$');
update public.ht_inquiries set channel='video' where slot_id is not null and channel='email';
create or replace function public.ht_submit(payload jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare method text:=coalesce(payload->>'channel',case when payload->>'slot' is null then 'email' else 'video' end);
 num text:=payload->>'phone'; sid uuid:=(payload->>'slot')::uuid; rid uuid; addr text:=lower(payload->>'email');
begin
 if method in ('phone','whatsapp','zalo','viber') and (num is null or num !~ '^[+][1-9][0-9]{7,14}$') then raise exception 'BAD_CONTACT';end if;
 if method in ('email','video') then num:=null;end if;
 perform pg_advisory_xact_lock(hashtext(addr));
 if (select count(*) from public.ht_inquiries where lower(email)=addr and created_at>now()-interval '1 hour')>=5 then
 raise exception 'LIMIT_REACHED';end if;
 if sid is not null then
 update public.ht_slots set state='booked',channel=method where id=sid
 and method<>'email' and (channel=method or (channel='choice' and method in ('phone','whatsapp','zalo','viber'))) and state='open' and starts>now()+interval '15 minutes';
 if not found then raise exception 'SLOT_TAKEN';end if;
 end if;
 insert into public.ht_inquiries(client,email,service,message,consent,language,slot_id,channel,phone)
 values(payload->>'client',addr,payload->>'service',payload->>'message',true,payload->>'language',sid,method,num) returning id into rid;
 insert into public.ht_outbox(inquiry,event,recipient)
 select rid,case when sid is null then 'request' else 'booked' end,r from unnest(array['client','admin']) r;
 if sid is null then update public.ht_inquiries set proposed_at=(payload->>'proposed')::timestamptz where id=rid; else perform public.ht_reminders(rid);end if;
 return rid;
end;$$;
create or replace function public.ht_confirm(rid uuid,requested timestamptz,link text,method text,num text) returns boolean language plpgsql security invoker set search_path='' as $$
declare proposal timestamptz; sid uuid;
begin
 select proposed_at into proposal from public.ht_inquiries where id=rid and slot_id is null and status<>'closed' for update;
 if not found or requested is null or requested<=now() or (proposal is not null and requested<>proposal) then return false; end if;
 if method='video' then
   if link is null or link !~ '^https://[^[:space:]]+$' then return false;end if;
   num:=null;
 elsif method in ('phone','whatsapp','zalo','viber') then
   if num is null or num !~ '^[+][1-9][0-9]{7,14}$' then return false;end if;
   link:='';
 else return false;end if;
 update public.ht_slots set state='booked',meeting=link,channel=method where starts=requested and state='open' returning id into sid;
 if not found then
 insert into public.ht_slots(starts,meeting,channel,state) values(requested,link,method,'booked') returning id into sid;
 end if;
 update public.ht_inquiries set channel=method,phone=num,slot_id=sid,proposed_at=requested,status=case when status='new' then 'contacted' else status end where id=rid;
 update public.ht_outbox set state='skipped' where inquiry=rid and event='request' and state in ('waiting','failed','sending');
 insert into public.ht_outbox(inquiry,event,recipient) values(rid,'booked','admin'),(rid,'booked','client');
 perform public.ht_reminders(rid);
 return true;
exception when exclusion_violation or unique_violation then return false;
end;$$;

revoke all on function public.ht_confirm(uuid,timestamptz,text,text,text) from public,anon,authenticated;
grant execute on function public.ht_confirm(uuid,timestamptz,text,text,text) to service_role;
-- Keep the previous video-only endpoint available during rollout.
create or replace function public.ht_accept(rid uuid,requested timestamptz,link text) returns boolean language sql security invoker set search_path='' as $$
 select public.ht_confirm(rid,requested,link,'video',null);
$$;
commit;
notify pgrst,'reload schema';
select 'HTQC V6 ready' as result;
