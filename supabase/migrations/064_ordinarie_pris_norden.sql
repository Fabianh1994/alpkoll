-- 064 · Ordinarie pris för alla orter
--
-- Beslut av Fabian 2026-12-08 (efter tio testläsare): prislistan jämför
-- alla orter på ordinarie pris, och fjällens lägre pris på nätet i förväg
-- står bredvid. Förköpspriserna ligger i koden (VERIFIERADE.forkop i
-- lib/liftkortspriser.js), inte här.
--
-- Före detta stod SkiStars fem orter med förköpspris och Idre, Kläppen,
-- Funäsfjällen och Levi med ordinarie pris. Idre med flera har redan
-- ordinarie pris i databasen; här ändras bara SkiStar, och läsdatum och
-- noter för de fyra andra.
--
-- SkiStar lästes 2026-12-08 i webbläsare (Playwright, inget köpt), SkiPass
-- framklickat från ortens kategorisida, start lördag 27.2.2027, vuxen.
-- Ordinarie = "Online samma dag" / "På nett samme dag":
--   Sälen    1 dag 650 | 715 SEK   6-8 dagar 3 126 | 3 439 SEK
--   Åre      1 dag 759 | 835 SEK   6-8 dagar 3 744 | 4 118 SEK
--   Trysil   1 dag 775 | 852 NOK   6-8 dager 3 806 | 4 186 NOK
--   Hemsedal 1 dag 775 | 852 NOK   6-8 dager 3 769 | 4 146 NOK
-- (dagskorten lästa 2026-12-07, veckokorten 2026-12-07 och 2026-12-08)
-- Vemdalen får ordinarie pris redan i 063.
--
-- Ordning: kör 063, sedan 064, och slå ihop direkt efter. Utan den nya
-- koden visar sajten SkiStars ordinarie pris utan förköpet bredvid, men
-- inget blir fel.

begin;

update resorts set lift_pass_day_eur = 715, lift_pass_week_eur = 3439
where slug = 'salen' and lift_pass_day_eur = 650 and lift_pass_week_eur = 3126;
update resorts set lift_pass_day_eur = 835, lift_pass_week_eur = 4118
where slug = 'are' and lift_pass_day_eur = 759 and lift_pass_week_eur = 3744;
update resorts set lift_pass_day_eur = 852, lift_pass_week_eur = 4186
where slug = 'trysil' and lift_pass_day_eur = 775 and lift_pass_week_eur = 3806;
update resorts set lift_pass_day_eur = 852, lift_pass_week_eur = 4146
where slug = 'hemsedal' and lift_pass_day_eur = 775 and lift_pass_week_eur = 3769;

update public.lift_pass_prices set day_price = 715.00, week_price = 3439.00, captured_on = '2026-12-08',
  note = 'SkiStars pris online samma dag (ordinarie), start lördag 27.2.2027. Förköp, köpt senast dagen före: 650 / 3 126. Veckokortet inkluderar två skiddagar i Trysil.'
where resort_slug = 'salen' and season = '2026/2027' and product = 'SkiStar Sälen';
update public.lift_pass_prices set day_price = 835.00, week_price = 4118.00, captured_on = '2026-12-08',
  note = 'SkiStars pris online samma dag (ordinarie), start lördag 27.2.2027. Förköp, köpt senast dagen före: 759 / 3 744.'
where resort_slug = 'are' and season = '2026/2027' and product = 'SkiStar Åre';
update public.lift_pass_prices set day_price = 852.00, week_price = 4186.00, captured_on = '2026-12-08',
  note = 'SkiStars norska sida, pris på nett samme dag (ordinarie), start lördag 27.2.2027. Förköp: 775 / 3 806 NOK.'
where resort_slug = 'trysil' and season = '2026/2027' and product = 'SkiStar Trysil';
update public.lift_pass_prices set day_price = 852.00, week_price = 4146.00, captured_on = '2026-12-08',
  note = 'SkiStars norska sida, pris på nett samme dag (ordinarie), start lördag 27.2.2027. Förköp: 775 / 3 769 NOK.'
where resort_slug = 'hemsedal' and season = '2026/2027' and product = 'SkiStar Hemsedal';

-- De fyra som redan har ordinarie pris: lästa om 2026-12-08.
update public.lift_pass_prices set captured_on = '2026-12-08',
  note = 'Ordinarie pris för start 27.2.2027. Förköp på nätet mer än 40 dagar före: 671 / 2 827 (10 %). Sex, sju och åtta dagar kostar samma.'
where resort_slug = 'idre-fjall' and season = '2026/2027' and week_price = 3142;
update public.lift_pass_prices set captured_on = '2026-12-08',
  note = 'Ordinarie pris för start 27.2.2027, vuxen 16–64 år. 6–8 dagar samma pris. Förköp: 621 / 2 961 fram till 30 dagar före (10 %), 5 % fram till 10 dagar före. Barn 0–7 år gratis.'
where resort_slug = 'klappen' and season = '2026/2027' and week_price = 3290;
update public.lift_pass_prices set captured_on = '2026-12-08',
  note = 'Ett pris hela säsongen, vuxen från 18 år, 6–8 dagar samma pris. Early Bird 15 % för 6–14 dagar köpta minst 30 dagar före: 2 661. Dagskortet har ingen förköpsrabatt. I kassan tillkommer 55 kr per kort.'
where resort_slug = 'funasfjallen' and season = '2026/2027' and week_price = 3130;
update public.lift_pass_prices set captured_on = '2026-12-08',
  note = 'Kassapris (ordinarie), samma hela säsongen. Online minst 14 dagar före: 57,00 / 255,60 € (5 %).'
where resort_slug = 'levi' and season = '2026/2027' and week_price = 269;

-- ── Kontroll före commit ──────────────────────────────────────────────
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p on p.resort_slug = r.slug and p.season = '2026/2027'
  where (r.slug, r.lift_pass_day_eur, r.lift_pass_week_eur) in (
          ('salen', 715, 3439), ('are', 835, 4118), ('trysil', 852, 4186), ('hemsedal', 852, 4146),
          ('idre-fjall', 745, 3142), ('klappen', 690, 3290), ('funasfjallen', 655, 3130), ('levi', 60, 269))
    and round(p.day_price) = r.lift_pass_day_eur
    and round(p.week_price) = r.lift_pass_week_eur
    and p.captured_on = '2026-12-08';

  if ratt <> 8 then
    raise exception 'Ordinarie pris stämmer för % av 8 orter', ratt;
  end if;
end $$;

commit;
