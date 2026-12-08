-- 063 · Hafjells liftkortspris för säsongen 2026/27
--
-- Läst 2026-12-08 i Alpincos bokningskalender (alpinco.com/sv/hafjell/skipass,
-- "SkiPass 1–8 dagar Hafjell") i en vanlig webbläsare, start lördag 27
-- februari 2027, vuxen: 1 dag 729 NOK, 6–8 dagar 3 589 NOK. Sex, sju och
-- åtta dagar kostar samma. Priset ändras med startdag (december 599–729,
-- februari 659–729). Alpinco säljer på nätet och visar inget kassapris,
-- så nätpriset lagras som för Voss och Geilo. Skärmbilder:
-- projektmappen alpkoll/sasongen/alpinco-hafjell-27feb-*.png.
--
-- Förut null, null, 'NOK' och orten i UTAN_PRIS (se 044 och
-- docs/liftkortspriser.md). Koden i samma PR (#127) lägger Hafjell i
-- VERIFIERADE och tar bort den ur UTAN_PRIS. Körordning: kör SQL:en FÖRE
-- merge. Före merge syns talen inte (VERIFIERADE saknar orten). Mergas koden
-- utan SQL står Hafjell utan både pris och skäl.

begin;

update resorts
set lift_pass_day_eur = 729, lift_pass_week_eur = 3589
where slug = 'hafjell' and lift_pass_currency = 'NOK'
  and lift_pass_day_eur is null and lift_pass_week_eur is null;

insert into lift_pass_prices
  (resort_slug, season, currency, day_price, week_price, product,
   day_source, week_source, source_url, captured_on, note)
select 'hafjell', '2026/2027', 'NOK', 729.00, 3589.00, '6–8 dagar',
       'ortens egen sida', 'ortens egen sida',
       'https://www.alpinco.com/sv/hafjell/skipass', '2026-12-08',
       'Nätpris för start 27 februari 2027; priset ändras med startdag. Sex, sju och åtta dagar kostar samma.'
where not exists (select 1 from lift_pass_prices where resort_slug = 'hafjell' and season = '2026/2027');

-- ── Kontroll ────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from resorts where slug = 'hafjell'
                 and lift_pass_day_eur = 729 and lift_pass_week_eur = 3589 and lift_pass_currency = 'NOK') then
    raise exception 'Hafjells pris gick inte in i resorts';
  end if;
  if not exists (select 1 from lift_pass_prices where resort_slug = 'hafjell' and season = '2026/2027'
                 and currency = 'NOK' and day_price = 729.00 and week_price = 3589.00) then
    raise exception 'lift_pass_prices saknar hafjell 2026/2027';
  end if;
end $$;

commit;
