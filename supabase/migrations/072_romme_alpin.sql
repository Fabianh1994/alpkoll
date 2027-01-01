-- 072 · Romme Alpin läggs in och visas.
--
-- Fabian 1 januari 2027: Romme och Kungsberget byggs före sidan Skidorter
-- i Sverige. Underlaget är faktafilen orter/romme-alpin.md i projektmappen,
-- läst 2027-01-01 efter orter/MALL.md. Kärnfälten är från skiresort.com
-- (CLAUDE.md). Betygen är jämförda med Branäs, Kläppen, Stöten, Idre
-- Fjäll, Vemdalen och Ruka på sajten samma dag.
--
-- Kör i Supabase SQL Editor EFTER att koden är ute (PR:en är ihopslagen),
-- så att sidan aldrig visas utan sin kod. Allt körs i en transaktion.
--
-- skiresort.com (/romme-alpin/): "132 m - 407 m (Difference 275 m)",
-- "Total: 30 km", "Easy 18 km (60 %)", "Intermediate 6 km (20 %)",
-- "Difficult 6 km (20 %)", 16 liftar, "Total capacity 29140
-- Passengers/hour". Ingen andel konstsnö anges, bara "679 Snow cannons",
-- så snowmaking_coverage_pct = null, som för Kläppen.
-- Koordinaten är anläggningen i OpenStreetMap, 60.3913, 15.3827; Rommes
-- egen är 60º 23' 26", 15º 22' 46" (rommealpin.se, Resvägar).
-- Säsong 12–4: 19 december 2026–4 april 2027 (rommealpin.se, öppettider).
--
-- Port: Stockholm Arlanda, OSRM 221 km / 179 min. De flesta svenskar som
-- åker hit kör bil eller tar skidbuss, och det står i transport_info.
--
-- Betyg (jämförda med sajten 2027-01-01):
--   Snösäkerhet 5: toppen 407 m, under Branäs (567 m, 5). Men snökanoner
--     vid nästan alla backar, och 34 av 34 nedfarter öppna den 1 januari.
--   Nybörjare 8: 60 % lätt pist och "flera lätta nedfarter även från
--     anläggningens toppar" (rommealpin.se, Nybörjarguide). Hemavan
--     har 8 vid 63 %.
--   Mellannivå 5: 30 km, som Kläppen (26 km, 5).
--   Avancerad 5: 20 % svår pist men 275 m fallhöjd; "Nio av de 34
--     pisterna är svarta, men med 275 meters fallhöjd är de korta"
--     (pistat.se).
--   Offpist 4: ingen källa beskriver offpist. Som Kläppen och Branäs.
--   Snowpark 5: två juniorparker; "våra hopp är inte de största och mest
--     avancerade" (rommealpin.se, Juniorparker).
--   Familj 8: nybörjarområde vid hotellets dörr, tre skidband utan krav på
--     SkiPass, skidskola från tre år, lekrum. Vemdalen har 8.
--   Afterski 4: hotellet har en bar och trubadur vid nyår, men det enda
--     återkommande i programmet är Barnens Afterski (rommealpin.se, Lek
--     och aktivitet, Relax och Nyårsprogram).
--   Bykänsla 5: ett hotell och serveringar vid liftarna, ingen by. De
--     nordiska anläggningarna med stugbyar har 6.
--   Gott om plats 5: "Sex stolliftar gör att köerna oftast är korta, men
--     på helger och skollov blir det trångt både i backen och i
--     restaurangerna" (pistat.se). Läsarna på freeride.se skriver om köer
--     i högsäsong, och Romme säljer ett begränsat antal SkiPass. Ankaret
--     4 (Ischgl, Kitzbühel) är trängsel hela säsongen.
--
-- Namnen i texterna (rommealpin.se om inget annat står):
--   Romme Dal, nybörjarområdet och Ski Lodge: Nybörjarområde, "Nere i
--     Romme Dal, i direkt anslutning till Ski Lodgens entrédörr".
--   Skidbanden: Vanliga frågor, "Vill ni bara nyttja våra tre skidband
--     behövs inget förbokat SkiPass".
--   Förbokning: Vanliga frågor, "Inga SkiPass kommer att säljas på plats".
--   Holgers Hus och Annas Hus: Boende. Hotell och stugor i Borlänge:
--     Övrigt boende.
--   Skidbussarna: Skidbuss (Stockholm, Uppsala, Eskilstuna/Västerås/Sala,
--     Kumla/Örebro med flera).
--   Gratis parkering: Resvägar, "cirka 2500 gratis parkeringsplatser".
--   Tåg till Borlänge och buss eller taxi: swilderness.com och Resvägar.
--
-- Liftkort: läst i Rommes bokning 2027-01-01. Vuxen 6–8 dagar 2 590 för
-- start 27 februari (2 175 lågsäsong), dagskort 625 helg och lov. Romme
-- skriver att priset är detsamma på hemsidan och på plats, så det är
-- ordinarie pris. Ungdom 7–17 och senior 65+ 1 990. Barn 0–6 gratis.

begin;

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
  'romme-alpin', 'Romme Alpin', 'Sweden', 'Dalarna', null, 60.3913, 15.3827,
  12, 4,
  132, 407, 30,
  60, 20, 20,
  16, 29140, null,
  625, 2590, 'SEK',
  'Stockholm Arlanda', 'ARN', 221,
  179, 'med bil från flygplatsen',
  5, 8, 5, 5,
  4, 5, 8,
  4, 5, 5,
  'https://www.rommealpin.se/', 'https://www.rommealpin.se/sv/skidakning/oppna-backar-och-liftar#pistemap',
  'Romme Alpin passar dig som vill åka skidor en dag eller en helg och bor i Stockholm, Mälardalen eller Dalarna. Mer än hälften av pisten är lätt, och det finns gröna nedfarter även från topparna. Liftkortet måste du boka på nätet i förväg. Romme säljer inga på plats, och vissa dagar kan bli slutsålda. På vardagar är köerna oftast korta, men på helger och skollov blir det trångt både i backen och i restaurangerna. De svarta nedfarterna är korta, så åk till Åre om du vill åka brant. För en hel vecka är Romme fel val. Sälen har nästan tre gånger så mycket pist. Kvällsåkning finns inte. Hotellet har en bar, men den återkommande afterskin är för barnen.',
  'Romme Alpin Ski Lodge ligger i Romme Dal, med nybörjarområdet precis utanför dörren. Skidrummet har ingång från snön, och lekrummet öppnar när liftarna stänger. Hotellet bokar du hos Romme Alpin. Är ni ett större sällskap kan ni hyra ett helt hus, Holgers Hus eller Annas Hus, en bit från backen. Är det fullt finns hotell och stugor i Borlänge, och då är det enklast med egen bil.',
  'Romme Dal, Borlänge',
  'Skidbussar går från bland annat Stockholm, Uppsala, Västerås och Örebro. De är gjorda för dagsturer, och liftkortet för dagen ingår. Kör du bil är parkeringen gratis. Med tåg åker du till Borlänge och tar buss eller taxi sista biten. Bor du för långt bort för att köra är Arlanda flygplatsen att boka till, och därifrån behöver du hyrbil.',
  false
)
on conflict (slug) do nothing;

-- Prishistoriken (022): en rad per säsong och produkt.
insert into public.lift_pass_prices
  (resort_slug, season, currency, day_price, week_price, product,
   day_source, week_source, source_url, captured_on, note)
values
  ('romme-alpin', '2026/2027', 'SEK', 625, 2590, 'SkiPass',
   'ortens egen sida', 'ortens egen sida',
   'https://www.rommealpin.se/sv/skipass', '2027-01-01',
   'Ordinarie pris, vuxen 18+, läst i Rommes bokning. 6–8 dagar: 2 590 för start 13, 20 och 27 februari, 2 175 för 9 januari och mars. Dag: 625 helg och lov, 525 vardag. Ungdom 7–17 och senior 65+ 6–8 dagar 1 990 / 1 700. Barn 0–6 gratis med förbokat SkiPass. Nytt kort 60 kr.')
on conflict (resort_slug, season, product) do nothing;

-- Alla fyra bilderna ligger på Wikimedia Commons. 0 och 1 är Romme Alpins
-- egna från 2021, 2 är från 2010 och 3 från 2017. Licens och fotograf lästa
-- på filsidorna 2027-01-01.
insert into public.resort_images
  (resort_slug, position, url, width, height, source, source_page,
   license, license_url, photographer, attribution_required, alt)
values
('romme-alpin', 0, 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Romme_Alpin%2C_Solklintens_topp_feb_2021.jpg/1920px-Romme_Alpin%2C_Solklintens_topp_feb_2021.jpg', 1920, 1280, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:Romme_Alpin%2C_Solklintens_topp_feb_2021.jpg',
 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'RommeAlpin', true, 'Solklintens topp i Romme Alpin i lågt solljus, med släplift och snötyngda granar'),
('romme-alpin', 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/V%C3%A5ffelstugan_Sn%C3%B6berget_Romme_Alpin.jpg/1920px-V%C3%A5ffelstugan_Sn%C3%B6berget_Romme_Alpin.jpg', 1920, 1280, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:V%C3%A5ffelstugan_Sn%C3%B6berget_Romme_Alpin.jpg',
 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'RommeAlpin', true, 'Våffelstugan på Snöberget i Romme Alpin, ett stenhus bland snöklädda granar'),
('romme-alpin', 2, 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Romme_Alpin_-_panoramio.jpg/1920px-Romme_Alpin_-_panoramio.jpg', 1920, 1440, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:Romme_Alpin_-_panoramio.jpg',
 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'arnepetter', true, 'Stollift och skidåkare i en solig pist i Romme Alpin, med snötyngda granar bredvid'),
('romme-alpin', 3, 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Romme_Alpin_2017_03.jpg/1920px-Romme_Alpin_2017_03.jpg', 1920, 1440, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:Romme_Alpin_2017_03.jpg',
 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'I99pema', true, 'Barnområde med rullband framför hotellet Ski Lodge i Romme Alpin')
on conflict (resort_slug, position) do nothing;

-- Hjältebilden på alla ytor: image_url följer position 0.
update public.resorts r
set image_url = i.url
from public.resort_images i
where i.resort_slug = r.slug and i.position = 0
  and r.slug = 'romme-alpin';

-- Orten visas.
update public.resorts set published = true where slug = 'romme-alpin';

commit;

-- Kontroll efteråt:
--   select slug, published, image_url is not null as bild, lift_pass_week_eur
--   from resorts where slug = 'romme-alpin';
--   Förväntat: 1 rad, published = true, bild = true, 2590.
