-- Push-Erinnerungen: Missbrauch begrenzen (Fehler 24 aus der Prüfung vom 22.12.2026)
-- 1. Nur echte Push-Dienste (Google, Mozilla, Apple, Microsoft) als Adresse, nur gültig aussehende Schlüssel
-- 2. Höchstens 60 Abgleiche pro Gerät und Stunde
-- 3. Höchstens 2000 neue Geräte pro Tag insgesamt
-- Es werden keine IP-Adressen gespeichert.
alter table push.subs add column if not exists h_start timestamptz not null default now();
alter table push.subs add column if not exists h_n int not null default 0;
create index if not exists subs_created_at_idx on push.subs(created_at);

create or replace function public.push_sync(p_endpoint text, p_p256dh text, p_auth text, p_times timestamptz[])
returns integer language plpgsql security definer set search_path to '' as $function$
declare sid bigint; n int; cnt int;
begin
  if p_endpoint is null or p_p256dh is null or p_auth is null or length(p_endpoint)>1000
    or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
    or p_p256dh !~ '^[A-Za-z0-9_+/-]{80,120}=*$' or p_auth !~ '^[A-Za-z0-9_+/-]{16,60}=*$' then raise exception 'invalid'; end if;
  if coalesce(array_length(p_times,1),0)>300 then raise exception 'too many'; end if;
  if not exists(select 1 from push.subs where endpoint=p_endpoint)
    and (select count(*) from push.subs where created_at>now()-interval '1 day')>=2000 then raise exception 'limit'; end if;
  insert into push.subs(endpoint,p256dh,auth,h_n) values(p_endpoint,p_p256dh,p_auth,1)
    on conflict(endpoint) do update set p256dh=excluded.p256dh, auth=excluded.auth, last_seen=now(), gone=false,
      h_n=case when push.subs.h_start<now()-interval '1 hour' then 1 else push.subs.h_n+1 end,
      h_start=case when push.subs.h_start<now()-interval '1 hour' then now() else push.subs.h_start end
    returning id, h_n into sid, cnt;
  if cnt>60 then raise exception 'limit'; end if;
  update push.jobs set sent_at='epoch' where sub_id=sid and sent_at is null;
  insert into push.jobs(sub_id,at) select distinct sid, t from unnest(coalesce(p_times,'{}'::timestamptz[])) t where t>now() and t<now()+interval '400 days';
  get diagnostics n = row_count; return n;
end $function$;
