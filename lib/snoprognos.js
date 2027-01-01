// Snöprognosen för /snorapport: från millimeter i MET:s prognos till
// centimeter nysnö mitt på berget. Bara räkning här, hämtningen ligger i
// lib/snorapport.js.
//
// Räknesättet är testat mot uppmätt snö vid mätstationer över 1 000 m i
// Frankrike, Schweiz och Österrike, 42 tredagarsperioder under 2026.
// Uppmätt snö hamnade inom spannet ungefär 8 gånger av 10. Testet gjordes
// på prognoser från ECMWF, samma modell som MET använder utanför Norden.
// Skript och mätdata: /mnt/project-files/alpkoll/dumprapport/.
//
// Norden får inga centimeter. När prognosen sa minst 10 cm stämde det 17 av
// 58 gånger i Sverige och 31 av 51 i Norge, så där står bara ord.

const TIMME = 3600 * 1000
const DYGN = 24 * TIMME

/** Centimeter snö per millimeter nederbörd vid temperaturen t. Kall snö är luftigare. */
export function snokvot(t) {
  if (t >= 1.5) return 0
  if (t > 0) return (0.7 * (1.5 - t)) / 1.5
  return Math.min(1.5, 0.8 - 0.07 * t)
}

// [räknad snö, 10:e percentilen, 90:e percentilen] av vad stationerna mätte
// när prognosen sa ungefär så mycket. Över 90 cm finns för få fall, så
// spannet växer inte mer där.
const UPPMATT = [
  [0, 0, 0], [1, 0, 4.8], [2, 0, 6.8], [3, 0, 8.2], [5, 0, 11.3], [7, 0.2, 15], [10, 0.8, 19.3],
  [13, 1.8, 23.5], [16, 3.5, 28.3], [20, 5.2, 34], [25, 8, 39.3], [30, 12.2, 45.8], [35, 16.2, 55.1],
  [40, 19.4, 62.8], [45, 21.7, 68], [50, 23.7, 73.4], [55, 26.1, 77.1], [60, 27.6, 78.3],
  [65, 28.4, 79.9], [70, 29.4, 84.3], [80, 30, 89.8], [90, 30, 92],
]
const fem = (v) => 5 * Math.round(v / 5)

/** Spannet som visas, [30, 85], avrundat till fem centimeter. */
export function spann(cm) {
  const sista = UPPMATT[UPPMATT.length - 1]
  if (cm >= sista[0]) return [fem(sista[1]), fem(sista[2])]
  const i = UPPMATT.findIndex(([x]) => x > cm)
  const [x0, a0, b0] = UPPMATT[i - 1]
  const [x1, a1, b1] = UPPMATT[i]
  const del = (cm - x0) / (x1 - x0)
  return [fem(a0 + del * (a1 - a0)), fem(b0 + del * (b1 - b0))]
}

/**
 * Prognosens slut: den första morgonen (06 UTC) minst 60 timmar bort.
 * Fredag förmiddag ger måndag morgon.
 */
export function slutmorgon(nu) {
  const d = new Date(nu.getTime() + 60 * TIMME)
  const morgon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6)
  return new Date(morgon >= d.getTime() ? morgon : morgon + DYGN)
}

/**
 * Nysnön i centimeter och regnet längst ner i millimeter, ur MET:s
 * timeseries för höjden mitt på berget. Temperaturen läggs om till lägsta
 * liften med 6,5 grader per kilometer. null om prognosen inte räcker till slutet.
 */
export function summera(serie, { bas, topp }, nu, slut) {
  const grader = (0.0065 * (topp - bas)) / 2
  let klartTill = Math.floor(nu.getTime() / TIMME) * TIMME
  let cm = 0
  let regn = 0
  for (const steg of serie) {
    const t = Date.parse(steg.time)
    if (t < klartTill) continue
    if (t >= slut.getTime()) break
    const [period, timmar] = steg.data.next_1_hours ? [steg.data.next_1_hours, 1] : [steg.data.next_6_hours, 6]
    const mm = period?.details?.precipitation_amount
    const temp = steg.data.instant?.details?.air_temperature
    if (!Number.isFinite(mm) || !Number.isFinite(temp)) continue
    // Ett hål i serien får inte läsas som uppehåll.
    if (t > klartTill + 6 * TIMME) return null
    klartTill = t + timmar * TIMME
    cm += mm * snokvot(temp)
    if (temp + grader > 1.5) regn += mm
  }
  return klartTill >= slut.getTime() ? { cm, regn } : null
}

const NORDEN = ['Sweden', 'Norway', 'Finland']
const RANG = { ingen: 0, lite: 1, 'en del': 2, mycket: 3 }

/** Orden för Norden, med samma gränser som spannen. */
export function niva(cm) {
  const [lagst] = spann(cm)
  if (lagst >= 10) return 'mycket'
  if (lagst >= 5) return 'en del'
  return cm >= 1 ? 'lite' : 'ingen'
}

export function uppraknat(ord) {
  if (ord.length < 2) return ord[0] || ''
  return `${ord.slice(0, -1).join(', ')} och ${ord[ord.length - 1]}`
}

/** "Åre" sist och inte först, oavsett serverns språkdata. */
const svenskt = (a, b) => a.namn.localeCompare(b.namn, 'sv')

/** Delar upp orterna ({ slug, namn, land, cm, regn }) i Alperna med centimeter och Norden med ord. */
export function rapport(orter) {
  const alperna = orter
    .filter((o) => !NORDEN.includes(o.land))
    .map((o) => ({ ...o, spann: spann(o.cm) }))
    .sort((a, b) => b.spann[1] - a.spann[1] || b.spann[0] - a.spann[0] || b.cm - a.cm)
  const nordiska = orter.filter((o) => NORDEN.includes(o.land)).sort(svenskt)
  const norden = Object.keys(RANG).reverse()
    .map((n) => ({ niva: n, orter: nordiska.filter((o) => niva(o.cm) === n) }))
    .filter((g) => g.orter.length)
  return { alperna, norden }
}

export const cmText = ([a, b]) => (b ? `${a}–${b} cm` : '0 cm')

const ALPLAND = { France: 'franska Alperna', Austria: 'österrikiska Alperna', Switzerland: 'schweiziska Alperna', Italy: 'italienska Alperna' }
const NORDLAND = { Sweden: 'Sverige', Norway: 'Norge', Finland: 'Finland' }

/** Svaret under rubriken "Var kommer det mest snö?", som två eller tre meningar. */
export function svar({ alperna, norden }, dag) {
  // Andorra står i samma lista men ligger i Pyrenéerna. En ort som får
  // mycket mindre än ettan räknas inte till platsen där det snöar mest.
  const andorra = alperna[0]?.land === 'Andorra'
  const alper = alperna.filter((o) => (o.land === 'Andorra') === andorra)
  const hogst = alper[0]?.spann[1] ?? 0
  const topp = alper.slice(0, 5).filter((o) => o.spann[1] >= 0.7 * hogst)
  const nordiska = norden.flatMap((g) => g.orter.map((o) => ({ ...o, niva: g.niva })))
  const mest = [...nordiska].sort((a, b) => b.cm - a.cm)[0]
  const span = topp.length ? cmText([Math.min(...topp.map((o) => o.spann[0])), hogst]) : ''

  const sverige = nordiska.filter((o) => o.land === 'Sweden')
  const bast = Math.max(0, ...sverige.map((o) => RANG[o.niva]))
  const ord = Object.keys(RANG).find((n) => RANG[n] === bast)
  const namn = sverige.filter((o) => o.niva === ord).sort((a, b) => b.cm - a.cm).map((o) => o.namn)
  const hemma = bast < 2
    ? 'I Sverige väntas lite eller ingenting.'
    : `I Sverige kan det komma ${ord} snö${namn.length > 3 ? `, bland annat i ${uppraknat(namn.slice(0, 2))}` : ` i ${uppraknat(namn)}`}.`

  // Norden leder. Inga centimeter där, så svaret säger bara var.
  if (mest && RANG[mest.niva] >= 2 && mest.cm > (topp[0]?.cm ?? 0)) {
    const alp = hogst < 10 ? 'I Alperna blir det nästan ingenting' : `I Alperna väntas ${span}`
    return mest.land === 'Sweden'
      ? `${hemma} ${alp} till ${dag}.`
      : `I ${NORDLAND[mest.land]}. ${alp} till ${dag}. ${hemma}`
  }
  if (hogst < 10) return `Nästan ingenstans i Alperna fram till ${dag}. ${hemma}`

  if (andorra) return `I Andorra. Där väntas ${span} till ${dag}. ${hemma}`
  const lander = [...new Set(topp.map((o) => o.land))]
  const var_ = lander.length === 1 && ALPLAND[lander[0]] ? ALPLAND[lander[0]] : 'Alperna'
  return `I ${var_}. Där väntas ${span} till ${dag}. ${hemma}`
}

const DAGAR = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag']
export const veckodag = (d) => DAGAR[d.getUTCDay()]
