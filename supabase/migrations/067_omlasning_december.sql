-- 067 · Liftkortspriserna omlästa 2026-12-08
--
-- Alla orter i prislistan lästes om på ortens eller liftbolagets egen sida
-- 2026-12-08, start lördag 27.2.2027 (rapporter och citat i
-- /mnt/project-files/alpkoll/pressutskick/omlasning-dec/). Tre priser har
-- ändrats; för resten flyttas bara läsdatumet fram, och bara där talet i
-- tabellen är det som lästes i dag.
--
-- Ändrade:
--   Laax      6 dagar 440 -> 452 CHF (dynamiskt, shop.laax.com, 27.2–4.3)
--   Engelberg 6 dagar 302 -> 304,50 CHF (dynamiskt, shop.titlis.ch)
--   Madonna di Campiglio 6 dagar 435 -> 445 €: sex dagar som innehåller en
--     söndag kostar 10 € mer, och referensveckan börjar en lördag.
--
-- Inte omlästa: Cortina d'Ampezzo (Dolomiti Superskis kalkylator stoppar
-- robotar) och Idre Fjäll (läst 2026-12-08 i 064). Hemavan lästes för
-- fel startdag och behåller sitt datum.
--
-- Ordning: kör efter 063 och 064 (065 och 066 är redan körda). Slå ihop direkt efter.

begin;

update resorts set lift_pass_week_eur = 452 where slug = 'laax' and lift_pass_week_eur = 440;
update resorts set lift_pass_week_eur = 305 where slug = 'engelberg' and lift_pass_week_eur = 302;
update resorts set lift_pass_week_eur = 445 where slug = 'madonna-di-campiglio' and lift_pass_week_eur = 435;

update public.lift_pass_prices set week_price = 452.00, captured_on = '2026-12-08'
where resort_slug = 'laax' and season = '2026/2027' and week_price = 440;
update public.lift_pass_prices set week_price = 304.50, captured_on = '2026-12-08'
where resort_slug = 'engelberg' and season = '2026/2027' and week_price = 302;
update public.lift_pass_prices set week_price = 445.00, captured_on = '2026-12-08',
  note = coalesce(note, '') || ' Omläst 2026-12-08: start lördag 27.2 ger 445 (söndagsregeln, +10 €).'
where resort_slug = 'madonna-di-campiglio' and season = '2026/2027' and week_price = 435;

-- Oförändrade, omlästa samma dag. Talet i parentes är det som lästes.
update public.lift_pass_prices p set captured_on = '2026-12-08'
from (values
  ('branas', 2710), ('riksgransen', 2673), ('voss', 2750), ('geilo', 3174), ('ruka', 269),
  ('hafjell', 3589),
  ('mayrhofen', 399), ('kitzbuehel', 423), ('bad-gastein', 433), ('solden', 469), ('obergurgl', 469),
  ('saalbach', 440), ('st-anton', 468), ('ischgl', 385), ('zell-am-see-kaprun', 440), ('lech-zuers', 468),
  ('les-arcs', 368), ('la-plagne', 370), ('courchevel', 421), ('meribel', 421), ('val-thorens', 421),
  ('les-deux-alpes', 333), ('serre-chevalier', 345), ('val-d-isere', 468), ('tignes', 468),
  ('alpe-d-huez', 337), ('chamonix', 373),
  ('saas-fee', 419), ('st-moritz', 455), ('verbier', 409), ('zermatt', 574), ('grandvalira', 396),
  ('alta-badia', 421), ('cervinia', 465), ('livigno', 375)
) as v(slug, vecka)
where p.resort_slug = v.slug and p.season = '2026/2027' and round(p.week_price) = v.vecka;

-- ── Kontroll före commit ──────────────────────────────────────────────
-- Inga resorts-rader får skilja från sin lift_pass_prices-rad för de tre
-- ändrade orterna.
do $$
declare
  ratt int;
begin
  select count(*) into ratt
  from resorts r
  join public.lift_pass_prices p on p.resort_slug = r.slug and p.season = '2026/2027'
  where (r.slug, r.lift_pass_week_eur) in (('laax', 452), ('engelberg', 305), ('madonna-di-campiglio', 445))
    and round(p.week_price) = r.lift_pass_week_eur and p.captured_on = '2026-12-08';
  if ratt <> 3 then
    raise exception 'De ändrade priserna stämmer för % av 3 orter', ratt;
  end if;
end $$;

commit;
