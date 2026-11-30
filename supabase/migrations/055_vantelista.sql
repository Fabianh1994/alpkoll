-- Väntelistan för Skidkortet (alpkoll.se/skidkortet).
--
-- En rad per e-postadress: vad personen åker och var anmälan kom ifrån.
-- Adressen används bara för att berätta när Skidkortet startar och vad
-- det ger, och tas bort när någon ber om det (se /privacy).
--
-- Sajten får bara lägga till rader, via funktionen skriv_upp, aldrig läsa dem. Läsa gör man i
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

-- Sajten skriver bara genom funktionen nedan, aldrig direkt i tabellen.
-- Nyckeln som finns i webbläsaren kan därför varken läsa listan eller se
-- om en adress redan står på den: en dubblett ger samma svar som en ny.
revoke all on public.vantelista from anon, authenticated;

create or replace function public.skriv_upp(p_epost text, p_typ text, p_kalla text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.vantelista (epost, typ, kalla)
  values (trim(p_epost), p_typ, p_kalla)
  on conflict ((lower(epost))) do nothing;
$$;

revoke all on function public.skriv_upp(text, text, text) from public;
grant execute on function public.skriv_upp(text, text, text) to anon;
