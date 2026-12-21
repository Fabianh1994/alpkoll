-- 069 · Stöten läggs in och visas.
--
-- Styrelsens förslag 3 den 21 december 2026, som Fabian sade ja till:
-- Stöten före Romme. Stöten syns redan i Google utan egen sida, och
-- "liftkort stöten" har 1 000 sökningar i månaden (2 900 i januari),
-- "pistkarta stöten" 720 (sökordskartan 22 november).
--
-- Underlaget är faktafilen orter/stoten.md i projektmappen, 2026-12-21,
-- skriven efter orter/MALL.md. Varje tal i kärnfälten är från
-- skiresort.com (CLAUDE.md), och betygen är jämförda med Sälen, Kläppen,
-- Idre Fjäll och Branäs på sajten samma dag.
--
-- Slugen stoten förekommer inte i någon tidigare migration. Därför insert.
--
-- Kör i Supabase SQL Editor EFTER att koden är ute (PR:en är ihopslagen),
-- så att sidan aldrig visas utan sin kod. Allt körs i en transaktion.

begin;

-- ── Stöten ────────────────────────────────────────────────────────────
--
-- skiresort.com: "Stöten" (/stoeten/), "438 m - 830 m (Difference 392 m)",
-- "Total: 42.5 km", "Easy 32.5 km (77 %)", "Intermediate 6 km (14 %)",
-- "Difficult 4 km (9 %)", "Number of ski lifts 27", "Total capacity 28557
-- Passengers/hour", "60 % of the slopes have snow-making capabilities".
-- Pisten lagras i hela kilometer som alla orter (040): 42,5 blir 43.
-- Egen post hos skiresort och eget liftkort; SkiStars SkiPass gäller inte.
-- Ingen lift till SkiStars områden. ski_area = null.
-- Koordinaten är Stötens egen: "N61º 15.984, E12º 53.320" (stoten.se,
-- Så reser du till Stöten). region = 'Dalarna' som Sälen och Kläppen.
-- Säsong 12–4: "Säsongen 2026/2027 är 10 december – 11 april" (stoten.se,
-- öppettider).
--
-- Port: Scandinavian Mountains, OSRM 20 km / 20 min från terminalen, samma
-- punkt som Kläppen. Stöten skriver 18 minuter med transferbussen.
--
-- Betyg (jämförda med sajten 2026-12-21):
--   Snösäkerhet 6: toppen 830 m, 60 % konstsnö, skiresort 5/5. Som Sälen
--     (887 m) och Idre Fjäll (890 m); Kläppen 5 vid 655 m.
--   Nybörjare 9: 77 % lätt pist, skiresort 5/5 "Almost the entire ski
--     area can be explored on very easy and easy slopes". Som Kläppen och
--     Idre Fjäll.
--   Mellannivå 6: 42,5 km, som Idre Fjäll (41 km).
--   Avancerad 5 och offpist 5: 9 % svart pist, skiresort 3/5 "a few
--     challenging and difficult slopes"; tre skiroutes (stoten.se). Som
--     Sälen och Idre Fjäll.
--   Snowpark 7: skiresort 4/5, två hopplinjer och jibbpark; Kläppen har 8
--     med 5/5 och nationalarenan.
--   Familj 10, som Kläppen och Sälen: Freerides läsare röstade fram Stöten
--     till Sveriges bästa skidort för barnfamiljer 2021, 2022 och 2024
--     (stoten.se/skidakning-stoten/, freeride.se/tag/sveriges-basta/),
--     skiresort 5/5 "fully geared towards families", barn till och med sex
--     år gratis. Kläppen fick 10 på samma tre skäl i 050.
--   Afterski 5: skiresort 3/5, "tends to be more relaxed". Som Kläppen.
--     Brasseriet har afterski varje eftermiddag och Tipi Bar har öppet
--     torsdag–lördag kväll (stoten.se, öppettider).
--   Bykänsla 6: anläggning kring liftarna, regeln från omgång 6.
--   Gott om plats 7: som Sälen och Kläppen; bara en äldre källa (Ski
--     Safari 2017) beskriver tomma backar.
--
-- Namnen i texterna:
--   Stötentorget, skidhyran och Brasseriet: stoten.se/oppettider ("Stöten
--     Ski Shop Stötentorget Shop och hyra", "Brasseriet Afterski"),
--     skiresort apres-ski ("At the Stötentorget valley station").
--   Soltorget: stoten.se/skidakning-stoten/ "På Soltorget väntar
--     familjevänliga nedfarter och aktiviteter för barn". Lill Haren: samma
--     sida, "Lill Haren och andra gröna nedfarter".
--   Skidtorget och Älvan: samma sida, "vid Skidtorget – inklusive …
--     Älvan". Sexstolen: skiresort ski-lifts "Skidtorget (YOC 2026) 6pers.".
--   Tipi Bar: stoten.se/oppettider "Tipi Bar Bar Torsdag 17.00–00.00 …
--     Fredag och lördag 17.00–01.00".
--   Fjällexpressen: hållplatsen "Sälen Stöten, Centrumanläggningen"
--     (fjallexpressen.se). Snälltågets buss: "Stötentorget 17.50"
--     (snalltaget.se/tag-till-salen). Transferbussen: "tillgänglig vid
--     samtliga ankommande flyg" (stoten.se/magasin/flyg-till-salen/).
--
-- Liftkort: Stötens prislista 2026/27, nätpris (sidan säger att det
-- alltid är billigare på nätet än på plats; priset på plats står inte).
-- Dagskort sportlov v7–9: 636. Sex dagar: prislistan anger "2 371–2 995"
-- och sportlovstabellen visar bara 1, 3 och 7 dagar, där sportlovet är
-- seriens högsta nivå (636, 1 903, 3 120). 2 995 är därför den högsta
-- nivån, härledd, och kontrolleras i bokningen för start 27.2.2027.
-- Vuxen 18+, ungdom 7–17, barn 0–6 gratis med hjälm och keycard.

insert into resorts (
  slug, name, country, region, ski_area, latitude, longitude,
  season_start_month, season_end_month,
  altitude_base, altitude_top, total_pistes_km,
  blue_percent, red_percent, black_percent,
  total_lifts, lift_capacity_per_hour, snowmaking_coverage_pct,
  lift_pass_day_eur, lift_pass_week_eur, lift_pass_currency,
  nearest_airport, nearest_airport_code, airport_distance_km,
  transfer_minutes, transfer_note,
  snow_guarantee_score, beginner_score, intermediate_score, expert_score,
  off_piste_score, snowpark_score, family_friendly_score,
  apres_ski_score, village_charm_score, crowd_score,
  resort_url, piste_map_url,
  notes, where_to_stay, accommodation_zone, transport_info,
  published
) values (
  'stoten', 'Stöten', 'Sweden', 'Dalarna', null, 61.2664, 12.8887,
  12, 4,
  438, 830, 43,
  77, 14, 9,
  27, 28557, 60,
  636, 2995, 'SEK',
  'Scandinavian Mountains', 'SCR', 20,
  20, 'med bil från flygplatsen',
  6, 9, 6, 5,
  5, 7, 10,
  5, 6, 7,
  'https://www.stoten.se/', 'https://www.stoten.se/pistkarta/',
  'Stöten passar dig som åker med barn eller lär dig åka. Det mesta av pisten är lätt, nästan hela området går att åka i lätta nedfarter, och barn till och med sex år åker gratis med hjälm. Stöten har eget liftkort, och SkiStars SkiPass gäller inte här. Vill du åka brant är Stöten fel val. Fallhöjden är liten, och Åre har mer än dubbelt så mycket. Vill du ha ny pist varje dag en hel vecka är Stöten också fel val. SkiStars fyra områden i Sälen har ungefär dubbelt så mycket pist, men kräver ett annat liftkort. Afterskin är i Brasseriet på Stötentorget, och Tipi Bar har öppet på kvällen torsdag till lördag. Vill du gå ut fler kvällar i veckan passar Åre bättre.',
  'Vid Stötentorget finns liftar, skidhyra och Brasseriet. Med små barn passar Soltorget, där de familjevänliga nedfarterna och barnens aktiviteter finns. Vid Skidtorget ligger de brantare backarna, bland dem Älvan, och där går den nya sexstolsliften.',
  'Stötentorget, Soltorget, Skidtorget',
  'Under vintersäsongen stannar Fjällexpressen i Stöten. Med tåg åker du till Mora och tar bussen sista biten. Snälltågets buss från Mora stannar i Stöten på lördagar. Flyger du är Scandinavian Mountains Airport porten, och en transferbuss går vid alla ankommande flyg.',
  false
)
on conflict (slug) do nothing;

-- Prishistoriken (022): en rad per säsong och produkt.
insert into public.lift_pass_prices
  (resort_slug, season, currency, day_price, week_price, product,
   day_source, week_source, source_url, captured_on, note)
values
  ('stoten', '2026/2027', 'SEK', 636, 2995, 'SkiPass',
   'ortens egen sida', 'ortens egen sida',
   'https://www.stoten.se/skidakning/skipass/', '2026-12-21',
   'Nätpris, vuxen 18+. Dag: sportlov v7–9 (14 feb–7 mar 2027). Sex dagar: prislistans högsta nivå 2 995 (spann 2 371–2 995); sportlovet är högsta nivån för 1, 3 och 7 dagar. Stötens veckokort 7 dagar: 3 120 på sportlovet. Ungdom 7–17 sex dagar 2 352. Barn 0–6 gratis med hjälm och keycard (65 kr).')
on conflict (resort_slug, season, product) do nothing;

-- Bilderna: hjältebild på position 0 (soligt, pist med snöklädda granar
-- och utsikt mot fjällen, tagen i Stöten 25 feb 2013), kvällsbilden på 1.
-- Licens och fotograf lästa på filsidorna 2026-12-21.
insert into public.resort_images
  (resort_slug, position, url, width, height, source, source_page,
   license, license_url, photographer, attribution_required, alt)
values
('stoten', 0, 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/St%C3%B6ten_-_panoramio_%281%29.jpg/1920px-St%C3%B6ten_-_panoramio_%281%29.jpg', 1920, 1280, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:St%C3%B6ten_-_panoramio_(1).jpg',
 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'Fanny S Forsdik', true, 'Pist med snöklädda granar högt upp i Stöten, med utsikt över skog och fjäll'),
('stoten', 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/St%C3%B6ten_-_panoramio.jpg/1920px-St%C3%B6ten_-_panoramio.jpg', 1920, 1280, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:St%C3%B6ten_-_panoramio.jpg',
 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'Fanny S Forsdik', true, 'Utsikt från backen i Stöten över skog och fjäll i kvällsljus')
on conflict (resort_slug, position) do nothing;

-- Hjältebilden på alla ytor: image_url följer position 0.
update public.resorts r
set image_url = i.url
from public.resort_images i
where i.resort_slug = r.slug and i.position = 0
  and r.slug = 'stoten';

-- Orten visas.
update public.resorts set published = true where slug = 'stoten';

commit;

-- Kontroll efteråt:
--   select slug, published, image_url is not null as bild, lift_pass_week_eur
--   from resorts where slug = 'stoten';
--   Förväntat: 1 rad, published = true, bild = true, 2995.
