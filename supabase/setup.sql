begin;
create table if not exists public.ht_inquiries (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 client text not null check(char_length(client) between 1 and 90),
 email text not null check(char_length(email) between 3 and 200),
 service text not null check(service in ('CAPA','OOS/OOT','SOP','FMEA','Audit','Training')),
 language text not null check(language in ('vi','en')),
 message text not null check(char_length(message) between 1 and 1200),
 consent boolean not null check(consent),
 status text not null default 'new' check(status in ('new','contacted','quoted','closed'))
);
alter table public.ht_inquiries enable row level security;
revoke all on table public.ht_inquiries from public, anon, authenticated;
grant insert on table public.ht_inquiries to service_role;
commit;
