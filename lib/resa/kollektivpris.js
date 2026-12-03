/**
 * Ungefärliga priser för tåg och buss, ett spann per ort i stället för per
 * sträcka. Tåg- och bussbolagen har inget öppet pris-API, så spannen är
 * handkollade från bolagens och återförsäljarnas sidor och medvetet breda:
 * lägsta pris vid tidig bokning upp till ett vanligt pris nära avresan.
 * Läsaren får en siffra att jämföra bilen och flyget med, och länken till
 * källan för dagens pris.
 *
 * Vuxenpris per person, enkel väg, i kronor. Pund och euro är omräknade
 * med ungefär 13 respektive 11 kronor och avrundade till femtiotal.
 *
 * Kontrollerat 3 december 2026. Underlaget med alla källor:
 * /mnt/project-files/alpkoll/resekarta/kollektivpriser-2026-12.md och, för
 * Trysil och de andra nordiska orterna, priser-tag-transfer-skidhyra-2026-12.md
 *
 * ── UPPDATERAS VARJE HÖST ───────────────────────────────────────────────
 */

export const KOLLAT = '2026-12-03'

const STHLM = { lat: 59.33, lng: 18.058, km: 150 }
const GBG = { lat: 57.709, lng: 11.973, km: 100 }
const MALMO = { lat: 55.609, lng: 13.0002, km: 100 }

/**
 * Barn under 16 hos SJ och Snälltåget, som andel av vuxenpriset. Lägst:
 * SJ:s familjeerbjudande (85 % rabatt på dagtåg, två barn med en vuxen)
 * och Snälltågets barnrabatt (upp till 80 %, bara sittplats). Högst: SJ:s
 * vanliga barnrabatt, 15 %. Läst 2026-12-03 på sj.se/biljetter-och-rabatter
 * och snalltaget.se; underlaget: resekarta/tagpriser-platstyp-2026-12.md.
 */
const BARN_SJ_SNALLTAGET = {
  lag: 0.2, hog: 0.85,
  text: 'Barn under 16 betalar 15–85 % mindre: mest med SJ:s familjeerbjudande på dagtåg och Snälltågets barnrabatt på sittplats, som inte gäller bädd. Unga under 26 får 15–20 % rabatt',
}

/**
 * Unga under 26 som andel av vuxenpriset: Snälltåget 20 % rabatt (lägsta
 * priset), SJ 15 % (16–25 år). Läst 2026-12-03, samma underlag som ovan.
 */
const UNGA_SJ_SNALLTAGET = { lag: 0.8, hog: 0.85, text: 'Ungdomspris under 26: 15 % rabatt hos SJ, 20 % hos Snälltåget' }

/** Tåg eller buss hemifrån till de nordiska orterna. */
export const TILL_ORTEN = {
  are: {
    nara: [STHLM],
    lag: 150, hog: 1300, fran: 'Stockholm',
    text: 'SJ och Snälltåget. Billigast är sittplats bokad tidigt; liggplats och sovplats kostar mer, och unga under 26 får rabatt',
    kalla: 'https://www.omio.co.uk/trains/stockholm/aare-evbse',
    barn: BARN_SJ_SNALLTAGET,
    unga: UNGA_SJ_SNALLTAGET,
  },
  salen: {
    nara: [STHLM, GBG, MALMO],
    lag: 400, hog: 1550, fran: 'Stockholm, Göteborg eller Malmö',
    text: 'SJ till Mora med buss 590 kr (söndagar), Snälltåget via Mora (lördagar) och direktbuss från Göteborg',
    kalla: 'https://www.snalltaget.se/tag-till-salen',
    barn: BARN_SJ_SNALLTAGET,
    unga: UNGA_SJ_SNALLTAGET,
  },
  klappen: {
    nara: [GBG],
    lag: 500, hog: 1550, fran: 'Göteborg',
    text: 'Direktbuss med Vy bus4you, som stannar i Kläppen på vägen till Sälen',
    kalla: 'https://www.omio.co.uk/coaches/saelen/gothenburg-ldikj',
  },
  funasfjallen: {
    nara: [STHLM],
    lag: 550, hog: 1000, fran: 'Stockholm',
    text: 'Buss till Funäsdalen, från 544 kr',
    kalla: 'https://www.flixbus.com/bus-routes/bus-geneva-airport-chamonixbussresor/stockholm-funaesdalen',
  },
  hemsedal: {
    nara: [STHLM],
    lag: 550, hog: 1500, fran: 'Stockholm',
    text: 'Tåg till Oslo och buss vidare till Hemsedal',
    kalla: 'https://www.omio.com/buses/oslo/hemsedal',
  },
  trysil: {
    nara: [STHLM, GBG],
    lag: 700, hog: 1950, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Oslo och NOR-WAY:s Trysilekspressen vidare till Trysil. Fjällexpressen kör också direktbuss från Göteborg och Malmö vissa dagar',
    kalla: 'https://www.nor-way.no/en/routes/trysilekspressen/',
  },
  geilo: {
    nara: [STHLM, GBG],
    lag: 600, hog: 1900, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Oslo och buss eller Bergensbanen vidare till Geilo',
    kalla: 'https://www.omio.co.uk/coaches/oslo/geilo-ztno0',
  },
  voss: {
    nara: [STHLM, GBG],
    lag: 700, hog: 2550, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Oslo och Bergensbanen vidare till Voss',
    kalla: 'https://www.vy.no/en/train/voss',
  },
  myrkdalen: {
    nara: [STHLM, GBG],
    lag: 700, hog: 2550, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Oslo och Bergensbanen till Voss, sedan Myrkdalens gratis skidbuss från Voss station',
    kalla: 'https://www.norwaysbest.com/en/myrkdalen/ski-resort/ski-bus-and-ski-train',
  },
  hafjell: {
    nara: [STHLM, GBG],
    lag: 450, hog: 1550, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Oslo och vidare till Lillehammer, sedan Hafjellbussen för 29 norska kronor',
    kalla: 'https://www.omio.co.uk/trains/oslo/lillehammer-kzazx',
  },
  hemavan: {
    nara: [STHLM],
    lag: 150, hog: 1550, fran: 'Stockholm',
    text: 'SJ:s nattåg till Umeå och Länstrafikens buss 31 vidare till Hemavan',
    kalla: 'https://www.omio.co.uk/coaches/umeaa/hemavan-gs1fj',
  },
  vemdalen: {
    nara: [STHLM],
    lag: 600, hog: 700, fran: 'Stockholm',
    text: 'SJ och Länstrafiken i Jämtland, eller FlixBus direkt från Stockholm',
    kalla: 'https://global.flixbus.com/bus-routes/bus-stockholm-vemdalen',
  },
  'idre-fjall': {
    nara: [STHLM],
    lag: 350, hog: 400, fran: 'Stockholm',
    text: 'SJ till Mora och Dalatrafik till Idre; spannet är dagspris veckan före. Fjällexpressen och Masexpressen kör direktbuss vissa dagar',
    kalla: 'https://www.omio.co.uk/coaches/stockholm/idre-qg3t6',
  },
  branas: {
    nara: [STHLM, GBG],
    lag: 400, hog: 850, fran: 'Stockholm eller Göteborg',
    text: 'Tåg till Karlstad och Värmlandstrafiks buss till Branäs. Bussen tar inte skidor längre än 150 cm',
    kalla: 'https://branas.se/en/?p=646',
  },
  riksgransen: {
    nara: [STHLM],
    lag: 700, hog: 1100, fran: 'Stockholm',
    text: 'SJ:s nattåg direkt till Riksgränsen',
    kalla: 'https://www.omio.co.uk/trains/stockholm/riksgraensen-ewh86',
  },
}

/** Tåg eller buss från flygplatsen till alporten, nyckel "ort:flygplats". */
export const FRAN_FLYGPLATSEN = {
  'st-anton:INN': { lag: 100, hog: 300, text: 'Tåg från Innsbrucks flygplats', kalla: 'https://www.omio.co.uk/trains/innsbruck-airport/st-anton-am-arlberg-hk4eb' },
  'lech-zuers:INN': { lag: 750, hog: 750, text: 'Arlberg Express, transferbuss 65 euro', kalla: 'https://lechzuers.com/en/arlberg-express' },
  'bad-gastein:SZG': { lag: 400, hog: 500, text: 'ÖBB-tåg från Salzburg', kalla: 'https://omio.com/trains/salzburg/bad-gastein' },
  'zell-am-see-kaprun:SZG': { lag: 200, hog: 500, text: 'Tåg från Salzburg', kalla: 'https://www.omio.ie/trains/salzburg/zell-am-see' },
  'kitzbuehel:MUC': { lag: 150, hog: 500, text: 'Tåg från Münchens flygplats', kalla: 'https://www.omio.ie/trains/munich-airport/kitzbuehel-jrek5' },
  'laax:ZRH': { lag: 400, hog: 550, text: 'Tåg och Postbuss från Zürichs flygplats', kalla: 'https://www.omio.com/trains/zurich-airport/laax-vsrhp' },
  'engelberg:ZRH': { lag: 250, hog: 650, text: 'Tåg från Zürichs flygplats', kalla: 'https://www.omio.ie/trains/zurich-airport/engelberg-6xeoa' },
  'st-moritz:ZRH': { lag: 400, hog: 900, text: 'Tåg från Zürichs flygplats', kalla: 'https://www.omio.ie/trains/zuerich-flughafen/st-moritz-lujxc' },
  'chamonix:GVA': { lag: 100, hog: 350, text: 'Buss från Genèves flygplats', kalla: 'https://www.flixbus.com/bus-routes/bus-geneva-airport-chamonix' },
  'hafjell:OSL': { lag: 250, hog: 350, text: 'Tåg från Gardermoen till Lillehammer och Hafjellbussen', kalla: 'https://www.alpinco.com/en/hafjell/travel' },
  'geilo:OSL': { lag: 650, hog: 650, text: 'Airport Shuttle Geilo från Gardermoen, 650 norska kronor', kalla: 'https://www.skigeilo.no/en/getting-around/airport-shuttle' },
  'voss:BGO': { lag: 450, hog: 600, text: 'Flybussen till Bergen och tåget vidare till Voss', kalla: 'https://en.visitbergen.com/visitor-information/bergen-airport-bus' },
  'myrkdalen:BGO': { lag: 450, hog: 600, text: 'Flybussen till Bergen, tåget till Voss och den gratis skidbussen', kalla: 'https://www.norwaysbest.com/en/myrkdalen/information/find-us' },
  'levi:KTT': { lag: 150, hog: 150, text: 'Flygbussen från Kittilä, 13–15 euro', kalla: 'https://tunturilinjat.fi/en/schedules/' },
  'ruka:KAO': { lag: 150, hog: 150, text: 'Flygbussen från Kuusamo, 15,90 euro', kalla: 'https://ruka.fi/en/travelling-to-kuusamo/getting-around/buses' },
  'courchevel:GVA': { lag: 550, hog: 550, text: 'Altibus från Genèves flygplats, från 47 euro', kalla: 'https://www.altibus.com/en/arriving-by-plane/geneva-airport' },
  'meribel:GVA': { lag: 550, hog: 550, text: 'Altibus från Genèves flygplats, från 47 euro', kalla: 'https://www.altibus.com/en/arriving-by-plane/geneva-airport' },
}

/** Tåget mellan hemmet och flygplatsen här hemma. */
export const TILL_FLYGPLATSEN = {
  // Flygbussarnas webbpris 129 kr (enligt hurbra.se, aug 2026; kontrollera mot flygbussarna.se
  // varje säsong). Gäller bara inne i Stockholm: från Uppsala tar man tåget direkt till Arlanda.
  ARN: { nara: [{ ...STHLM, km: 25 }], lag: 130, hog: 130, text: 'Räknat med Flygbussarna, 129 kr. Pendeltåg med Arlandas passageavgift ca 200 kr eller Arlanda Express 199–349 kr', kalla: 'https://www.flygbussarna.se/' },
  CPH: { nara: [{ ...MALMO, km: 70 }], lag: 150, hog: 200, text: 'Öresundståget från Malmö', kalla: 'https://www.omio.co.uk/trains/malmoe/kastrup' },
}

const km = (a, b) => {
  const r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  return Math.hypot(x, (b.lat - a.lat) * r) * 6371
}

/** Spannet gäller bara när resan börjar nära staden det är kollat från. */
export const galler = (pris, hem) => !!pris && (!pris.nara || (!!hem && Number.isFinite(hem.lat) && pris.nara.some((n) => km(n, hem) <= n.km)))
