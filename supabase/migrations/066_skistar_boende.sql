-- Boendepriser från SkiStar, uppdaterade automatiskt var sjätte timme.
--
-- Supabase gör allt själv, utan nycklar någon annanstans:
--   * pg_cron kör public.skistar_kor() var femtonde minut.
--   * Den sparar först svaren som kommit sedan förra gången, och frågar
--     sedan alpkoll.se/api/boende/hamta om EN ankomstsöndag (pg_net).
--     Söndagarna turas om, så varje vecka läses om var sjätte timme och
--     SkiStar får högst en fråga per kvart.
--   * Varje svar blir en rad per ort och stugstorlek i skistar_boende,
--     med tid. Raderna sparas, så att vi ser hur pris och bokningsläge
--     ändras under säsongen.
-- Reseplaneraren läser den senaste raden via app/api/boende.
--
-- Stänga av:  select cron.unschedule('skistar-boende');

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.skistar_boende (
  id bigint generated always as identity primary key,
  hamtad timestamptz not null default now(),
  ankomst date not null,                       -- söndag, sju nätter
  ort text not null,                           -- salen, are, vemdalen, trysil, hemsedal
  enhet text not null check (enhet in ('två', 'fyra', 'sex')),
  lediga int not null,                         -- lediga stugor av den storleken
  totalt int not null,                         -- alla stugor av den storleken
  lag int,                                     -- hyran, lägre kvartilen av de lediga (kr)
  hog int,                                     -- hyran, övre kvartilen (kr); null om för få lediga
  avstand int,                                 -- meter till lift eller backe som hälften av de lediga ligger inom
  billigast int,                               -- hyran för det billigaste lediga (kr)
  by text,                                     -- byn där de flesta lediga ligger, om någon
  sovrum int,                                  -- vanligaste antalet sovrum bland de lediga
  mitt int,                                    -- hyran, medianen av de lediga (kr)
  tva_rum int,                                 -- fyra: hyran för minst två sovrum (median, fyra till åtta bäddar)
  nara_pris int,                               -- hyran, mitten av de lediga inom 300 m från backen (minst tre)
  billigast_m int,                             -- meter till lift eller backe för det billigaste lediga
  rum_min int                                  -- räknat bara på stugor med minst så många sovrum (fyra: 2, sex: 3), annars null
);
create index if not exists skistar_boende_senaste
  on public.skistar_boende (ort, enhet, ankomst, hamtad desc);

-- Alla får läsa (det är SkiStars öppna priser); ingen får skriva utom funktionerna nedan.
alter table public.skistar_boende enable row level security;
drop policy if exists "alla läser" on public.skistar_boende;
create policy "alla läser" on public.skistar_boende for select to anon, authenticated using (true);
revoke all on public.skistar_boende from anon, authenticated;
grant select on public.skistar_boende to anon, authenticated;

-- Frågor som skickats men inte besvarats än.
create table if not exists public.skistar_fragor (
  id bigint primary key,                       -- pg_net:s id för frågan
  ankomst date not null,
  skickad timestamptz not null default now()
);
alter table public.skistar_fragor enable row level security;
revoke all on public.skistar_fragor from anon, authenticated;

create or replace function public.skistar_kor()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f record;
  slut date;
  sondagar date[];
  plats int;
  a date;
  klara bigint[] := '{}';
begin
  -- 1. Spara svaren som kommit. Ett svar som inte går att läsa hoppas över
  -- (med en varning i loggen) i stället för att stoppa jobbet.
  for f in
    select q.id, q.ankomst, r.status_code, r.content
    from public.skistar_fragor q
    join net._http_response r on r.id = q.id
  loop
    klara := klara || f.id;
    if f.status_code = 200 then
      begin
        insert into public.skistar_boende (ankomst, ort, enhet, lediga, totalt, lag, hog, avstand, billigast, by, sovrum, mitt, rum_min, billigast_m, tva_rum, nara_pris)
        select f.ankomst, x->>'ort', x->>'enhet', (x->>'lediga')::int, (x->>'totalt')::int,
               (x->>'lag')::int, (x->>'hog')::int, (x->>'avstand')::int,
               (x->>'billigast')::int, left(x->>'by', 40), (x->>'sovrum')::int,
               (x->>'mitt')::int, (x->>'rum_min')::int, (x->>'billigast_m')::int, (x->>'tva_rum')::int, (x->>'nara_pris')::int
        from jsonb_array_elements(f.content::jsonb->'rader') x
        where x->>'ort' in ('salen', 'are', 'vemdalen', 'trysil', 'hemsedal')
          and x->>'enhet' in ('två', 'fyra', 'sex');
      exception when others then
        raise warning 'skistar_kor: svaret för % gick inte att läsa: %', f.ankomst, sqlerrm;
      end;
    end if;
  end loop;
  -- Bara de svar som lästes ovan tas bort (ett svar som kommer under tiden
  -- väntar till nästa körning), och frågor som aldrig fått svar.
  delete from public.skistar_fragor q
  where q.id = any(klara) or q.skickad < now() - interval '1 hour';

  -- 2. Fråga om nästa söndag i turordningen, från i dag (eller nästa söndag) till sista april.
  slut := make_date(extract(year from current_date)::int + case when extract(month from current_date) >= 5 then 1 else 0 end, 4, 30);
  select array_agg(d::date order by d) into sondagar
  from generate_series(current_date + ((7 - extract(dow from current_date)::int) % 7), slut, interval '7 days') d
  -- Säsongen räknas från sista veckan i november: högst 23 söndagar, så alla ryms på sex timmar.
  where d::date >= make_date(extract(year from slut)::int - 1, 11, 26);
  if sondagar is null then return; end if;
  -- 24 kvartar på sex timmar; varje söndag har sin kvart.
  plats := (floor(extract(epoch from now()) / 900)::bigint % 24)::int;
  if plats >= array_length(sondagar, 1) then return; end if;
  a := sondagar[plats + 1];
  insert into public.skistar_fragor (id, ankomst)
  values (net.http_get(url := 'https://alpkoll.se/api/boende/hamta?ankomst=' || a::text, timeout_milliseconds := 30000), a);
end;
$$;
revoke all on function public.skistar_kor() from public, anon, authenticated;

select cron.unschedule('skistar-boende') where exists (select 1 from cron.job where jobname = 'skistar-boende');
select cron.schedule('skistar-boende', '*/15 * * * *', 'select public.skistar_kor()');
