-- Väntelistan för Skidkortet (alpkoll.se/skidkortet).
--
-- En rad per e-postadress: vad personen åker och var anmälan kom ifrån.
-- Adressen används bara för att berätta när Skidkortet startar och vad
-- det ger, och tas bort när någon ber om det (se /privacy).
--
-- Sajten får bara lägga till rader, aldrig läsa dem. Läsa gör man i
-- SQL Editor, t.ex.:
--   select typ, kalla, count(*) from vantelista group by 1, 2 order by 3 desc;
-- Ta bort en adress:
--   delete from vantelista where lower(epost) = lower('namn@exempel.se');

create table if not exists public.vantelista (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  -- Samma regler som /api/vantelista, så att den som skriver direkt mot
  -- databasen inte kan lägga in annat än en e-postadress.
  epost text not null check (length(epost) <= 254 and epost ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  typ text check (typ in ('utfor', 'langd', 'bada')),
  kalla text check (kalla ~ '^[a-z0-9-]{1,40}$')
);

-- En adress står bara en gång, oavsett stora och små bokstäver.
create unique index if not exists vantelista_epost on public.vantelista (lower(epost));

alter table public.vantelista enable row level security;

drop policy if exists "sajten lägger till anmälningar" on public.vantelista;
create policy "sajten lägger till anmälningar" on public.vantelista
  for insert to anon with check (true);

revoke all on public.vantelista from anon, authenticated;
-- Bara de tre kolumnerna. Ingen läsrätt: listan går inte att hämta
-- med nyckeln som finns i webbläsaren.
grant insert (epost, typ, kalla) on public.vantelista to anon;
