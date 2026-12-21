-- 070 · Sälens och Vemdalens ordinarie liftkortspris omläst 2026-12-21
--
-- Läst i SkiStars bokning 2026-12-21 ("Priset gäller idag 2026-12-21"),
-- Playwright, inget köpt, SkiPass vuxen, start lördag 27.2.2027.
-- Ordinarie = "Online samma dag". Förköpet är oförändrat.
--
--            1 dag        6-8 dagar
--   Sälen    715 -> 722   3 439 -> 3 470   (förköp 650 / 3 126)
--   Vemdalen 721 -> 727   3 512 -> 3 544   (förköp 655 / 3 193)
--
-- Åre lästes samma dag och är oförändrat (835 / 4 118).
-- Barnpriser, familjepass och övriga veckor ligger i koden (PR med samma
-- datum). Ordning: kör den här filen, slå sedan ihop direkt efter.
-- Filen gör ingenting om priserna redan är ändrade.

begin;

update resorts set lift_pass_day_eur = 722, lift_pass_week_eur = 3470
where slug = 'salen' and lift_pass_day_eur = 715 and lift_pass_week_eur = 3439;
update resorts set lift_pass_day_eur = 727, lift_pass_week_eur = 3544
where slug = 'vemdalen' and lift_pass_day_eur = 721 and lift_pass_week_eur = 3512;

update public.lift_pass_prices set day_price = 722.00, week_price = 3470.00, captured_on = '2026-12-21',
  note = 'SkiStars pris online samma dag (ordinarie), start lördag 27.2.2027, omläst 2026-12-21. Förköp, köpt senast dagen före: 650 / 3 126. Veckokortet inkluderar två skiddagar i Trysil.'
where resort_slug = 'salen' and season = '2026/2027' and product = 'SkiStar Sälen';
update public.lift_pass_prices set day_price = 727.00, week_price = 3544.00, captured_on = '2026-12-21',
  note = 'SkiStars pris online samma dag (ordinarie) för start lördag 27.2.2027, omläst 2026-12-21. "6-8 dagar", 8 dagar till priset av 6. Förköp, köpt senast dagen före: 655 / 3 193. Gäller Vemdalsskalet, Björnrike och Klövsjö/Storhogna.'
where resort_slug = 'vemdalen' and season = '2026/2027' and product = 'SkiStar Vemdalen';

-- ── Kontroll före commit ──────────────────────────────────────────────
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p on p.resort_slug = r.slug and p.season = '2026/2027'
  where (r.slug, r.lift_pass_day_eur, r.lift_pass_week_eur) in (('salen', 722, 3470), ('vemdalen', 727, 3544))
    and round(p.day_price) = r.lift_pass_day_eur
    and round(p.week_price) = r.lift_pass_week_eur
    and p.captured_on = '2026-12-21';

  if ratt <> 2 then
    raise exception 'Nya priset stämmer för % av 2 orter', ratt;
  end if;
end $$;

commit;
