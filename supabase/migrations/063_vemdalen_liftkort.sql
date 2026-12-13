-- 063 · Vemdalens liftkort 26/27
--
-- Vemdalen saknade pris sedan 039. Omkontrollen 2026-11-25 kunde inte läsa
-- SkiStars bokning (se omkontroll-2026-11/vemdalen.md). Läst 2026-12-07 i
-- webbläsare, klickat fram SkiPass från ortens egen kategorisida
-- (category=12, produkt 11131304), cookies avvisade, inget köpt:
--
--   https://www.skistar.com/sv/boka-online/skipass/vemdalen/?date=2027-02-27&category=12&length=11131304%3AD%3A08
--   "Lör 27 feb. 2027 | Bokningslängd | 6-8 dagar | Priset gäller idag
--   2026-12-07 | SkiPass | Skidåkning i hela skidsystemet 8 dagar till
--   priset av 6. | Vuxen (18-64 år) | 3 193 SEK | Online samma dag 3 512 SEK"
--
--   ...&length=11131304%3AD%3A01
--   "Lör 27 feb. 2027 | Bokningslängd | 1 dag | SkiPass | Vuxen (18-64 år)
--   | 655 SEK | Online samma dag 721 SEK"
--
-- Start måndag 1 mars 2027 gav samma två tal. Samma dag lästes Sälen
-- (3 126) och Åre (3 744) om på samma sätt; båda oförändrade sedan
-- 2026-11-18.
--
-- Fabian valde 2026-12-08 ordinarie pris för alla orter, med förköpet
-- bredvid i koden (lib/liftkortspriser.js). För SkiStar är ordinarie
-- "Online samma dag", 721 / 3 512; förköpet 655 / 3 193 står i koden.
-- SQL 064 flyttar de andra fyra SkiStar-orterna till samma pristyp.
--
-- SkiPass gäller Vemdalsskalet, Björnrike och Klövsjö/Storhogna, samma
-- område som pisttalen (51 km), så orten står inte i LIFTKORT.
--
-- Ordning: kör SQL:en först, sedan merge. Utan posten i VERIFIERADE
-- (lib/liftkortspriser.js) visas inget pris, så SQL:en ensam ändrar
-- ingenting på sajten.

begin;

update resorts
set lift_pass_day_eur = 721,
    lift_pass_week_eur = 3512,
    lift_pass_currency = 'SEK'
where slug = 'vemdalen'
  and lift_pass_day_eur is null
  and lift_pass_week_eur is null;

insert into public.lift_pass_prices
  (resort_slug, season, currency, day_price, week_price, product,
   day_source, week_source, source_url, captured_on, note)
values
('vemdalen', '2026/2027', 'SEK', 721.00, 3512.00, 'SkiStar Vemdalen',
 'ortens egen sida', 'ortens egen sida',
 'https://www.skistar.com/sv/boka-online/skipass/vemdalen/?date=2027-02-27&category=12&length=11131304%3AD%3A08',
 '2026-12-07',
 'SkiStars pris online samma dag (ordinarie) för start lördag 27.2.2027, lika för måndag 1.3. "6-8 dagar", 8 dagar till priset av 6. Förköp, köpt senast dagen före: 655 / 3 193. Gäller Vemdalsskalet, Björnrike och Klövsjö/Storhogna.')
on conflict (resort_slug, season, product) do nothing;

-- ── Kontroll före commit ──────────────────────────────────────────────
-- Priset i resorts ska stämma med raden i lift_pass_prices. Skiljer
-- något avbryts transaktionen och ingenting ändras.
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p
    on p.resort_slug = r.slug and p.season = '2026/2027' and p.product = 'SkiStar Vemdalen'
  where r.slug = 'vemdalen'
    and r.lift_pass_day_eur = 721
    and r.lift_pass_week_eur = 3512
    and r.lift_pass_currency = 'SEK'
    and p.day_price = r.lift_pass_day_eur
    and p.week_price = r.lift_pass_week_eur;

  if ratt <> 1 then
    raise exception 'Vemdalens pris i resorts och lift_pass_prices stämmer inte överens';
  end if;
end $$;

commit;
