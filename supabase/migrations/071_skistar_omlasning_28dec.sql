-- 071 · Åres ordinarie liftkortspris omläst 2026-12-28
--
-- Läst i SkiStars bokning 2026-12-28 ("Priset gäller idag 2026-12-28"),
-- Playwright, inget köpt, SkiPass vuxen, start lördag 27.2.2027.
-- Ordinarie = "Online samma dag". Förköpen är oförändrade.
--
--              1 dag          6-8 dagar
--   Åre        835 -> 843     4 118 -> 4 156 SEK   (förköp 759 / 3 744)
--   Trysil     852            4 186 NOK, oförändrat (förköp 775 / 3 806)
--   Hemsedal   852            4 146 NOK, oförändrat (förköp 775 / 3 769)
--
-- För Trysil och Hemsedal ändras bara datumet då priset lästes. Barnpriser
-- och övriga veckor ligger i koden (PR med samma datum). Ordning: kör den
-- här filen, slå sedan ihop direkt efter. Filen kan köras flera gånger.

begin;

update resorts set lift_pass_day_eur = 843, lift_pass_week_eur = 4156
where slug = 'are' and lift_pass_day_eur = 835 and lift_pass_week_eur = 4118;

update public.lift_pass_prices set day_price = 843.00, week_price = 4156.00, captured_on = '2026-12-28',
  note = 'SkiStars pris online samma dag (ordinarie), start lördag 27.2.2027, omläst 2026-12-28. Förköp, köpt senast dagen före: 759 / 3 744.'
where resort_slug = 'are' and season = '2026/2027' and product = 'SkiStar Åre';
update public.lift_pass_prices set captured_on = '2026-12-28'
where resort_slug = 'trysil' and season = '2026/2027' and product = 'SkiStar Trysil'
  and day_price = 852 and week_price = 4186;
update public.lift_pass_prices set captured_on = '2026-12-28'
where resort_slug = 'hemsedal' and season = '2026/2027' and product = 'SkiStar Hemsedal'
  and day_price = 852 and week_price = 4146;

-- ── Kontroll före commit ──────────────────────────────────────────────
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p on p.resort_slug = r.slug and p.season = '2026/2027'
  where (r.slug, r.lift_pass_day_eur, r.lift_pass_week_eur) in (('are', 843, 4156), ('trysil', 852, 4186), ('hemsedal', 852, 4146))
    and round(p.day_price) = r.lift_pass_day_eur
    and round(p.week_price) = r.lift_pass_week_eur
    and p.captured_on = '2026-12-28';

  if ratt <> 3 then
    raise exception 'Priset stämmer för % av 3 orter', ratt;
  end if;
end $$;

commit;
