-- Klick på partnerknapparna, räknade av Alpkoll själv.
--
-- CJ:s API visar bara provisioner och Vercel Analytics tar inte egna
-- händelser på gratisplanen. En rad per klick: vilken knapp (spårnings-
-- namnet <sidtyp>-<placering>-<ort>), vilken partner och vilken sida.
-- Ingen IP-adress, ingen kaka, inget som pekar ut läsaren.
--
-- Sajten får bara lägga till rader. Läsa gör man i SQL Editor, t.ex.:
--   select sid, count(*) from klick where tid > now() - interval '7 days'
--   group by sid order by 2 desc;

create table if not exists public.klick (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  sid text not null check (char_length(sid) between 1 and 80),
  partner text not null check (char_length(partner) between 1 and 20),
  sida text check (char_length(sida) <= 120)
);

create index if not exists klick_tid on public.klick (tid);

alter table public.klick enable row level security;

drop policy if exists "sajten lägger till klick" on public.klick;
create policy "sajten lägger till klick" on public.klick
  for insert to anon with check (true);

revoke all on public.klick from anon, authenticated;
-- Bara de tre kolumnerna: tiden sätts av databasen och går inte att fuska med.
grant insert (sid, partner, sida) on public.klick to anon;
