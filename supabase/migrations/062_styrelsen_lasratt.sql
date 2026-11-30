-- Läsrätt för styrelsen: antal klick och antal anmälningar, aldrig adresser.
--
-- Styrelsens skript (styrelse/verktyg/hamta_supabase.py) anropar funktionen
-- styrelsen_siffror med en egen nyckel. Funktionen svarar bara med räknade
-- tal: klick per knapp och sida, och väntelistan totalt, per vecka, per typ
-- och per källa. E-postadresserna lämnar aldrig databasen.
--
-- Nyckeln skapas längst ned i den här filen och visas EN gång i resultatet.
-- Databasen sparar bara ett fingeravtryck (sha256) av den, inte nyckeln själv.
-- Kör filen igen om nyckeln läckt eller tappats bort: den gamla slutar då gälla.

-- En egen plats för fingeravtrycket, utanför det som sajtens API visar.
create schema if not exists styrelsen;
revoke all on schema styrelsen from public, anon, authenticated;

create table if not exists styrelsen.nyckel (
  hash bytea primary key,
  skapad timestamptz not null default now()
);
revoke all on styrelsen.nyckel from public, anon, authenticated;
-- Extra lås utan regler: ingen utom ägaren (funktionen nedan) kommer åt raderna.
alter table styrelsen.nyckel enable row level security;

create or replace function public.styrelsen_siffror(p_nyckel text)
returns jsonb
language plpgsql
-- volatile (standard) med flit: då går funktionen bara att anropa med POST,
-- så att nyckeln aldrig hamnar i en adress eller i Supabases loggar.
volatile
security definer
set search_path = ''
as $$
declare
  svar jsonb;
begin
  if p_nyckel is null or not exists (
    select 1 from styrelsen.nyckel n
    where n.hash = sha256(convert_to(p_nyckel, 'UTF8'))
  ) then
    raise exception 'fel nyckel' using errcode = '28000';
  end if;

  select jsonb_build_object(
    'hamtat', now(),

    -- Klick: en rad per knapp och sida, senaste 28 dygnen, med 7-dygnstalet bredvid.
    'klick_per_knapp', coalesce((
      select jsonb_agg(r order by r.antal_28 desc, r.sid)
      from (
        select k.sid, k.partner, k.sida,
               count(*) filter (where k.tid > now() - interval '7 days') as antal_7,
               count(*) as antal_28
        from public.klick k
        where k.tid > now() - interval '28 days'
        group by k.sid, k.partner, k.sida
      ) r
    ), '[]'::jsonb),

    'klick_per_dag', coalesce((
      select jsonb_agg(r order by r.dag)
      from (
        select (k.tid at time zone 'Europe/Stockholm')::date as dag, count(*) as antal
        from public.klick k
        where (k.tid at time zone 'Europe/Stockholm')::date
              > (now() at time zone 'Europe/Stockholm')::date - 28
        group by 1
      ) r
    ), '[]'::jsonb),

    'klick_totalt', (
      select jsonb_build_object('antal', count(*), 'forsta', min(k.tid))
      from public.klick k
    ),

    -- Väntelistan: bara antal. Inga adresser, inga enskilda tider.
    'vantelista', jsonb_build_object(
      'totalt', (select count(*) from public.vantelista),
      'per_vecka', coalesce((
        select jsonb_agg(r order by r.vecka)
        from (
          select date_trunc('week', v.tid at time zone 'Europe/Stockholm')::date as vecka,
                 count(*) as antal
          from public.vantelista v
          group by 1
        ) r
      ), '[]'::jsonb),
      'per_typ', coalesce((
        select jsonb_agg(r order by r.antal desc)
        from (
          select coalesce(v.typ, 'okand') as typ, count(*) as antal
          from public.vantelista v
          group by 1
        ) r
      ), '[]'::jsonb),
      'per_kalla', coalesce((
        select jsonb_agg(r order by r.antal desc)
        from (
          select coalesce(v.kalla, 'okand') as kalla, count(*) as antal
          from public.vantelista v
          group by 1
        ) r
      ), '[]'::jsonb)
    )
  ) into svar;

  return svar;
end;
$$;

-- Supabase ger nya funktioner till alla som standard. Ta bort det och ge
-- bara sajtens nyckel rätt att ANROPA; utan styrelsens nyckel får den inget.
revoke all on function public.styrelsen_siffror(text) from public, anon, authenticated;
grant execute on function public.styrelsen_siffror(text) to anon;

-- Ny nyckel. Den gamla (om någon) slutar gälla.
delete from styrelsen.nyckel;

with ny as (
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as nyckel
), sparad as (
  insert into styrelsen.nyckel (hash)
  select sha256(convert_to(nyckel, 'UTF8')) from ny
  returning 1
)
select ny.nyckel as "Kopiera till STYRELSEN_NYCKEL (visas bara nu)"
from ny, sparad;
