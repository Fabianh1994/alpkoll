-- 073 · Kungsberget läggs in och visas.
--
-- Fabian 1 januari 2027: Romme och Kungsberget byggs före sidan Skidorter
-- i Sverige. Underlaget är faktafilen orter/kungsberget.md i projektmappen,
-- läst 2027-01-01 efter orter/MALL.md. Kärnfälten är från skiresort.com
-- (CLAUDE.md). Betygen är jämförda med Branäs, Kläppen, Stöten, Idre
-- Fjäll, Vemdalen och Ruka på sajten samma dag.
--
-- Kör i Supabase SQL Editor EFTER att koden är ute (PR:en är ihopslagen)
-- och efter 072, eftersom texten hänvisar till Romme Alpin.
--
-- skiresort.com (/kungsberget/): "106 m - 306 m (Difference 200 m)",
-- "Total: 11 km", "Easy 6.5 km (59 %)", "Intermediate 3 km (27 %)",
-- "Difficult 1.5 km (14 %)", 14 liftar, "Total capacity 18140
-- Passengers/hour". Ingen andel konstsnö anges, så fältet är null.
-- Koordinaten är Kungsbergets egen kartlänk (kungsberget.se, Hitta hit).
-- Säsong 12–4: premiärhelg 11–13 december 2026, säsongsavslutning 4 april
-- (kungsberget.se, öppettider).
--
-- Port: Stockholm Arlanda, OSRM 179 km / 131 min.
--
-- Betyg (jämförda med sajten 2027-01-01):
--   Snösäkerhet 4: toppen 306 m, lägst på sajten, och 13 av 24 nedfarter
--     öppna den 1 januari när Romme hade alla 34. Nytt ankare under
--     Branäs (567 m, 5).
--   Nybörjare 8: 59 % lätt pist, Björnbuseland och skidskola intill.
--   Mellannivå 4: 11 km, minst på sajten. Kläppen har 5 vid 26 km.
--   Avancerad 4: 1,5 km svår pist och 200 m fallhöjd. Som Branäs.
--   Offpist 4: ingen källa beskriver offpist. Som Kläppen och Branäs.
--   Snowpark 6: Snow Park med hopp, rails, boxar och luftkudde, och tre
--     mindre parker (pistat.se, kungsberget.se).
--   Familj 8: barnområde, boende på gångavstånd till liftarna, lekrum och
--     skidskola vid barnområdet. Vemdalen har 8.
--   Afterski 5: afterski på lördagar 15–17 i Karins Burgeria. Som Branäs
--     och Kläppen.
--   Bykänsla 6: stugor och lägenheter kring liftarna, regeln från omgång 6.
--   Gott om plats 5: "På helger och lov blir det kö, mest i Sydbackarna"
--     (pistat.se), och läsarna på freeride.se nämner liftköer.
--
-- Namnen i texterna (kungsberget.se om inget annat står):
--   Björnbuseland: Kul på snö, "Vårt uppskattade familjeområde". Nintendo
--     Land: Backar och väder och pistat.se, "en belyst nedfart genom skogen
--     med figurer från Mario-spelen".
--   Karins Burgeria: Afterski, "Vi kör afterski på lördagar kl. 15–17".
--   Boendeområdena: Boendeområden. Björnstugorna "precis vid
--     Björnbuseland", Verandan likaså,
--     Kungslodgen "precis bredvid Västliftarna som tar dig ända upp till
--     toppen", Hyllan "glida direkt ut till Västliftarna", Ski Lodge
--     "restaurang i samma byggnad".
--   Kvällsåkning: öppettider, torsdagar till 21 från 7 januari 2027.
--   Kungsbergsbussen och buss 43: Hitta hit, Kungsbergsbussen ("Priser
--     inklusive liftkort, ToR") och helgtidtabellen på lanstrafik.se. Parkering: Dagstur, "gott om
--     parkering precis vid backen".
--
-- Liftkort: prislistan 26/27, samma pris på nätet och på plats. Vuxen 6–8
-- dagar 2 205 hela säsongen, dagskort 575 helg och 540 vardag. Ungdom
-- 7–17 och senior 65+ 1 765. Barn 0–6 gratis, kortet kostar 55 kr.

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
  'kungsberget', 'Kungsberget', 'Sweden', 'Gästrikland', null, 60.7600, 16.4964,
  12, 4,
  106, 306, 11,
  59, 27, 14,
  14, 18140, null,
  575, 2205, 'SEK',
  'Stockholm Arlanda', 'ARN', 179,
  131, 'med bil från flygplatsen',
  4, 8, 4, 4,
  4, 6, 8,
  5, 6, 5,
  'https://www.kungsberget.se/', 'https://www.kungsberget.se/pistkarta/',
  'Kungsberget passar dig som åker med små barn och vill ha nära till snön. Från boendet går du till liftar och restauranger, och mer än hälften av pisten är lätt. Björnbuseland är ett eget område för de minsta, och i nedfarten Nintendo Land åker barnen genom skogen bland figurer från Mario-spelen. Åker du redan bra räcker Kungsberget en dag eller två. Romme Alpin har nästan tre gånger så mycket pist, och Sälen passar bättre för en hel vecka. Vill du vara säker på att mycket är öppet tidigt på säsongen är Kungsberget också fel val. Vid nyår 2027 var ungefär hälften av nedfarterna öppna, medan Romme Alpin hade öppnat alla. Afterski är det på lördagar i Karins Burgeria, och på torsdagar är det kvällsåkning från januari.',
  'Med små barn passar Björnstugorna och Verandan, som ligger vid Björnbuseland. Kungslodgen och Hyllan ligger vid Västliftarna, som går till toppen. I Ski Lodge mitt i anläggningen finns restaurang i samma hus. Boendet bokar du hos Kungsberget.',
  'Björnbuseland, Västliftarna, centrum',
  'Kungsbergsbussen går från Cityterminalen i Stockholm på lördagar. Den är gjord för dagsturer, och liftkortet kan ingå i priset. Kör du bil finns parkering precis vid backen. Med tåg åker du till Sandviken, och därifrån går buss 43 till Kungsberget. På helgen går bara några turer om dagen, så kolla tidtabellen först. Bor du för långt bort för att köra är Arlanda flygplatsen att boka till, och därifrån behöver du hyrbil.',
  false
)
on conflict (slug) do nothing;

-- Prishistoriken (022): en rad per säsong och produkt.
insert into public.lift_pass_prices
  (resort_slug, season, currency, day_price, week_price, product,
   day_source, week_source, source_url, captured_on, note)
values
  ('kungsberget', '2026/2027', 'SEK', 575, 2205, 'Liftkort',
   'ortens egen sida', 'ortens egen sida',
   'https://www.kungsberget.se/skidakning-i-kungsberget/liftkort/', '2027-01-01',
   'Ordinarie pris, vuxen 18+, prislista 26/27. 6–8 dagar 2 205 hela säsongen. Dag: 575 helg, 540 vardag. Ungdom 7–17 och senior 65+ 6–8 dagar 1 765. Barn 0–6 gratis. Oladdat kort 55 kr. Premiärhelgen 11–13 december halva priset.')
on conflict (resort_slug, season, product) do nothing;

-- Bilderna är från 2007 och 2008. Wikimedia Commons har inga nyare med fri
-- licens. Båda är släppta som public domain av fotografen. Licens och
-- fotograf lästa på filsidorna 2027-01-01. Kvällsbilden är hjältebild, för
-- hoppet säger fel sak på en sida som mest riktar sig till barnfamiljer.
insert into public.resort_images
  (resort_slug, position, url, width, height, source, source_page,
   license, license_url, photographer, attribution_required, alt)
values
('kungsberget', 0, 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Sn%C3%B6l%C3%A4ggning_Kungsberget.jpg/1920px-Sn%C3%B6l%C3%A4ggning_Kungsberget.jpg', 1920, 1440, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:Sn%C3%B6l%C3%A4ggning_Kungsberget.jpg',
 'Public domain', null, 'ANDRUN1', false, 'Snökanoner sprutar snö i Kungsbergets upplysta backar på kvällen'),
('kungsberget', 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Stor_landning_i_Kungsberget.JPG/1920px-Stor_landning_i_Kungsberget.JPG', 1920, 1440, 'wikimedia',
 'https://commons.wikimedia.org/wiki/File:Stor_landning_i_Kungsberget.JPG',
 'Public domain', null, 'ANDRUN1', false, 'Backe med ett stort hopp i Kungsberget en solig dag, med granskog på sidorna')
on conflict (resort_slug, position) do nothing;

-- Hjältebilden på alla ytor: image_url följer position 0.
update public.resorts r
set image_url = i.url
from public.resort_images i
where i.resort_slug = r.slug and i.position = 0
  and r.slug = 'kungsberget';

-- Orten visas.
update public.resorts set published = true where slug = 'kungsberget';

commit;

-- Kontroll efteråt:
--   select slug, published, image_url is not null as bild, lift_pass_week_eur
--   from resorts where slug = 'kungsberget';
--   Förväntat: 1 rad, published = true, bild = true, 2205.
