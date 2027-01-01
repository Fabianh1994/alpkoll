/**
 * Restid hemifrån.
 *
 * transfer_minutes i databasen är sista biten, från flygplatsen till byn.
 * Den säger ingenting om hur lång resan är från Sverige, och det är den
 * frågan folk faktiskt söker på: "sälen stockholm" gav 20 exponeringar i
 * Search Console i augusti, och resefrågorna 45 tillsammans.
 *
 * Talen låg tidigare utspridda i transport_info som löptext — "fyra och en
 * halv timme från Stockholm" för Sälen, "knappt sex timmar" för Trysil.
 * De gick inte att ställa bredvid varandra, och de var inte mätta enligt
 * någon metod. Sälens fyra och en halv timme visade sig vara för optimistisk
 * med en och en halv timme.
 *
 *
 * ── BILEN: SAMMA METOD FÖR ALLA ORTER ─────────────────────────────────
 *
 * Varje sträcka är beräknad med OSRM mot OpenStreetMaps vägnät, från
 * stadens centrum till ortens koordinat i databasen. Hämtat 2026-09-09.
 *
 * Att det är en och samma ruttmotor för alla trettio orter är hela
 * poängen, av samma skäl som skiresort.com är enda källa för pisttalen:
 * blandade källor gör orterna ojämförbara. En sträcka går att räkna om
 * och få samma svar.
 *
 * Vad talen INTE vet: trafik, vinterväglag, färjor och raster. En
 * februarikörning över Hardangervidda tar längre tid än motorvägssnitt.
 * Talen är därför ett jämförelsemått mellan orter, inte en utlovad
 * ankomsttid — och de skrivs ut som ungefärliga.
 */

/** Städerna vi räknar ifrån, med koordinaten som användes. */
export const STADER = [
  { namn: 'Stockholm', nyckel: 'Stockholm', lat: 59.3293, lon: 18.0686 },
  { namn: 'Göteborg', nyckel: 'Goteborg', lat: 57.7089, lon: 11.9746 },
  { namn: 'Malmö', nyckel: 'Malmo', lat: 55.605, lon: 13.0038 },
]

/**
 * Dagen sträckorna räknades. Idre Fjäll, Branäs och Hafjell lades till
 * 2026-11-18 (migration 044) med samma metod och samma stadskoordinater.
 * Omgång 10 (migration 049) mätte om alla nordiska orter och Grandvalira
 * med samma koordinater. Åre och Sälen rättades och är märkta nedan; de
 * övriga stämde på en kilometer och en minut när, utom Grandvalira, där
 * minuterna är två till tre färre och raden står kvar.
 */
export const BIL_HAMTAD = '2026-09-09'

/** slug -> stad -> [kilometer, minuter]. */
export const BIL = {
  'alpe-d-huez': { Stockholm: [2375, 1521], Goteborg: [2032, 1289], Malmo: [1758, 1108] },
  // Omgång 10, OSRM 2026-11-18 (migration 049). Göteborg och Malmö var
  // 12 respektive 183 km för långa; Stockholm stod rätt.
  'are': { Stockholm: [654, 519], Goteborg: [837, 749], Malmo: [1081, 918] },
  // Omgång 6, OSRM 2026-11-18 (migration 044).
  'branas': { Stockholm: [451, 370], Goteborg: [390, 352], Malmo: [660, 537] },
  // Kläppen, OSRM 2026-11-20 (migration 050); Stockholm omräknad 2026-11-25.
  'klappen': { Stockholm: [391, 345], Goteborg: [450, 399], Malmo: [719, 584] },
  // Stöten, OSRM 2026-12-21 till Stötens egen koordinat (migration 069).
  'stoten': { Stockholm: [435, 391], Goteborg: [528, 413], Malmo: [798, 598] },
  // Romme och Kungsberget, OSRM 2027-01-01 (migration 072 och 073).
  'romme-alpin': { Stockholm: [219, 183], Goteborg: [439, 378], Malmo: [654, 500] },
  'kungsberget': { Stockholm: [213, 162], Goteborg: [534, 435], Malmo: [749, 557] },
  // Funäsfjällen, OSRM 2026-11-20 till Funäsdalen (migration 050).
  'funasfjallen': { Stockholm: [569, 481], Goteborg: [708, 597], Malmo: [978, 782] },
  'chamonix': { Stockholm: [2186, 1390], Goteborg: [1843, 1158], Malmo: [1569, 976] },
  'cortina-d-ampezzo': { Stockholm: [2217, 1423], Goteborg: [1875, 1191], Malmo: [1600, 1010] },
  'courchevel': { Stockholm: [2308, 1493], Goteborg: [1965, 1261], Malmo: [1691, 1079] },
  'geilo': { Stockholm: [745, 636], Goteborg: [510, 431], Malmo: [780, 616] },
  'grandvalira': { Stockholm: [2846, 1810], Goteborg: [2503, 1578], Malmo: [2229, 1397] },
  // Omgång 6, OSRM 2026-11-18 (migration 044).
  'hafjell': { Stockholm: [634, 522], Goteborg: [484, 365], Malmo: [753, 550] },
  'hemavan': { Stockholm: [900, 739], Goteborg: [1254, 1034], Malmo: [1511, 1151] },
  'hemsedal': { Stockholm: [727, 619], Goteborg: [491, 415], Malmo: [761, 599] },
  // Omgång 6, OSRM 2026-11-18 (migration 044); Stockholm omräknad 2026-11-25.
  'idre-fjall': { Stockholm: [466, 412], Goteborg: [626, 505], Malmo: [896, 690] },
  'ischgl': { Stockholm: [2053, 1301], Goteborg: [1710, 1069], Malmo: [1436, 888] },
  'kitzbuehel': { Stockholm: [2023, 1267], Goteborg: [1680, 1036], Malmo: [1406, 854] },
  'les-arcs': { Stockholm: [2286, 1511], Goteborg: [1943, 1279], Malmo: [1669, 1098] },
  // Levi och Ruka: OSRM 2026-11-25 till byn (Sirkka, Rukan kylä), sedan
  // koordinaterna flyttades dit i migration 057.
  'levi': { Stockholm: [1220, 952], Goteborg: [1574, 1249], Malmo: [1830, 1364] },
  'livigno': { Stockholm: [2097, 1347], Goteborg: [1754, 1115], Malmo: [1480, 934] },
  'madonna-di-campiglio': { Stockholm: [2276, 1466], Goteborg: [1933, 1234], Malmo: [1659, 1053] },
  'mayrhofen': { Stockholm: [2054, 1287], Goteborg: [1711, 1056], Malmo: [1437, 874] },
  // Ny koordinat i migration 046 (turistbyrån i Méribel Centre), OSRM
  // 2026-11-18 med samma stadskoordinater. Förut 2301/1486, 1958/1254,
  // 1684/1073.
  'meribel': { Stockholm: [2302, 1485], Goteborg: [1959, 1253], Malmo: [1685, 1072] },
  'myrkdalen': { Stockholm: [917, 822], Goteborg: [681, 618], Malmo: [951, 803] },
  'riksgransen': { Stockholm: [1365, 1055], Goteborg: [1719, 1351], Malmo: [1975, 1467] },
  'ruka': { Stockholm: [1319, 1041], Goteborg: [1673, 1337], Malmo: [1929, 1452] },
  'saas-fee': { Stockholm: [2234, 1419], Goteborg: [1891, 1187], Malmo: [1617, 1005] },
  // Omgång 10, OSRM 2026-11-18 (migration 049): Stockholm 397 → 407 km.
  'salen': { Stockholm: [407, 354], Goteborg: [464, 415], Malmo: [734, 600] },
  'solden': { Stockholm: [2032, 1310], Goteborg: [1689, 1078], Malmo: [1415, 896] },
  'st-anton': { Stockholm: [2015, 1264], Goteborg: [1672, 1032], Malmo: [1398, 851] },
  'tignes': { Stockholm: [2273, 1506], Goteborg: [1931, 1274], Malmo: [1656, 1093] },
  'trysil': { Stockholm: [467, 418], Goteborg: [499, 383], Malmo: [768, 568] },
  'val-thorens': { Stockholm: [2320, 1504], Goteborg: [1978, 1272], Malmo: [1703, 1091] },
  // Vemdalen, OSRM 2026-11-25 till 13.9736, 62.4830. Raden saknades, så
  // ortsidan visade ingen bilresa.
  'vemdalen': { Stockholm: [484, 409], Goteborg: [677, 603], Malmo: [921, 772] },
  'verbier': { Stockholm: [2169, 1372], Goteborg: [1827, 1140], Malmo: [1552, 958] },
  'voss': { Stockholm: [886, 781], Goteborg: [651, 576], Malmo: [920, 761] },
  'zermatt': { Stockholm: [2244, 1429], Goteborg: [1901, 1197], Malmo: [1626, 1016] },
}

/**
 * Tåglinjerna till de svenska orterna, vintern 2026/27.
 *
 * Åre har två nattåg från Stockholm, och de beskrevs tidigare som ett.
 * transport_info sade att "nattåget" tar sju timmar, vilket syftade på SJ,
 * och direkt under stod Snälltågets tider — fyra dagar i veckan, 8 timmar
 * 40 minuter. Läsaren fick ett tåg som inte finns. Nu står båda här, med
 * operatören utskriven, och meningen i databasen är borttagen (migration 027).
 *
 * Snälltåget tar svensken till både fjällen och Alperna, vilket är värt att
 * skriva ut: den som kan tänka sig tåg till Sälen kan tänka sig tåg till
 * Kitzbühel.
 *
 * ── UPPDATERAS VARJE HÖST, TILLSAMMANS MED lib/nattaget.js ────────────
 *
 * Snälltåget skriver själva att tiderna kan avvika på grund av banarbeten,
 * och Sälenlinjens tider var uttryckligen preliminära när de hämtades.
 * Därför står klockslagen bara där de är publicerade som tider, och sidan
 * säger vad som gäller i stället för att låtsas om exakthet.
 *
 * SJ:s klockslag är vinterns, hämtade 2026-11-16 ur SJ:s bokning för
 * 15 januari och 16 februari 2027: tåg 70, Stockholm 22.39 båda dagarna,
 * Åre 07.59 respektive 08.04. Höstens tider (22.40–07.59) stod här till
 * dess, med ett slutdatum som fick klockslagen att tystna 12 december.
 * Fälten tiderGallerTill och utanTider finns kvar i koden för nästa
 * gång en tidtabell hämtas innan den gäller.
 *
 * Snälltåget hämtat 2026-09-09 från snalltaget.se. SJ hämtat 2026-09-13 ur
 * Trafikverkets pressmeddelande 9 september 2026, och tiderna ur SJ:s
 * bokning samma dag.
 */
// Snälltåget till Sälen: lördagarna då tåget inte går via Stockholm.
// Via Göteborg fyra gånger, via Alvesta två (tåg 3908 ut, 3909 hem).
export const SALEN_VIA_GBG_UT = ['2027-01-23', '2027-02-13', '2027-03-06', '2027-03-13']
const SALEN_VIA_GBG_HEM = ['2027-01-30', '2027-02-20', '2027-03-13', '2027-03-20']
export const SALEN_UTAN_STHLM_UT = ['2027-02-20', '2027-03-20']
const SALEN_UTAN_STHLM_HEM = ['2027-02-27', '2027-03-27']

const MANADER = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
const ORD = ['Noll', 'En', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio', 'Tio']
const antalOrd = (n) => ORD[n] || String(n)
const lista = (delar) => (delar.length > 1 ? `${delar.slice(0, -1).join(', ')} och ${delar.at(-1)}` : delar[0])

/** ['2027-01-23', '2027-02-13', '2027-02-20'] -> "23 januari, 13 och 20 februari" */
export function datumLista(iso) {
  const perManad = new Map()
  for (const d of [...iso].sort()) {
    const [, m, dag] = d.split('-').map(Number)
    if (!perManad.has(m)) perManad.set(m, [])
    perManad.get(m).push(dag)
  }
  // Månaderna skiljs med kommatecken, eftersom "och" redan binder dagarna.
  return [...perManad].map(([m, dagar]) => `${lista(dagar.map(String))} ${MANADER[m - 1]}`).join(', ')
}

export const TAGLINJER = [
  {
    id: 'sj-jamtland',
    operator: 'SJ',
    ort: 'are',
    // Avtalets sista dag, inte skidsäsongens. Efter den finns inget beslut
    // om att tåget går, och då ska sidan inte heller säga det.
    slut: '2027-06-13',
    rubrik: 'SJ:s nattåg till Åre',
    period: '13 december 2026 till 13 juni 2027',
    // "Ett nattåg i varje riktning per dygn" enligt Trafikverket.
    dagar: 'varje dag',
    // Tåg 70 utan byte, ur SJ:s bokning för 15 januari 2027: Stockholm
    // 22.39, Åre 07.59, restid 9 tim 20 min. 16 februari var tåget framme
    // 08.04, därav noten.
    fran: [{ stad: 'Stockholm', avgang: '22.39', restidMin: 560 }],
    framme: 'Åre 07.59',
    tidNot: 'Vissa dagar är tåget framme några minuter senare.',
    // SJ:s pressmeddelande 9 september 2026: avtalet gäller till 13 juni
    // 2027 och kan förlängas i tre steg, sammanlagt upp till fem år.
    avtal: 'Trafikverket har upphandlat trafiken till 13 juni 2027, och avtalet kan förlängas i upp till fem år.',
    // Beskedet om biljettsläppet är färskvara och tystnar när oktober är slut.
    biljetter: { text: 'Biljetter för 11 januari till 4 april släpps i slutet av oktober.', visasTill: '2026-10-31' },
    kalla: 'https://via.tt.se/pressmeddelande/4538398/trafikverket-sakrar-nattagstrafiken-mellan-stockholm-och-jamtland-fram-till-sommaren?lang=sv',
    kallnamn: 'Trafikverket',
    forbehall: null,
  },
  {
    id: 'fjallen-jamtland',
    operator: 'Snälltåget',
    // Orten ortsidan nämner linjen på, och sista trafikdagen. Efter den
    // slutar ortsidan tala om tåget — se linjerFor nedan.
    ort: 'are',
    slut: '2027-04-25',
    rubrik: 'Snälltågets nattåg till Åre',
    period: '16 december 2026 till 25 april 2027',
    // Ordinarie dagar enligt tidtabellerna för 3900, 3902 och 3904, lästa
    // 2026-11-25. Fältet står också i en mening på sportlovssidan, så
    // extraavgångarna står i förbehållet.
    dagar: 'onsdag, fredag och lördag',
    // Stockholm 22.55 -> Åre 07.35 är åtta timmar och fyrtio minuter.
    // Räknas inte fram här: klockslagen är hämtade, differensen är den
    // enda uppgiften vi lägger till, och den står i restidMin.
    fran: [
      { stad: 'Stockholm', avgang: '22.55', restidMin: 520 },
      { stad: 'Malmö', avgang: '15.25–16.35', restidMin: null },
    ],
    // Vemdalen-Röjan står inte här: fredagståget delas, och det är delen
    // 13904 som går till Röjan. Åre-delen 3904 stannar inte där. Östersund
    // ströks 2026-11-25, eftersom tiden bara var läst för tåg 3900.
    framme: 'Åre 07.35',
    kalla: 'https://www.snalltaget.se/tag-till-jamtland-harjedalen-vinter',
    kallnamn: 'Snälltåget',
    forbehall: 'Fler avgångar runt jul och påsk. Snälltåget anger att tiderna kan avvika på grund av banarbeten.',
  },
  {
    id: 'salen-mora',
    operator: 'Snälltåget',
    ort: 'salen',
    slut: '2027-04-10',
    rubrik: 'Snälltåget till Sälen',
    period: 'lördagar 19 december 2026 till 10 april 2027',
    dagar: 'lördagar',
    fran: [
      { stad: 'Malmö', avgang: '05.55', restidMin: null },
      { stad: 'Stockholm', avgang: '10.55', restidMin: null },
    ],
    framme: 'Mora 14.05, buss vidare till Lindvallen, Högfjället, Tandådalen och Hundfjället 16.50–17.25',
    // Rutten går via Stockholm de flesta lördagar och via Göteborg fyra
    // gånger. Datumen står här därför att 13 februari är lördagen som
    // startar Göteborgs sportlovsvecka — se app/sportlov.
    viaGoteborgUt: SALEN_VIA_GBG_UT,
    viaGoteborgHem: SALEN_VIA_GBG_HEM,
    kalla: 'https://www.snalltaget.se/tag-till-salen',
    kallnamn: 'Snälltåget',
    // Snälltågets sida 2026-11-16: samma tider som i september, fortfarande
    // kallade preliminära. Två lördagar går tåget via Alvesta och stannar
    // varken i Stockholm eller Göteborg.
    utanStockholmUt: SALEN_UTAN_STHLM_UT,
    utanStockholmHem: SALEN_UTAN_STHLM_HEM,
    // Rättat 2026-11-25: förut nämndes bara Alvesta-lördagarna. Också de fyra
    // lördagarna via Göteborg stannar tåget inte i Stockholm (tåg 3908/3909).
    // Datumen räknas fram ur listorna ovan, så att text och data inte glider isär.
    forbehall: `Snälltåget kallar tiderna preliminära, och de kan ändras av banarbeten. ${antalOrd([...SALEN_VIA_GBG_UT, ...SALEN_UTAN_STHLM_UT].length)} lördagar stannar tåget inte i Stockholm: ${datumLista([...SALEN_VIA_GBG_UT, ...SALEN_UTAN_STHLM_UT])}. Hemresan stannar inte där ${datumLista([...SALEN_VIA_GBG_HEM, ...SALEN_UTAN_STHLM_HEM])}.`,
  },
  {
    // SJ och SkiStar, pilot vintern 2026/27. Faktarutan i pressmeddelandet:
    // "Stockholm–Mora, kl. 09.44–13.31", "Mora–Stockholm, kl. 10.28–14.14".
    id: 'sj-salen',
    operator: 'SJ',
    ort: 'salen',
    slut: '2027-04-04',
    rubrik: 'SJ:s tåg till Sälen',
    period: 'söndagar 17 januari till 4 april 2027',
    dagar: 'söndagar',
    fran: [{ stad: 'Stockholm', avgang: '09.44', restidMin: null }],
    framme: 'Mora 13.31, chartrad buss vidare till Lindvallen, Högfjället, Tandådalen och Hundfjället',
    kalla: 'https://via.tt.se/pressmeddelande/4611059/sj-lanserar-ny-destination-salen?lang=sv',
    kallnamn: 'SJ',
    forbehall: 'SJ och SkiStar kallar linjen en pilot. Hemresan går också på söndagar.',
  },
]

/** Sant när ett datum (YYYY-MM-DD, svensk sommartid) är passerat. */
const passerat = (iso, idag) => idag > new Date(`${iso}T23:59:59+02:00`)

/**
 * Linjerna till en ort, utan dem vars sista trafikdag passerats. Samma
 * hållning som sasongenSlut i lib/nattaget.js: en utgången tidtabell som
 * ser aktuell ut är värre än ingen uppgift alls.
 *
 * Alla linjerna slutar efter omställningen till sommartid, därav +02:00.
 */
export function linjerFor(slug, idag = new Date()) {
  return TAGLINJER.filter((t) => t.ort === slug && !passerat(t.slut, idag))
}

/**
 * En linje som meningar, i den ordning de läses: när tåget går, vilka tider
 * som gäller, vad som är osäkert. Samma text på ortsidan, i frågorna och på
 * alpsidan, så att de tre inte kan beskriva tåget olika.
 */
export function linjeMeningar(linje, idag = new Date()) {
  const period = linje.period.startsWith(linje.dagar) ? linje.period : `${linje.dagar}, ${linje.period}`
  const stockholm = linje.fran.find((f) => f.stad === 'Stockholm')
  const tiderGaller = Boolean(stockholm?.avgang && linje.framme)
    && !(linje.tiderGallerTill && passerat(linje.tiderGallerTill, idag))
  return [
    `${linje.rubrik} går ${period}.`,
    tiderGaller ? `Från Stockholm ${stockholm.avgang}, framme ${linje.framme}.` : null,
    tiderGaller ? linje.tidNot || null : linje.utanTider || null,
    linje.avtal || null,
    linje.biljetter && !passerat(linje.biljetter.visasTill, idag) ? linje.biljetter.text : null,
    linje.forbehall || null,
  ].filter(Boolean)
}

/** Bilresan till en ort från en stad, eller null. */
export function bilresa(slug, stadNyckel) {
  const rad = BIL[slug]
  const v = rad && rad[stadNyckel]
  return v ? { km: v[0], minuter: v[1] } : null
}

/**
 * Bilresan som en mening, till de sidor som förut hade den i transport_info.
 *
 * Ortstexterna skrevs om i migration 029 utan handskrivna restider, efter
 * docs/copy.md: tal skrivs inte för hand i löptext. Jämförelsesidorna och
 * alpsidorna visade transport_info som enda uppgift om resan, så där står
 * bilresan nu i stället, ur samma tal som ortsidans vanliga frågor.
 *
 * "Med bil är det 5,9 timmar från Stockholm, 6,9 från Göteborg och 10 från
 * Malmö, utan raster."
 *
 * @param stadNycklar  vilka städer som ska med. Till alporterna bara Malmö,
 *                     av samma skäl som i lib/vanligaFragor.js.
 */
export function bilMening(slug, stadNycklar = STADER.map((s) => s.nyckel)) {
  const resor = STADER
    .filter((s) => stadNycklar.includes(s.nyckel))
    .map((s) => ({ stad: s.namn, resa: bilresa(slug, s.nyckel) }))
    .filter((x) => x.resa)
  if (resor.length === 0) return null

  const tim = (minuter) => (minuter / 60).toFixed(1).replace('.', ',').replace(/,0$/, '')
  const [forsta, ...ovriga] = resor
  const delar = [`${tim(forsta.resa.minuter)} timmar från ${forsta.stad}`, ...ovriga.map((x) => `${tim(x.resa.minuter)} från ${x.stad}`)]
  const lista = delar.length > 1 ? `${delar.slice(0, -1).join(', ')} och ${delar.at(-1)}` : delar[0]
  return `Med bil är det ${lista}, utan raster.`
}

/**
 * 519 -> "8,5 tim". Timmar med en decimal, eftersom en halvtimme är
 * skillnad nog att planera efter på en åttatimmarsresa.
 */
export function timmar(minuter) {
  if (!Number.isFinite(minuter) || minuter <= 0) return null
  return (minuter / 60).toFixed(1).replace('.', ',') + ' tim'
}

/** Orterna sorterade på bilrestid från en stad. */
export function narmastMedBil(stadNyckel, slugs) {
  return slugs
    .map((slug) => ({ slug, ...bilresa(slug, stadNyckel) }))
    .filter((x) => x.minuter)
    .sort((a, b) => a.minuter - b.minuter)
}
