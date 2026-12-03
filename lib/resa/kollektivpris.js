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
 * /mnt/project-files/alpkoll/resekarta/kollektivpriser-2026-12.md
 *
 * ── UPPDATERAS VARJE HÖST ───────────────────────────────────────────────
 */

export const KOLLAT = '2026-12-03'

const STHLM = { lat: 59.33, lng: 18.058, km: 150 }
const GBG = { lat: 57.709, lng: 11.973, km: 100 }
const MALMO = { lat: 55.609, lng: 13.0002, km: 100 }

/** Tåg eller buss hemifrån till de nordiska orterna. */
export const TILL_ORTEN = {
  are: {
    nara: [STHLM],
    lag: 150, hog: 1300, fran: 'Stockholm',
    text: 'SJ och Snälltåget. Billigast är sittplats bokad tidigt; liggplats och sovplats kostar mer, och unga under 26 får rabatt',
    kalla: 'https://www.omio.co.uk/trains/stockholm/aare-evbse',
  },
  salen: {
    nara: [STHLM, GBG, MALMO],
    lag: 400, hog: 1550, fran: 'Stockholm, Göteborg eller Malmö',
    text: 'SJ till Mora med buss 590 kr (söndagar), Snälltåget via Mora (lördagar) och direktbuss från Göteborg',
    kalla: 'https://www.snalltaget.se/tag-till-salen',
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
  'courchevel:GVA': { lag: 550, hog: 550, text: 'Altibus från Genèves flygplats, från 47 euro', kalla: 'https://www.altibus.com/en/arriving-by-plane/geneva-airport' },
  'meribel:GVA': { lag: 550, hog: 550, text: 'Altibus från Genèves flygplats, från 47 euro', kalla: 'https://www.altibus.com/en/arriving-by-plane/geneva-airport' },
}

/** Tåget mellan hemmet och flygplatsen här hemma. */
export const TILL_FLYGPLATSEN = {
  ARN: { nara: [{ ...STHLM, km: 100 }], lag: 200, hog: 350, text: 'Arlanda Express 199–349 kr, eller pendeltåg med Arlandas passageavgift ca 200 kr', kalla: 'https://www.arlandaexpress.com/tickets-prices' },
  CPH: { nara: [{ ...MALMO, km: 70 }], lag: 150, hog: 200, text: 'Öresundståget från Malmö', kalla: 'https://www.omio.co.uk/trains/malmoe/kastrup' },
}

const km = (a, b) => {
  const r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  return Math.hypot(x, (b.lat - a.lat) * r) * 6371
}

/** Spannet gäller bara när resan börjar nära staden det är kollat från. */
export const galler = (pris, hem) => !!pris && (!pris.nara || (!!hem && Number.isFinite(hem.lat) && pris.nara.some((n) => km(n, hem) <= n.km)))
