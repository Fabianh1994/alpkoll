import { dagOchManad, garAttKopa } from './liftkortspriser.js'

/**
 * Vad samma sexdagarskort för en vuxen kostar andra veckor.
 *
 * Testläsarna 2026-12-08 åker inte alla sportlovsveckan i Stockholm: de
 * frågade vad kortet kostar deras vecka. Priserna är lästa på ortens egen
 * sida 2026-12-09, för start lördag de sju datumen i VECKOR (rapporter i
 * /mnt/project-files/alpkoll/pressutskick/veckor/). Samma sorts pris som
 * prislistan visar: ordinarie, eller nätpris för orterna med PRISTYP_NATET.
 * Ortens valuta.
 *
 * typ: 'fast' samma pris hela säsongen · 'perioder' prislista med perioder
 * (startdagen avgör) · 'datum' priset ändras med datum · 'okand' bara
 * sportlovsveckan är läst. null = vi vet inte, skälet står i VECKA_SAKNAS.
 *
 * forkop: priset köpt på nätet i förväg samma vecka, där orten säljer så
 * (SkiStar till dagen före, Kläppen och Funäsfjällen 30 dagar före, Levi
 * 14 dagar före).
 *
 * Sportlovsveckan (27 februari) visas alltid från databasen, så att den
 * kolumnen och resten av sajten aldrig visar olika tal.
 *
 * Läs om varje höst, samtidigt som lib/liftkortspriser.js.
 */
export const VECKOR = [
  { datum: '2027-01-09', namn: '9 jan', vecka: 2 },
  { datum: '2027-02-13', namn: '13 feb', vecka: 7, lov: 'sportlov bl.a. Göteborg' },
  { datum: '2027-02-20', namn: '20 feb', vecka: 8, lov: 'sportlov bl.a. Malmö och Uppsala' },
  { datum: '2027-02-27', namn: '27 feb', vecka: 9, lov: 'sportlov bl.a. Stockholm och Västerås' },
  { datum: '2027-03-06', namn: '6 mars', vecka: 10, lov: 'sportlov bl.a. Umeå och Östersund' },
  { datum: '2027-03-20', namn: '20 mars', vecka: 12 },
  { datum: '2027-03-27', namn: '27 mars', vecka: 13, lov: 'påsk' },
]

/** Indexet för sportlovsveckan, den vecka databasens pris gäller. */
export const REFERENS_INDEX = 3

/**
 * Startveckorna som går att välja i dag, som index i VECKOR. En vecka
 * försvinner dagen efter sin startlördag, svensk tid.
 *
 * Sportlovsveckan står alltid kvar: den är databasens pris, som resten av
 * sajten jämför på, och rutorna öppnar på den. Ta ställning till det före
 * 28 februari, när också den har passerat.
 */
export function valbaraVeckor(idag = new Date()) {
  return VECKOR.map((_, i) => i).filter((i) => i === REFERENS_INDEX || garAttKopa(VECKOR[i].datum, idag))
}

/** Dagen veckopriserna nedan lästes på orternas egna sidor. */
export const VECKOPRIS_LAST = '2026-12-09'

/** Orter vars veckopriser är omlästa senare än så. */
const VECKOPRIS_OMLAST = {
  salen: '2026-12-28', vemdalen: '2026-12-28', are: '2026-12-28', trysil: '2026-12-28', hemsedal: '2026-12-28',
  'romme-alpin': '2027-01-01', kungsberget: '2027-01-01',
}

/** Dagen ortens veckopriser lästes senast. */
export const veckoprisLast = (ort) => VECKOPRIS_OMLAST[ort.slug] || VECKOPRIS_LAST

export const VECKOPRIS = {
  'alpe-d-huez': { typ: 'perioder', pris: [336.5, 336.5, 336.5, 336.5, 336.5, 336.5, 336.5] },
  'alta-badia': { typ: 'perioder', pris: [null, 421, 421, 421, 421, null, 378] },
  // Åre, Trysil och Hemsedal omlästa 2026-12-28 (migration 071): Åres pris
  // online samma dag upp ca 1 %, de norska oförändrade i NOK. Förköpet för
  // start 9 januari steg i alla tre, annars oförändrat.
  'are': { typ: 'datum', pris: [3551, 4075, 4116, 4156, 4035, 3995, 4035], barn: [2842, 3262, 3295, 3327, 3230, 3198, 3230], forkop: [3327, 3671, 3708, 3744, 3635, 3599, 3635] },
  'bad-gastein': { typ: 'perioder', pris: [432.5, 432.5, 432.5, 432.5, 432.5, 432.5, 402.5] },
  'branas': { typ: 'fast', pris: [2710, 2710, 2710, 2710, 2710, 2710, 2710] },
  'cervinia': { typ: 'fast', pris: [464.5, 464.5, 464.5, 464.5, 464.5, 464.5, 464.5] },
  'chamonix': { typ: 'perioder', pris: [373, 373, 373, 373, 373, 373, 373] },
  'cortina-d-ampezzo': { typ: 'okand', pris: [null, null, null, 421, null, null, null] },
  'courchevel': { typ: 'perioder', pris: [421, 421, 421, 421, 421, 421, 421] },
  'engelberg': { typ: 'datum', pris: [286, 318.5, 317.5, 305, 294.5, 287, 284.5] },
  'funasfjallen': { typ: 'fast', pris: [3130, 3130, 3130, 3130, 3130, 3130, 3130], forkop: [2661, 2661, 2661, 2661, 2661, 2661, 2661] },
  'geilo': { typ: 'datum', pris: [2806.5, 3173.5, 3173.5, 3173.5, 3173.5, 2988, 3105] },
  'grandvalira': { typ: 'datum', pris: [396, 396, 396, 396, 396, 396, 396] },
  'hafjell': { typ: 'datum', pris: [3589, 3589, 3589, 3589, 3589, 3589, 3589] },
  'hemavan': { typ: 'perioder', pris: [null, null, 2955, 2955, 2955, 2955, 2955] },
  'hemsedal': { typ: 'datum', pris: [3577, 4268, 4227, 4146, 4105, 4105, 4024], barn: [2860, 3413, 3381, 3316, 3283, 3283, 3218], forkop: [3382, 3880, 3843, 3769, 3732, 3732, 3658] },
  'idre-fjall': { typ: 'okand', pris: [null, null, null, 3142, null, null, null] },
  'ischgl': { typ: 'perioder', pris: [385, 385, 385, 385, 385, 385, 385] },
  'kitzbuehel': { typ: 'perioder', pris: [423, 423, 423, 423, 423, 387, null] },
  'klappen': { typ: 'datum', pris: [2965, 3290, 3290, 3290, 2965, 3290, 3290], forkop: [2669, 2961, 2961, 2961, 2669, 2961, 2961] },
  'kungsberget': { typ: 'fast', pris: [2205, 2205, 2205, 2205, 2205, 2205, 2205] },
  'la-plagne': { typ: 'perioder', pris: [370, 370, 370, 370, 370, 370, 370] },
  'laax': { typ: 'datum', pris: [336, 481.5, 458.5, 452, 421, 344, 329] },
  'lech-zuers': { typ: 'perioder', pris: [468, 468, 468, 468, 468, 468, 468] },
  'les-arcs': { typ: 'perioder', pris: [368, 368, 368, 368, 368, 368, 368] },
  'les-deux-alpes': { typ: 'perioder', pris: [333, 333, 333, 333, 333, 333, 333] },
  'levi': { typ: 'fast', pris: [269, 269, 269, 269, 269, 269, 269], forkop: [255.6, 255.6, 255.6, 255.6, 255.6, 255.6, 255.6] },
  'livigno': { typ: 'perioder', pris: [331, 374.5, 374.5, 374.5, 374.5, 374.5, 374.5] },
  'madonna-di-campiglio': { typ: 'perioder', pris: [445, 445, 445, 445, 445, 386, 386] },
  'mayrhofen': { typ: 'fast', pris: [399, 399, 399, 399, 399, 399, 399] },
  'meribel': { typ: 'perioder', pris: [421, 421, 421, 421, 421, 421, 421] },
  'obergurgl': { typ: 'perioder', pris: [469, 478.5, 478.5, 469, 469, 469, 469] },
  'riksgransen': { typ: 'fast', pris: [null, null, 2673, 2673, 2673, 2673, 2673] },
  // Romme: läst 2027-01-01 i Rommes bokning för varje startdag.
  'romme-alpin': { typ: 'perioder', pris: [2175, 2590, 2590, 2590, 2175, 2175, 2175], barn: [1700, 1990, 1990, 1990, 1700, 1700, 1700] },
  'ruka': { typ: 'fast', pris: [269, 269, 269, 269, 269, 269, 269] },
  'saalbach': { typ: 'perioder', pris: [440, 440, 440, 440, 440, 396, 396] },
  'saas-fee': { typ: 'fast', pris: [419, 419, 419, 419, 419, 419, 419] },
  // Sälen och Vemdalen omlästa 2026-12-21: priset online samma dag hade
  // stigit ca 1 %. Förköpet är oförändrat utom för start 9 januari, som
  // steg i båda orterna (Sälen 2 778 -> 2 833, Vemdalen 2 809 -> 2 865).
  // migration 070.
  'salen': { typ: 'datum', pris: [3023, 3539, 3504, 3470, 3435, 3401, 3367], barn: [2422, 2835, 2808, 2780, 2753, 2725, 2698], forkop: [2833, 3188, 3157, 3126, 3095, 3064, 3033] },
  'serre-chevalier': { typ: 'perioder', pris: [345, 345, 345, 345, 345, 345, 276] },
  'solden': { typ: 'perioder', pris: [469, 478.5, 478.5, 469, 469, 469, 469] },
  'st-anton': { typ: 'perioder', pris: [468, 468, 468, 468, 468, 468, 468] },
  'st-moritz': { typ: 'datum', pris: [339, 502, 442.5, 454.5, 393.5, 361, 371] },
  'stoten': { typ: 'okand', pris: [null, null, 2995, 2995, null, null, null] },
  'tignes': { typ: 'perioder', pris: [468, 468, 468, 468, 468, 468, 468] },
  'trysil': { typ: 'datum', pris: [3577, 4268, 4227, 4186, 4105, 4105, 4064], barn: [2860, 3413, 3381, 3348, 3283, 3283, 3250], forkop: [3382, 3880, 3843, 3806, 3732, 3732, 3695] },
  'val-d-isere': { typ: 'perioder', pris: [468, 468, 468, 468, 468, 468, 468] },
  'val-thorens': { typ: 'perioder', pris: [421, 421, 421, 421, 421, 421, 421] },
  'vemdalen': { typ: 'datum', pris: [3057, 3509, 3544, 3544, 3440, 3440, 3405], barn: [2437, 2797, 2825, 2825, 2742, 2742, 2714], forkop: [2865, 3161, 3193, 3193, 3099, 3099, 3067] },
  'verbier': { typ: 'fast', pris: [409, 409, 409, 409, 409, 409, 409] },
  'voss': { typ: 'datum', pris: [2120, 2750, 2750, 2750, 2750, 2120, 2120] },
  'zell-am-see-kaprun': { typ: 'perioder', pris: [440, 440, 440, 440, 440, 396, 396] },
  'zermatt': { typ: 'datum', pris: [520, 574, 574, 574, 574, 574, 574] },}

/** Varför ett pris saknas en vecka, per ort. */
export const VECKA_SAKNAS = {
  riksgransen: 'Riksgränsen öppnar 18 februari.',
  hemavan: 'Hemavan har inte släppt priset för januari och början av februari.',
  kitzbuehel: 'Kortet går över två prisperioder, och orten säger inte vad det då kostar.',
  'alta-badia': 'Kortet går över två prisperioder, och orten säger inte vad det då kostar.',
  'idre-fjall': 'Vi har bara priset för vecka 9.',
  'cortina-d-ampezzo': 'Vi har bara priset för vecka 9.',
  myrkdalen: 'Myrkdalens prislista anger inte vecka.',
}

/**
 * Priset för en vecka i ortens valuta, eller null. Sportlovsveckan tas
 * från databasen (ort.lift_pass_week_eur).
 */
export function veckopris(ort, index) {
  if (index === REFERENS_INDEX) return Number(ort.lift_pass_week_eur) || null
  // Databasen lagrar heltal (3 174 NOK), listan här exakta tal (3 173,50).
  // Avrunda, så att samma pris inte ser ut att ändras mellan veckorna.
  const v = VECKOPRIS[ort.slug]?.pris?.[index]
  return v == null ? null : Math.round(v)
}

/**
 * En kort mening om andra veckor, för ortsidan, eller null.
 * `kr` formaterar ett belopp i ortens valuta till "3 439 kr" / "ca 4 300 kr".
 * Veckor som redan har börjat räknas inte med.
 */
export function andraVeckor(ort, kr, idag = new Date()) {
  const vp = VECKOPRIS[ort.slug]
  if (vp?.typ === 'okand') return 'Vi har bara priset för vecka 9.'
  if (!vp) return null
  const kvar = VECKOR.map((v, i) => ({ v, p: veckopris(ort, i) })).filter((x) => garAttKopa(x.v.datum, idag))
  const priser = kvar.filter((x) => x.p != null)
  if (priser.length < 2) return null
  const tal = priser.map((x) => x.p)
  const min = Math.min(...tal)
  const max = Math.max(...tal)
  const saknas = priser.length < kvar.length && VECKA_SAKNAS[ort.slug] ? ` ${VECKA_SAKNAS[ort.slug]}` : ''
  if (max - min < 1) return `Samma pris alla veckor vi har läst, ${dagOchManad(priser[0].v.datum)}–${dagOchManad(priser.at(-1).v.datum)}.${saknas}`
  const billig = priser.filter((x) => x.p === min).map((x) => x.v.namn)
  const dyr = priser.filter((x) => x.p === max).map((x) => x.v.namn)
  const lista = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' och $1')
  return `Andra veckor: från ${kr(min)} (start ${lista(billig)}) till ${kr(max)} (start ${lista(dyr)}).${saknas}`
}

/**
 * Barnets pris samma vecka, i ortens valuta, eller null. SkiStar sätter
 * barnpriset per datum (läst 2026-12-09); orter med samma pris hela
 * säsongen har samma barnpris alla veckor. Andra vet vi inte.
 * `referens` är barnpriset för sportlovsveckan.
 */
export function barnVeckopris(ort, index, referens) {
  if (referens == null) return null
  if (index === REFERENS_INDEX) return referens
  const vp = VECKOPRIS[ort.slug]
  if (!vp) return null
  if (vp.barn) return vp.barn[index] ?? null
  // Samma vuxenpris som sportlovsveckan betyder samma prisperiod, och då
  // samma barnpris (Ischgl, Les Arcs ...). Granskning 2026-12-09.
  const vuxen = vp.pris[index]
  const ref = vp.pris[REFERENS_INDEX]
  if (vp.typ !== 'datum' && vuxen != null && ref != null && Math.abs(vuxen - ref) < 1) return referens
  if (vp.typ === 'fast' && vuxen != null) return referens
  return null
}

/** Priset köpt på nätet i förväg samma vecka, i ortens valuta, eller null. */
export function forkopVecka(ort, index, idag = new Date()) {
  const pris = VECKOPRIS[ort.slug]?.forkop?.[index] ?? null
  // Döljs när sista köpdagen har passerat (granskning 2026-12-13: Kläppens
  // pris för 9 januari visades fast det slutade säljas 10 december).
  const dagar = FORKOP_DAGAR_FORE[ort.slug]
  if (pris == null || dagar == null) return pris
  const sista = new Date(Date.parse(`${VECKOR[index].datum}T00:00:00Z`) - dagar * 86400000)
  return garAttKopa(sista.toISOString().slice(0, 10), idag) ? pris : null
}

/** Hur många dagar före start förköpet måste göras. SkiStar säljer till dagen före. */
const FORKOP_DAGAR_FORE = {
  klappen: 30, funasfjallen: 30, levi: 14, 'idre-fjall': 41,
  salen: 1, vemdalen: 1, are: 1, trysil: 1, hemsedal: 1,
}

/**
 * Billigaste veckan som inte har börjat än, för Google-beskrivningen på
 * ortsidan (lib/sokresultat.js), eller null när vi bara har sportlovs-
 * veckans pris. Ortens valuta.
 *
 * { billigast, datum, lov, sammaAllaVeckor }
 */
export function billigasteVeckan(ort, nu = new Date()) {
  const vp = VECKOPRIS[ort.slug]
  if (!vp || vp.typ === 'okand') return null
  const priser = VECKOR.map((v, i) => ({ v, p: veckopris(ort, i) })).filter((x) => x.p != null)
  if (priser.length < 2) return null
  const tal = priser.map((x) => x.p)
  const sammaAllaVeckor = priser.length === VECKOR.length && Math.max(...tal) - Math.min(...tal) < 1
  const kvar = priser.filter((x) => garAttKopa(x.v.datum, nu))
  if (!kvar.length) return null
  const min = kvar.reduce((a, b) => (b.p < a.p ? b : a))
  return { billigast: min.p, datum: min.v.datum, lov: min.v.lov || null, sammaAllaVeckor }
}
