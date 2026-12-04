/**
 * Vad boendet brukar kosta vid varje ort: ett uppmätt typpris för en hel
 * stuga eller lägenhet för fyra personer en vecka, per period i säsongen.
 * Fabian valde 2026-12-04 typpris före livepris från Google Hotels: svenskar
 * hyr en hel stuga en vecka, och Google visar mest hotellrum.
 *
 * Varje spann är [låg, hög] i kronor för en vecka och går från den
 * billigaste fjärdedelen till mitten av det som mättes; det är "en vanlig
 * stuga", inte den billigaste och inte lyxen. Underlaget, med en källa för
 * varje siffra, ligger i /mnt/project-files/alpkoll/boendepris/ (2-norden,
 * 3-frankrike-schweiz-andorra, 4-osterrike-italien). Mäts om varje månad.
 *
 * Orter som saknas har inget pris vi kan stå för; där visas boendet utan
 * belopp som förut.
 *
 * Perioder: jan (låg: från trettondagen till februari, mars efter v10 och
 * april), feb (sportlov v6–9, samma veckor som franska lovet och tyska
 * Fasching), mars (v10: i fjällen mitt emellan, i Alperna som januari),
 * jul, nyar, pask (veckan runt påsk).
 */

export const MATT = '4 dec 2026'

// kalla: var siffrorna kommer ifrån, som de skrivs på sidan ("Källa: …").
// matt: när de mättes, om inte MATT.
// skistar: boendet bokas hos SkiStar, och länken dit visas först.
// extra: 'stad' = städning och linne ingår inte hos säljaren och läggs till;
//        'skatt' = turistskatten läggs till.
const SKISTAR = 'SkiStars bokning'
const PRIVAT = 'privata uthyrares priser på Stugbasen'
const FRANKRIKE = 'franska uthyrares lägenhetsveckor'
const PRISLISTOR = 'boendenas prislistor för säsongen'
const SCHWEIZ = 'Bank Clers studie av sportlovet 2026'

export const BOENDEPRIS = {
  // Sverige och Norge, SkiStar: uppmätt i SkiStars bokning 4 dec 2026, hela
  // veckor söndag–söndag, enheter med 4–6 bäddar, lediga den dagen.
  salen: { kalla: SKISTAR, skistar: true, extra: 'stad', jan: [4400, 4900], feb: [10500, 11800], mars: [6700, 7500], jul: [7700, 8800], nyar: [10600, 13300], pask: [7500, 8700] },
  are: { kalla: SKISTAR, skistar: true, extra: 'stad', jan: [4100, 4500], feb: [10000, 12500], mars: [5900, 6200], jul: [7300, 9400], nyar: [12700, 15000], pask: [8600, 11400] },
  vemdalen: { kalla: SKISTAR, skistar: true, extra: 'stad', jan: [4500, 5500], feb: [10500, 12000], mars: [6200, 8000], jul: [9200, 11100], nyar: [13800, 16800], pask: [8800, 11000] },
  trysil: { kalla: SKISTAR, skistar: true, extra: 'stad', jan: [10900, 12000], feb: [28700, 31000], jul: [18000, 18400], nyar: [28000, 30000], pask: [22000, 25100] },
  hemsedal: { kalla: SKISTAR, skistar: true, extra: 'stad', jan: [5900, 6700], feb: [10800, 13500], mars: [10200, 11000], jul: [9500, 10500], nyar: [14200, 15700], pask: [9400, 13600] },
  // Övriga svenska fjäll: privata ägares pris per vecka, lägsta till högsta.
  'idre-fjall': { kalla: PRIVAT, extra: 'stad', jan: [4000, 6000], feb: [10000, 14000] },
  branas: { kalla: PRIVAT, extra: 'stad', jan: [5500, 6500], feb: [7500, 9000] },
  klappen: { kalla: PRIVAT, extra: 'stad', jan: [3800, 5500], feb: [8000, 10000] },
  funasfjallen: { kalla: PRIVAT, extra: 'stad', jan: [5000, 6500], feb: [9500, 11500] },
  hemavan: { kalla: PRIVAT, extra: 'stad', jan: [5000, 6000], feb: [8000, 9500] },
  // Frankrike och Andorra: lägenhet för fyra, lördag till lördag.
  chamonix: { kalla: FRANKRIKE, extra: 'skatt', jan: [9000, 15000], feb: [14000, 17000], jul: [12500, 18500], nyar: [20500, 33000], pask: [8500, 10500] },
  courchevel: { kalla: FRANKRIKE, extra: 'skatt', jan: [10500, 11500], feb: [22000, 25000], jul: [15500, 17000], nyar: [21500, 23000], pask: [10500, 12000] },
  meribel: { kalla: FRANKRIKE, extra: 'skatt', jan: [12500, 15000], feb: [23000, 31500], jul: [15500, 23000], nyar: [34000, 48500], pask: [11500, 15000] },
  'val-thorens': { kalla: FRANKRIKE, extra: 'skatt', jan: [19500, 23000], feb: [28000, 40000], jul: [18500, 24000], nyar: [27500, 43000], pask: [15000, 19000] },
  tignes: { kalla: FRANKRIKE, extra: 'skatt', jan: [14000, 17500], feb: [21000, 27500], jul: [14500, 22000], nyar: [43500, 53000], pask: [12500, 15500] },
  'val-d-isere': { kalla: FRANKRIKE, extra: 'skatt', jan: [15000, 16000], feb: [23500, 26000], jul: [20000, 22000], nyar: [27500, 31500], pask: [11000, 15000] },
  'les-arcs': { kalla: FRANKRIKE, extra: 'skatt', jan: [12500, 17500], feb: [23500, 39000], jul: [16500, 26000], nyar: [37500, 45500], pask: [11000, 16000] },
  'la-plagne': { kalla: FRANKRIKE, extra: 'skatt', jan: [9500, 11000], feb: [16500, 19500], jul: [12000, 14500], nyar: [20000, 31000], pask: [8000, 10000] },
  'alpe-d-huez': { kalla: FRANKRIKE, extra: 'skatt', jan: [7500, 10000], feb: [17500, 19500], jul: [13500, 16000], nyar: [19500, 30500], pask: [6500, 8500] },
  'les-deux-alpes': { kalla: FRANKRIKE, extra: 'skatt', jan: [11500, 14000], feb: [16000, 22000], jul: [12000, 16000], nyar: [24500, 31000], pask: [10500, 12000] },
  'serre-chevalier': { kalla: FRANKRIKE, extra: 'skatt', jan: [5500, 8000], feb: [13500, 18000], jul: [10500, 13000], nyar: [16000, 19500], pask: [5500, 7000] },
  grandvalira: { kalla: FRANKRIKE, extra: 'skatt', jan: [11500, 15000], feb: [21000, 23000], jul: [13500, 17000], nyar: [12500, 14500], pask: [11000, 13500] },
  // Österrike och Italien: lägenhet för fyra ur boendenas prislistor.
  ischgl: { kalla: PRISLISTOR, extra: 'skatt', jan: [11000, 19000], feb: [14000, 23000], jul: [14000, 23000], nyar: [14000, 23000], pask: [14000, 23000] },
  kitzbuehel: { kalla: PRISLISTOR, extra: 'skatt', jan: [11500, 17500], feb: [12500, 18000], jul: [12500, 18000], nyar: [12500, 18000], pask: [12500, 18000] },
  mayrhofen: { kalla: PRISLISTOR, extra: 'skatt', jan: [16500, 20000], feb: [21500, 24000], jul: [22000, 24000], nyar: [22000, 24000], pask: [21500, 23000] },
  'st-anton': { kalla: PRISLISTOR, extra: 'skatt', jan: [18500, 23000], feb: [19000, 24000], jul: [19000, 24000], nyar: [19000, 24000], pask: [16000, 22000] },
  solden: { kalla: PRISLISTOR, extra: 'skatt', jan: [20500, 22000], feb: [23500, 25000], jul: [24500, 25500], nyar: [24500, 25500], pask: [23500, 24500] },
  'lech-zuers': { kalla: PRISLISTOR, extra: 'skatt', jan: [18500, 27000], feb: [27500, 34000], jul: [27500, 35000], nyar: [27500, 35000], pask: [26500, 31000] },
  saalbach: { kalla: PRISLISTOR, extra: 'skatt', jan: [21500, 24500], feb: [22500, 26000], jul: [22500, 26000], nyar: [22500, 26000], pask: [21500, 24500] },
  'zell-am-see-kaprun': { kalla: PRISLISTOR, extra: 'skatt', jan: [12500, 16000], feb: [13000, 16500], jul: [13000, 16500], nyar: [13000, 16500], pask: [12000, 16000] },
  'bad-gastein': { kalla: PRISLISTOR, extra: 'skatt', jan: [14000, 16000], feb: [16500, 20000], jul: [16500, 21000], nyar: [16500, 21000], pask: [14000, 16000] },
  livigno: { kalla: PRISLISTOR, extra: 'skatt', jan: [15000, 16000], feb: [19000, 20000], jul: [27000, 29000], nyar: [27000, 29000], pask: [13000, 14000] },
  'val-gardena': { kalla: PRISLISTOR, extra: 'skatt', jan: [11000, 15000], feb: [13500, 20000], jul: [15500, 23000], nyar: [15500, 23000], pask: [11000, 15000] },
  'alta-badia': { kalla: PRISLISTOR, extra: 'skatt', jan: [15500, 19500], feb: [16500, 21500], jul: [19000, 25000], nyar: [19000, 25000], pask: [14500, 17500] },
  cervinia: { kalla: PRISLISTOR, extra: 'skatt', jan: [12000, 16000], feb: [15500, 21500], jul: [23500, 25500], nyar: [23500, 25500], pask: [12000, 16000] },
  // Schweiz: bara sportlovsveckan är uppmätt (bokad i mars respektive oktober).
  zermatt: { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [54500, 79500] },
  verbier: { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [37500, 43000] },
  'saas-fee': { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [29500, 46000] },
  laax: { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [35000, 47500] },
  'st-moritz': { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [47000, 50000] },
  engelberg: { kalla: SCHWEIZ, matt: 'feb 2026', extra: 'skatt', feb: [28000, 34500] },
}

// Städning och linne när de inte ingår: ca 1 000 kr per stuga och 150 kr per
// person (SkiStar, Idre Fjäll, Branäs; stuga.se). Turistskatten i Alperna:
// 2,5–5 € per person och natt, ca 40 kr.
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

/** Perioden en vecka som börjar `datum` (ÅÅÅÅ-MM-DD) hör till. */
export function period(datum) {
  const t = Date.parse(`${datum}T00:00:00Z`)
  const d = new Date(t)
  const ar = d.getUTCFullYear(), man = d.getUTCMonth() + 1, dag = d.getUTCDate()
  if (man === 12 && dag >= 26) return 'nyar'
  if (man === 1 && dag <= 2) return 'nyar'
  if (man === 12 && dag >= 19) return 'jul'
  const p = pask(ar)
  if (t >= p - 8 * 86400000 && t <= p + 1 * 86400000) return 'pask'
  // Sportlovet: veckorna 6–9, från första fredagen i februari till början av mars.
  if ((man === 2 && dag >= 6) || (man === 3 && dag <= 5)) return 'feb'
  if (man === 3 && dag <= 12) return 'mars'
  return 'jan'
}

const PERIODNAMN = { jan: 'en vanlig vintervecka', feb: 'sportlovsveckorna', mars: 'början av mars', jul: 'julveckan', nyar: 'nyårsveckan', pask: 'påskveckan' }

/**
 * Boendet för sällskapet: ett spann i kronor, eller null när orten eller
 * perioden saknar uppmätt pris.
 *
 * @param slug     orten
 * @param checkin  första natten, ÅÅÅÅ-MM-DD
 * @param natter   antal nätter
 * @param antal    personer i sällskapet, barn inräknade
 */
export function typpris(slug, checkin, natter, antal) {
  const o = BOENDEPRIS[slug]
  if (!o || !checkin || !(natter >= 1) || !(antal >= 1)) return null
  const per = period(checkin)
  // Vecka 10 utan egen mätning: i fjällen mitt emellan januari och
  // sportlovet, i Alperna som januari (franska lovet är slut).
  const mitt = o.jan && o.feb ? [Math.round((o.jan[0] + o.feb[0]) / 2), Math.round((o.jan[1] + o.feb[1]) / 2)] : null
  const vecka = o[per] || (per === 'mars' ? (o.extra === 'stad' ? mitt : o.jan) : null)
  if (!vecka) return null
  // Priset gäller en stuga för fyra. Fem–sex personer behöver en för sex
  // (ca 1,5 gånger, SkiStar jan 2027), sju–åtta två stugor för fyra.
  const storlek = antal <= 4 ? 1 : antal <= 6 ? 1.5 : antal / 4
  // Fem nätter eller fler kostar en hel vecka (lördag eller söndag till
  // samma dag); kortare vistelser kostar mer per natt.
  const andel = natter >= 5 && natter <= 7 ? 1 : natter < 5 ? (natter / 7) * 1.25 : natter / 7
  const stugor = antal <= 6 ? 1 : Math.ceil(antal / 4)
  const extra = o.extra === 'stad' ? STADNING * stugor + LINNE * antal : SKATT_NATT * antal * natter
  const runda = (x) => Math.round(x / 100) * 100
  return {
    lag: runda(vecka[0] * storlek * andel + extra),
    hog: runda(vecka[1] * storlek * andel + extra),
    period: per,
    periodNamn: PERIODNAMN[per],
    kalla: o.kalla,
    skistar: Boolean(o.skistar),
    extra: o.extra,
    matt: o.matt || MATT,
    natter,
    checkin,
  }
}
