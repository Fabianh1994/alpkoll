/**
 * Vad boendet brukar kosta vid varje ort: ett uppmätt typpris för en enkel
 * stuga eller lägenhet för fyra personer en vecka, per period i säsongen.
 * Fabian valde 2026-12-04 typpris före livepris från Google Hotels: svenskar
 * hyr en hel stuga en vecka, och Google visar mest hotellrum.
 *
 * Varje spann är [låg, hög] i kronor för en vecka. Hur det räknats skiljer
 * sig efter källan:
 * - SkiStar och franska uthyrare: mittersta hälften av det som gick att boka
 *   den dag vi mätte (25:e till 75:e percentilen), enheter för 4–6 personer.
 *   Perioder med färre än tio enheter lediga har inget pris.
 * - Stugbasen: privata ägares lägsta till högsta pris för 4–8 bäddar.
 * - Österrike och Italien: från det billigaste till mitten av boendenas
 *   egna prislistor för säsongen.
 * - Schweiz: Bank Clers studie av sportlovet 2026, från mitten till det
 *   pris som gällde för den som bokade sent.
 * Underlaget, med en källa för varje siffra, ligger i
 * /mnt/project-files/alpkoll/boendepris/. SkiStar mäts med
 * matning-skistar.py där. Mäts om varje månad.
 *
 * Orter och perioder som saknas har inget pris vi kan stå för; där visas
 * boendet utan belopp som förut. null betyder detsamma, uttryckligen.
 *
 * Perioder (se period()): jan = vanlig vintervecka (också april), v7 =
 * vecka 7 där den skiljer sig (Norges vinterlov är v8–9), feb = sportlovet
 * (v7–9 i fjällen, v6–9 i Alperna med franska lovet och tyska Fasching),
 * mars = v10, jul, nyar, pask.
 */

export const MATT = '6 dec 2026'

// kalla: var siffrorna kommer ifrån, som de skrivs på sidan ("Källa: …").
// matt: när de mättes, om inte MATT.
// skistar: boendet bokas hos SkiStar, och länken dit visas först.
// extra: 'stad' = städning och linne läggs till (fjällen);
//        'skatt' = turistskatten för vuxna läggs till (Alperna).
// stad: städningen ingår inte heller i Alperna (franska uthyrare).
const SKISTAR = 'SkiStars bokning'
const PRIVAT = 'privata uthyrare på Stugbasen'
const FRANKRIKE = 'franska uthyrares lägenhetsveckor'
const PRISLISTOR = 'boendenas prislistor för säsongen'
const SCHWEIZ = 'Bank Clers studie av sportlovet 2026'

// fullt: perioder där färre än 40 % av ortens stugor för 4–6 var lediga 8 dec 2026
// (matning-skistar-lediga-2026-12-08.txt). SkiStars sida visar bara stugor som går
// att boka kring datumet, så "alla stugor" är det högsta antalet som syns någon
// vecka under säsongen. Priset där är det som är kvar, inte det vanliga.
export const LEDIGA_MATT = '8 dec 2026'

export const BOENDEPRIS = {
  // SkiStar: uppmätt i SkiStars bokning 6 dec 2026, söndag–söndag.
  salen: { kalla: SKISTAR, skistar: true, extra: 'stad', fullt: ['v7', 'feb', 'nyar'], jan: [4500, 5600], feb: [10600, 14000], v7: null, mars: [6700, 8000], jul: [7700, 9900], pask: [7500, 10000] },
  are: { kalla: SKISTAR, skistar: true, extra: 'stad', fullt: ['feb', 'mars', 'nyar'], jan: [4100, 5500], feb: [11100, 15600], v7: [8400, 13400], mars: [5900, 8200], jul: [7300, 11100], nyar: [12600, 17700], pask: [9000, 14000] },
  vemdalen: { kalla: SKISTAR, skistar: true, extra: 'stad', fullt: ['v7', 'feb', 'mars', 'nyar'], jan: [4700, 5800], feb: [9900, 13300], v7: [9600, 12200], mars: [6200, 8300], jul: [9100, 13600], nyar: [13900, 17300], pask: [8800, 13100] },
  trysil: { kalla: SKISTAR, skistar: true, extra: 'stad', fullt: ['jan', 'v7', 'feb', 'mars', 'jul', 'nyar'], jan: [10900, 12500], feb: [28700, 32100], v7: null, mars: null, jul: [18000, 20400], nyar: [29000, 30700], pask: [23900, 26500] },
  hemsedal: { kalla: SKISTAR, skistar: true, extra: 'stad', fullt: ['v7', 'feb', 'mars', 'nyar'], jan: [5900, 9100], feb: [10800, 15500], v7: null, mars: [10200, 14400], jul: [10000, 13900], nyar: [14200, 28500], pask: [12300, 19100] },
  // Övriga svenska fjäll: privata ägares pris per vecka (Stugbasen, 4 dec 2026).
  // Idre Fjäll och Hemavan saknas: för lite underlag.
  branas: { kalla: PRIVAT, matt: '4 dec 2026', extra: 'stad', jan: [5500, 6500], feb: [7500, 9000] },
  klappen: { kalla: PRIVAT, matt: '4 dec 2026', extra: 'stad', jan: [3800, 5500] },
  funasfjallen: { kalla: PRIVAT, matt: '4 dec 2026', extra: 'stad', jan: [5000, 6500], feb: [9500, 11500] },
  // Frankrike: lägenhet för fyra, lördag till lördag, uppmätt 4 dec 2026.
  chamonix: { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [9000, 16500], feb: [14000, 28000], mars: [8500, 14500], jul: [12500, 24500], nyar: [20500, 46000], pask: [8500, 13000] },
  courchevel: { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [10500, 12500], feb: [22000, 42500], mars: [11000, 12500], jul: [15500, 19000], pask: [10500, 13500] },
  meribel: { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [12500, 24500], feb: [23000, 42500], mars: [13000, 23000], jul: [15500, 30500], nyar: [34000, 63000], pask: [11500, 18500] },
  'val-thorens': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [19500, 29000], feb: [28000, 49000], mars: [18000, 32000], jul: [18500, 29500], nyar: [27500, 59000], pask: [15000, 23000] },
  tignes: { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [14000, 22000], feb: [21000, 37000], mars: [14500, 30000], jul: [14500, 30000], nyar: [43500, 63000], pask: [12500, 19000] },
  'val-d-isere': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [15000, 18500], feb: [23500, 28500], pask: [11000, 19000] },
  'les-arcs': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [12500, 22500], feb: [23500, 47500], mars: [12000, 24000], jul: [16500, 36000], nyar: [37500, 53500], pask: [11000, 21000] },
  'la-plagne': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [9500, 13000], feb: [16500, 26000], mars: [10000, 14500], jul: [12000, 17000], nyar: [20000, 41500], pask: [8000, 12000] },
  'alpe-d-huez': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [7500, 14000], feb: [17500, 26500], mars: [10000, 13500], jul: [13500, 18500], nyar: [19500, 41500], pask: [6500, 11000] },
  'les-deux-alpes': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [11500, 18000], feb: [16000, 33500], mars: [12000, 19500], jul: [12000, 20500], nyar: [24500, 37500], pask: [10500, 13000] },
  'serre-chevalier': { kalla: FRANKRIKE, matt: '4 dec 2026', extra: 'skatt', stad: true, jan: [5500, 9500], feb: [13500, 21500], mars: [8000, 13500], jul: [10500, 15500], nyar: [16000, 23000], pask: [5500, 9000] },
  // Österrike och Italien: lägenhet för fyra ur prislistorna (4 dec 2026).
  ischgl: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [11000, 19000], feb: [14000, 23000], jul: [14000, 23000], nyar: [14000, 23000], pask: [14000, 23000] },
  kitzbuehel: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [11500, 17500], feb: [12500, 18000], jul: [12500, 18000], nyar: [12500, 18000], pask: [12500, 18000] },
  mayrhofen: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [16500, 20000], feb: [21500, 24000], jul: [22000, 24000], nyar: [22000, 24000], pask: [21500, 23000] },
  'st-anton': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [18500, 23000], feb: [19000, 24000], jul: [19000, 24000], nyar: [19000, 24000], pask: [16000, 22000] },
  solden: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [20500, 22000], feb: [23500, 25000], jul: [24500, 25500], nyar: [24500, 25500], pask: [23500, 24500] },
  'lech-zuers': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [18500, 27000], feb: [27500, 34000], jul: [27500, 35000], nyar: [27500, 35000], pask: [26500, 31000] },
  saalbach: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [21500, 24500], feb: [22500, 26000], jul: [22500, 26000], nyar: [22500, 26000], pask: [21500, 24500] },
  'zell-am-see-kaprun': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [12500, 16000], feb: [13000, 16500], jul: [13000, 16500], nyar: [13000, 16500], pask: [12000, 16000] },
  'bad-gastein': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [14000, 16000], feb: [16500, 20000], jul: [16500, 21000], nyar: [16500, 21000], pask: [14000, 16000] },
  livigno: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [15000, 16000], feb: [19000, 20000], jul: [27000, 29000], nyar: [27000, 29000], pask: [13000, 14000] },
  'val-gardena': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [11000, 15000], feb: [13500, 20000], jul: [15500, 23000], nyar: [15500, 23000], pask: [11000, 15000] },
  'alta-badia': { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [15500, 19500], feb: [16500, 21500], jul: [19000, 25000], nyar: [19000, 25000], pask: [14500, 17500] },
  cervinia: { kalla: PRISLISTOR, matt: '4 dec 2026', extra: 'skatt', jan: [12000, 16000], feb: [15500, 21500], jul: [23500, 25500], nyar: [23500, 25500], pask: [12000, 16000] },
  // Schweiz: bara sportlovsveckan finns.
  zermatt: { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [79500, 104500] },
  verbier: { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [43000, 48500] },
  'saas-fee': { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [46000, 63000] },
  laax: { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [47500, 60000] },
  'st-moritz': { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [50000, 53500] },
  engelberg: { kalla: SCHWEIZ, matt: null, extra: 'skatt', feb: [34500, 41000] },
}

// Städning och linne när de inte ingår: ca 1 000 kr per stuga och 150 kr per
// person (SkiStar, Idre Fjäll, Branäs; stuga.se). Slutstädning i Frankrike
// 55–130 €. Turistskatten i Alperna: 2,5–5 € per vuxen och natt, ca 40 kr;
// barn under 15 är oftast befriade.
const STADNING = 1000
const LINNE = 150
const SKATT_NATT = 40

/** Påskdagen ett visst år (gregoriansk kalender). */
function pask(ar) {
  const a = ar % 19, b = Math.floor(ar / 100), c = ar % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const man = Math.floor((h + l - 7 * m + 114) / 31)
  const dag = ((h + l - 7 * m + 114) % 31) + 1
  return Date.UTC(ar, man - 1, dag)
}

/** ISO-veckan för en tidpunkt (ms, UTC). */
function isoVecka(t) {
  const d = new Date(t)
  const tor = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7))
  const forsta = Date.UTC(new Date(tor).getUTCFullYear(), 0, 4)
  return 1 + Math.round((tor - forsta) / 86400000 / 7 - 3 / 7 + ((new Date(forsta).getUTCDay() + 6) % 7) / 7)
}

/**
 * Perioden en vistelse som börjar `datum` (ÅÅÅÅ-MM-DD) hör till. Veckan
 * räknas mitt i vistelsen, så att lördag–lördag och söndag–söndag hamnar
 * i samma vecka. `fjall` = sportlovet börjar v7, i Alperna v6.
 */
export function period(datum, fjall = true) {
  const t = Date.parse(`${datum}T00:00:00Z`)
  const d = new Date(t)
  const man = d.getUTCMonth() + 1, dag = d.getUTCDate()
  if ((man === 12 && dag >= 26) || (man === 1 && dag === 1)) return 'nyar'
  if (man === 12 && dag >= 19) return 'jul'
  const p = pask(d.getUTCFullYear())
  if (t >= p - 8 * 86400000 && t <= p + 1 * 86400000) return 'pask'
  const v = isoVecka(t + 3 * 86400000)
  if (v === 7 && fjall) return 'v7'
  if (v >= (fjall ? 7 : 6) && v <= 9) return 'feb'
  if (v === 10) return 'mars'
  return 'jan'
}

const PERIODNAMN = { jan: 'en vanlig vintervecka', v7: 'under sportlovsveckorna', feb: 'under sportlovsveckorna', mars: 'i början av mars', jul: 'under julveckan', nyar: 'under nyårsveckan', pask: 'under påskveckan' }

/**
 * Boendet för sällskapet: ett spann i kronor, eller null när orten eller
 * perioden saknar uppmätt pris.
 *
 * @param slug     orten
 * @param checkin  första natten, ÅÅÅÅ-MM-DD
 * @param natter   antal nätter
 * @param antal    personer i sällskapet, barn inräknade
 * @param vuxna    vuxna (turistskatten); utan det räknas alla som vuxna
 */
const PAR = new Set(['salen', 'are', 'vemdalen'])
const PAR_ANDEL = 0.75

export function typpris(slug, checkin, natter, antal, vuxna = antal) {
  const o = BOENDEPRIS[slug]
  if (!o || !checkin || !(natter >= 1) || !(antal >= 1)) return null
  const fjall = o.extra === 'stad'
  let per = period(checkin, fjall)
  // Vecka 7 har eget pris bara där det skiljer sig; annars sportlovet.
  if (per === 'v7' && !('v7' in o)) per = 'feb'
  // Österrike och Italien: vecka 10 kostar som januari, Fasching är över.
  const vecka = o[per] !== undefined ? o[per] : (per === 'mars' && o.kalla === PRISLISTOR ? o.jan : null)
  if (!vecka) return null
  // Schweiz bygger på familjeboenden; för ett par vore det långt över ett hotellrum.
  if (o.kalla === SCHWEIZ && antal <= 2) return null
  // Priset gäller en enhet för fyra. Fem–sex personer behöver en för sex
  // (ca 1,5 gånger), fler än sex en enhet för fyra per påbörjat fyrtal.
  const stugor = antal <= 6 ? 1 : Math.ceil(antal / 4)
  // Ett par: en stuga för två–tre bäddar kostade i SkiStars mätning 6 dec 2026
  // ungefär tre fjärdedelar av en för fyra i Sälen, Åre och Vemdalen. I Trysil,
  // Hemsedal och Alperna finns ingen sådan mätning, där står priset för fyra kvar.
  const fullt = Boolean(o.fullt?.includes(per))
  const tva = antal <= 2 && PAR.has(slug)
  const storlek = tva ? PAR_ANDEL : antal <= 4 ? 1 : antal <= 6 ? 1.5 : stugor
  // Fem nätter eller fler kostar en hel vecka; kortare vistelser kostar mer per natt.
  const andel = natter >= 5 && natter <= 7 ? 1 : natter < 5 ? (natter / 7) * 1.25 : natter / 7
  const stad = fjall || o.stad ? STADNING * stugor : 0
  const linne = fjall ? LINNE * antal : 0
  const skatt = o.extra === 'skatt' ? SKATT_NATT * Math.max(1, vuxna) * natter : 0
  const runda = (x) => Math.round(x / 100) * 100
  return {
    lag: runda(vecka[0] * storlek * andel + stad + linne + skatt),
    hog: runda(vecka[1] * storlek * andel + stad + linne + skatt),
    period: per,
    periodNamn: PERIODNAMN[per],
    enhet: tva ? 'två' : antal <= 4 ? 'fyra' : antal <= 6 ? 'sex' : `${stugor} st för fyra`,
    kalla: o.kalla,
    skistar: Boolean(o.skistar),
    fjall,
    matt: 'matt' in o ? o.matt : MATT,
    natter,
    checkin,
    antal,
    stad: Boolean(o.stad),
    // Bara där priset är avläst mot lediga boenden stiger det när veckan fylls.
    fullt,
    // Priset är det som var ledigt vid mätningen; de billigaste stugorna bokas först.
    stiger: o.kalla === SCHWEIZ ? 'Priset stiger ju senare du bokar.' : o.kalla === PRISLISTOR ? '' : fullt ? 'Nästan fullbokat, så boka snart.' : 'De billigaste tar slut först, så boka i god tid.',
  }
}

/** För en vecka utan pris: säljer SkiStar här, och är veckan nästan fullbokad? */
export function boendeLage(slug, checkin) {
  const o = BOENDEPRIS[slug]
  if (!o || !checkin) return { skistar: false, fullt: false }
  let per = period(checkin, o.extra === 'stad')
  if (per === 'v7' && !('v7' in o)) per = 'feb'
  return { skistar: Boolean(o.skistar), fullt: Boolean(o.fullt?.includes(per)) }
}

/**
 * Pris från SkiStars senaste läsning (app/api/boende) i samma form som typpris.
 * Gäller en vecka, fem–sju nätter; null när för få stugor är lediga för ett pris.
 */
export function medLive(slug, checkin, natter, antal, live) {
  const o = BOENDEPRIS[slug]
  // För få lediga för ett spann: det billigaste som finns kvar.
  const kvar = live && (live.lag == null || live.hog == null) && live.billigast != null
  if (kvar) live = { ...live, lag: live.billigast, hog: live.billigast, fullt: true }
  if (!o?.skistar || !live || live.lag == null || live.hog == null || natter < 5 || natter > 7 || antal > 6) return null
  const per = period(checkin, true)
  const extra = STADNING + LINNE * antal
  const runda = (x) => Math.round(x / 100) * 100
  const tid = new Date(live.hamtad)
  const del = Number.isNaN(tid.getTime()) ? null : Object.fromEntries(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(tid).map((p) => [p.type, p.value]))
  const matt = del ? `${del.day} ${del.month.replace('.', '')} kl. ${del.hour}:${del.minute}` : null
  // Ett pris att räkna med: medianen av de lediga. Spannet står kvar i texten.
  const ett = !kvar && live.mitt != null ? runda(live.mitt + extra) : null
  return {
    lag: ett ?? runda(live.lag + extra),
    hog: ett ?? runda(live.hog + extra),
    spann: ett != null ? [runda(live.lag + extra), runda(live.hog + extra)] : null,
    rumMin: live.rumMin ?? null,
    tvaRum: live.tvaRum != null && !kvar ? runda(live.tvaRum + extra) : null,
    naraPris: live.naraPris != null ? runda(live.naraPris + extra) : null,
    period: per,
    periodNamn: PERIODNAMN[per],
    enhet: live.enhet,
    live: true,
    avstand: kvar ? live.billigastM ?? null : live.avstand ?? null,
    by: live.by || null,
    sovrum: live.sovrum ?? null,
    kvar,
    kalla: SKISTAR,
    skistar: true,
    fjall: true,
    matt,
    natter,
    checkin,
    antal,
    stad: false,
    fullt: Boolean(live.fullt),
    stiger: kvar ? 'Nästan fullbokat. Det här är det billigaste som finns kvar.' : live.fullt ? 'Nästan fullbokat, så boka snart.' : 'De billigaste tar slut först, så boka i god tid.',
  }
}
