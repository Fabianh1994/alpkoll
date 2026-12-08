-- 064 · Förköpspris för de nordiska orterna
--
-- Beslut av Fabian 2026-12-08: prislistan visar förköpspris för alla
-- nordiska orter, som den redan gör för SkiStar. Före detta visades
-- SkiStar med förköpspris men Idre Fjäll, Kläppen, Funäsfjällen och Levi
-- med ordinarie pris, så att Sälen såg billigare ut än Idre fast Idre är
-- billigare för den som köper i förväg.
--
-- Regel: priset på ortens egen bokning, vuxen, start lördag 27.2.2027,
-- läst i december. Ordinarie pris står kvar i noten på raden i
-- lift_pass_prices.
--
-- Lästa 2026-12-08 i webbläsare (Playwright, inget köpt):
--
--   Idre Fjäll, idrefjall.se/boka, Idre Fjäll Skipass 16–64 år:
--     6–8 dagar "2 827 SEK | 3 142 SEK", 1 dag "671 SEK | 745 SEK".
--     Rabatt: 5 % på nätet, 10 % mer än 40 dagar före ankomst.
--   Kläppen, klappen.se/boka/skipass?s=2027-02-27, Vuxen (16-64 år):
--     "Skipass, 6-8 Dagar … 2 961 SEK | -329 SEK | Ord. pris 3 290 SEK",
--     "Skipass, 1 Dag … 621 SEK | -69 SEK | Ord. pris 690 SEK".
--     "Få 10 % lägre pris fram till 30 dagar före ankomst och 5 % lägre
--     pris fram till 10 dagar före ankomst."
--   Funäsfjällen, Tänndalens bokning hamra.r360online.se, Fjällpass
--     Veckokort 6-8 dagar, "Vuxen, Alpint | 18 - 64 år | 2 661 SEK |
--     3 130 SEK". Early Bird 15 % gäller 6–14 dagar köpta minst 30 dagar
--     före. Dagskortet har ingen förköpsrabatt: 655 är webbpriset
--     (funasfjallen.se, "Vid köp över disk vintertid tillkommer 55 SEK").
--   Levi, levi.fi, "SKI PASS PRICES ON WINTER SEASON 2026-2027", kolumnen
--     "Online(>14 days)": 1 dag 57,00 €, 6 dagar 255,60 €. "you'll get 5%
--     off the regular price for the period 1 December 2026–2 May 2027".
--
-- Branäs och Riksgränsen har ett pris och ingen förköpsrabatt på
-- veckokortet. Voss och Geilo visar redan nätpris. Hemavan och Ruka läggs
-- till när Fabian läst dem (Cloudflare stoppar oss).
--
-- Myrkdalen: "Hverdagskupp" gäller bara 1–3-dagarskort på vardagar och
-- rör inte sexdagarspriset.
--
-- Ordning: kör SQL:en och slå ihop direkt efter varandra. Priserna slår
-- igenom på sajten inom en timme, och den gamla koden kallar dem
-- ordinarie pris och beskriver Idres och Levis rabatt som om den kom ovanpå.

begin;

update resorts set lift_pass_day_eur = 671, lift_pass_week_eur = 2827
where slug = 'idre-fjall' and lift_pass_day_eur = 745 and lift_pass_week_eur = 3142;

update resorts set lift_pass_day_eur = 621, lift_pass_week_eur = 2961
where slug = 'klappen' and lift_pass_day_eur = 690 and lift_pass_week_eur = 3290;

update resorts set lift_pass_week_eur = 2661
where slug = 'funasfjallen' and lift_pass_day_eur = 655 and lift_pass_week_eur = 3130;

-- resorts lagrar heltal (019, 042: "464,50 står som 465"), så 255,60 blir
-- 256 här och står exakt i lift_pass_prices.
update resorts set lift_pass_day_eur = 57, lift_pass_week_eur = 256
where slug = 'levi' and lift_pass_day_eur = 60 and lift_pass_week_eur = 269;

update public.lift_pass_prices
set day_price = 671.00, week_price = 2827.00, captured_on = '2026-12-08',
    note = 'Förköpspris på nätet för start 27.2.2027, köpt mer än 40 dagar före (10 % rabatt). Ordinarie 745 / 3 142. Sex, sju och åtta dagar kostar samma.'
where resort_slug = 'idre-fjall' and season = '2026/2027' and product = 'Idre Fjäll Skipass';

update public.lift_pass_prices
set day_price = 621.00, week_price = 2961.00, captured_on = '2026-12-08',
    note = 'Förköpspris på nätet för start 27.2.2027, köpt mer än 30 dagar före (10 % rabatt). Ordinarie 690 / 3 290.'
where resort_slug = 'klappen' and season = '2026/2027' and product = 'Skipass';

update public.lift_pass_prices
set week_price = 2661.00, captured_on = '2026-12-08',
    note = 'Veckokortet med Early Bird, 15 % för 6–14 dagar köpta minst 30 dagar före; ordinarie webbpris 3 130. Dagskortet 655 har ingen förköpsrabatt. I kassan tillkommer 55 kr per kort.'
where resort_slug = 'funasfjallen' and season = '2026/2027' and product = 'Fjällpass Lift';

update public.lift_pass_prices
set day_price = 57.00, week_price = 255.60, captured_on = '2026-12-08',
    note = 'Pris på nätet minst 14 dagar före, 5 % under kassapriset 60,00 / 269,00. Nätet utan förköp: 58,80 / 263,60.'
where resort_slug = 'levi' and season = '2026/2027' and product = 'Levi';

-- SkiStar: talen lästes om 2026-12-08 (start 27.2.2027, förköp) och är
-- oförändrade. Ortsidan visar nu när priset lästes, så datumet flyttas
-- fram, men bara där talet i tabellen är det som lästes i dag.
update public.lift_pass_prices set captured_on = '2026-12-08'
where season = '2026/2027' and (resort_slug, round(week_price)) in (
  ('salen', 3126), ('are', 3744), ('vemdalen', 3193), ('trysil', 3806), ('hemsedal', 3769));

-- ── Kontroll före commit ──────────────────────────────────────────────
-- Alla fyra orterna ska ha de nya talen i båda tabellerna. Annars
-- avbryts transaktionen och ingenting ändras.
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p
    on p.resort_slug = r.slug and p.season = '2026/2027'
  where (r.slug, r.lift_pass_day_eur, r.lift_pass_week_eur) in (
          ('idre-fjall', 671, 2827), ('klappen', 621, 2961),
          ('funasfjallen', 655, 2661), ('levi', 57, 256))
    and round(p.day_price) = r.lift_pass_day_eur
    and round(p.week_price) = r.lift_pass_week_eur
    and p.captured_on = '2026-12-08';

  if ratt <> 4 then
    raise exception 'Förköpspriserna stämmer för % av 4 orter', ratt;
  end if;
end $$;

commit;
