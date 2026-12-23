-- Apply after 03-v4.sql
begin;
alter table public.ht_inquiries add column if not exists proposed_at timestamptz;
alter table public.ht_slots drop constraint if exists half_hour;
alter table public.ht_slots add constraint half_hour check(mod(extract(epoch from starts),900)=0);
alter table public.ht_slots drop constraint if exists ht_no_overlap;
alter table public.ht_slots add constraint ht_no_overlap exclude using gist
 (tsrange(starts at time zone 'UTC',(starts at time zone 'UTC')+interval '30 minutes','[)') with &&)
 where (state <> 'cancelled');
alter table public.ht_outbox drop constraint if exists ht_outbox_event_check;
alter table public.ht_outbox add constraint ht_outbox_event_check check(event in ('request','booked','cancelled','reminder24','reminder1','soon'));
create index if not exists ht_pending_time on public.ht_inquiries(proposed_at) where slot_id is null;
create index if not exists ht_due on public.ht_outbox(due) where state in ('waiting','sending');

create or replace function public.ht_reminders(rid uuid) returns void language sql security invoker set search_path='' as $$
 insert into public.ht_outbox(inquiry,event,recipient,due)
 select i.id,r.kind,'admin',s.starts-r.lead_time
 from public.ht_inquiries i join public.ht_slots s on s.id=i.slot_id
 cross join (values ('reminder24',interval '24 hours'),('reminder1',interval '1 hour'),('soon',interval '10 minutes')) r(kind,lead_time)
 where i.id=rid and s.state='booked' and s.starts-r.lead_time>now()
 and (r.kind<>'soon' or s.starts<=now()+interval '1 hour')
 on conflict do nothing;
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
 if sid is null then update public.ht_inquiries set proposed_at=(payload->>'proposed')::timestamptz where id=rid; else perform public.ht_reminders(rid);end if;
 return rid;
end;$$;
create or replace function public.ht_accept(rid uuid,requested timestamptz,link text) returns boolean language plpgsql security invoker set search_path='' as $$
declare proposal timestamptz; sid uuid;
begin
 select proposed_at into proposal from public.ht_inquiries where id=rid and slot_id is null and status<>'closed' for update;
 if not found or requested is null or requested<=now() or (proposal is not null and requested<>proposal) then return false; end if;
 update public.ht_slots set state='booked',meeting=link where starts=requested and state='open' returning id into sid;
 if not found then
 insert into public.ht_slots(starts,meeting,state) values(requested,link,'booked') returning id into sid;
 end if;
 update public.ht_inquiries set slot_id=sid,proposed_at=requested,status=case when status='new' then 'contacted' else status end where id=rid;
 update public.ht_outbox set state='skipped' where inquiry=rid and event='request' and state in ('waiting','failed','sending');
 insert into public.ht_outbox(inquiry,event,recipient) values(rid,'booked','admin'),(rid,'booked','client');
 perform public.ht_reminders(rid);
 return true;
exception when exclusion_violation or unique_violation then return false;
end;$$;
revoke all on function public.ht_accept(uuid,timestamptz,text),public.ht_reminders(uuid) from public,anon,authenticated;
grant execute on function public.ht_accept(uuid,timestamptz,text),public.ht_reminders(uuid) to service_role;
commit;
notify pgrst,'reload schema';
select 'HT calendar ready' as result;
