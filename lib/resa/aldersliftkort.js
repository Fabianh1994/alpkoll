/**
 * Liftkort för barn och seniorer, sex dagar i huvudsäsong 26/27, som
 * planeraren räknar veckan med när läsaren angett barnens ålder.
 *
 * Hämtat 2026-12-03 från ortens eller liftbolagets egen prissida (kalla).
 * Bara belopp som lästs på sidan står här. Kläppen, Geilo och Voss visar
 * inget fast veckopris; där står bara åldersreglerna, och barnens kort
 * räknas inte in.
 *
 * - gratis: åldern (år) under vilken barn åker gratis
 * - smabarn: { till, pris } för de minsta när de inte åker gratis
 * - barn:   { fran, till, pris } i ortens valuta; pris null = inte läst
 * - senior: { fran, pris } eller { ingen: true } när orten saknar seniorpris
 * - perDatum: orten sätter priset per datum och visar inget fast veckopris
 *
 * Åldersgränser som orterna anger som födelseår är omräknade till ålder
 * säsongen 26/27, ungefärligt (±1 år beroende på födelsedag).
 *
 * ── UPPDATERAS VARJE HÖST, samtidigt som lib/liftkortspriser.js ──
 */

export const HAMTAD = '2026-12-03'

const skistar = (pris, kalla, valuta = 'SEK') => ({ valuta, gratis: 7, barn: { fran: 7, till: 17, pris }, senior: { fran: 65, pris }, not: 'Ordinarie pris för sportlovsveckan; köpt på nätet i förväg är det billigare, och andra veckor kostar det olika. Ungdom och senior betalar samma pris.', kalla })
const ARLBERG = { valuta: 'EUR', gratis: 0, smabarn: { till: 7, pris: 66 }, barn: { fran: 8, till: 15, pris: 276 }, senior: { fran: 65, pris: 405 }, kalla: 'https://www.skiarlberg.at/en/tickets-season-times/prices-tickets-winter' }
const ALPINCARD = { valuta: 'EUR', gratis: 6, barn: { fran: 6, till: 15, pris: 220 }, senior: { ingen: true }, kalla: 'https://www.zellamsee-kaprun.com/en/sport/winter/skiing/ski-passes' }
const TROIS = { valuta: 'EUR', gratis: 5, barn: { fran: 5, till: 17, pris: 345 }, senior: { fran: 75, pris: 105 }, kalla: 'https://www.les3vallees.com/fr/guide/tous-les-forfaits-de-ski/forfaits-semaines' }
const ESPACE = { valuta: 'EUR', gratis: 8, barn: { fran: 8, till: 18, pris: 378 }, senior: { fran: 65, pris: 378 }, not: 'Från 75 år åker man gratis.', kalla: 'https://www.valdisere.ski/fr/tarifs-forfait' }
const OTZTAL = (kalla) => ({ valuta: 'EUR', gratis: 4, smabarn: { till: 7, pris: 12 }, barn: { fran: 8, till: 14, pris: 258 }, kalla })

export const ALDERSLIFTKORT = {
  // SkiStar: ordinarie pris ("Online samma dag") för SkiPass 6–8 dagar med start
  // lör 27.2.2027, samma pristyp och vecka som vuxenpriset i databasen (migration
  // 064) och i lib/liftkortspriser.js. Trysil och Hemsedal i NOK, som vuxenpriset.
  // Sälen och Vemdalen omlästa 2026-12-21 (migration 070), Åre 2026-12-28 (071).
  salen: skistar(2780, 'https://www.skistar.com/sv/boka-online/skipass/salen/?date=2027-02-27&category=8&length=11231134%3AD%3A08'),
  trysil: skistar(3348, 'https://www.skistar.com/sv/boka-online/skipass/trysil/?date=2027-02-27&category=17&length=13777797%3AD%3A08', 'NOK'),
  are: skistar(3327, 'https://www.skistar.com/sv/boka-online/skipass/are/?date=2027-02-27&category=10&length=11764322%3AD%3A08'),
  hemsedal: skistar(3316, 'https://www.skistar.com/sv/boka-online/skipass/hemsedal/?date=2027-02-27&category=21&length=12742957%3AD%3A08', 'NOK'),
  vemdalen: skistar(2825, 'https://www.skistar.com/sv/boka-online/skipass/vemdalen/?date=2027-02-27&category=12&length=11131304%3AD%3A08'),
  branas: { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 2080 }, senior: { fran: 65, pris: 2080 }, not: 'Barnens gratiskort kostar 55 kr.', kalla: 'https://www.branas.se/skidakning-i-branas/liftkort/' },
  funasfjallen: { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 2505 }, senior: { fran: 65, pris: 2505 }, not: 'Barn under 7 år åker gratis med hjälm. Köpt minst 30 dagar före är det billigare.', kalla: 'https://hamra.r360online.se/client/product/liftkort-1001/veckokort-6-8-dagar-liftkort-53185' },
  stoten: { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 2352 }, senior: { ingen: true }, not: 'Barn till och med 6 år åker gratis med hjälm, men behöver keycard (65 kr). Nätpris för sportlovsveckan.', kalla: 'https://www.stoten.se/skidakning/skipass/' },
  'romme-alpin': { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 1990 }, senior: { fran: 65, pris: 1990 }, not: 'Barn till och med 6 år åker gratis men behöver ett förbokat kort. Ett nytt kort kostar 60 kr.', kalla: 'https://www.rommealpin.se/sv/skipass' },
  kungsberget: { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 1765 }, senior: { fran: 65, pris: 1765 }, not: 'Barnens gratiskort kostar 55 kr.', kalla: 'https://www.kungsberget.se/skidakning-i-kungsberget/liftkort/' },
  klappen: { valuta: 'SEK', gratis: 8, barn: { fran: 8, till: 15, pris: null }, senior: { fran: 65, pris: null }, not: 'Barn till och med 7 år åker gratis men behöver Keycard.', kalla: 'https://www.klappen.se/skidakning/skipass/' },
  hemavan: { valuta: 'SEK', gratis: 7, barn: { fran: 7, till: 17, pris: 2320 }, senior: { fran: 65, pris: 2320 }, kalla: 'https://quickbook.hemavan.nu/sv/se-gora/2463522/liftkort-%E2%80%93-6%E2%80%938-dagar/detaljer' },
  geilo: { valuta: 'NOK', gratis: 7, barn: { fran: 7, till: 17, pris: null }, senior: { fran: 65, pris: null }, not: 'Barnens gratiskort kostar 75 NOK.', kalla: 'https://www.skigeilo.no/en/ski-pass' },
  voss: { valuta: 'NOK', gratis: 7, barn: null, senior: null, kalla: 'https://www.vossresort.no/en/your-stay/prices/' },
  'st-anton': ARLBERG,
  'lech-zuers': ARLBERG,
  mayrhofen: { valuta: 'EUR', gratis: 6, barn: { fran: 6, till: 14, pris: 179.5 }, senior: { ingen: true }, not: 'Barn upp till 5 år åker gratis med en betalande vuxen.', kalla: 'https://www.zillertal.at/dein-winter/ab-auf-die-piste/zillertaler-superskipass' },
  solden: OTZTAL('https://www.soelden.com/de/aktivitaeten/winter/skifahren-snowboarden/skipaesse-preise/winter'),
  obergurgl: { ...OTZTAL('https://www.gurgl.com/de/aktivitaeten/winter/skifahren-snowboarden/skipaesse-preise/skipasspreise'), senior: { fran: 75, pris: 258 } },
  ischgl: { valuta: 'EUR', gratis: 8, barn: { fran: 8, till: 16, pris: 257 }, senior: { fran: 65, pris: 406 }, kalla: 'https://www.ischgl.com/en/winter/operating-times-prices/skipass-prices-silvretta' },
  saalbach: ALPINCARD,
  'zell-am-see-kaprun': ALPINCARD,
  'bad-gastein': { valuta: 'EUR', gratis: 6, barn: { fran: 6, till: 15, pris: 216.5 }, senior: { ingen: true }, kalla: 'https://www.skigastein.com/en/tickets-lifts/winter-tickets/multi-day-tickets/' },
  verbier: { valuta: 'CHF', gratis: 7, barn: { fran: 7, till: 14, pris: 205 }, senior: { ingen: true }, not: 'Från ungefär 77 år åker man gratis.', kalla: 'https://www.verbier4vallees.ch/fr/informations-utiles/prix-des-forfaits-hiver' },
  'val-thorens': TROIS,
  meribel: TROIS,
  courchevel: TROIS,
  tignes: ESPACE,
  'val-d-isere': ESPACE,
  'la-plagne': { valuta: 'EUR', gratis: 5, barn: { fran: 5, till: 12, pris: 296 }, senior: { fran: 65, pris: 296 }, not: 'Barnpriset gäller La Plagne, inte hela Paradiski.', kalla: 'https://www.skipass-laplagne.com/fr/tarifs-publics' },
  'les-deux-alpes': { valuta: 'EUR', gratis: 5, barn: { fran: 5, till: 12, pris: 266.5 }, senior: { fran: 65, pris: 311.5 }, kalla: 'https://www.les2alpes.com/hiver/skier-aux-2-alpes/preparer-sa-journee-de-ski/acheter-mon-ski-pass/' },
  livigno: { valuta: 'EUR', gratis: 8, barn: { fran: 8, till: 15, pris: 187 }, senior: { fran: 65, pris: 318.5 }, not: 'Barn upp till 7 år åker gratis om en vuxen köper kort för lika många dagar.', kalla: 'https://www.skipasslivigno.com/it/tariffe-skipass-livigno/' },
}

/**
 * Barnens liftkort i kronor för sex dagar. `alder` är barnens åldrar;
 * `tillKr` räknar om från ortens valuta. Barn vars pris inte är känt
 * hamnar i `okanda` (deras åldrar) och räknas inte in i `kr`. Null när
 * orten saknas i listan eller inget barn har ett känt pris.
 */
export function barnensLiftkort(slug, alder, tillKr, regler = ALDERSLIFTKORT[slug]) {
  const a = regler
  if (!a || !alder?.length) return null
  let summa = 0
  let gratis = 0
  const okanda = []
  for (const x of alder) {
    if (a.gratis && x < a.gratis) { gratis++; continue }
    const grupp = a.smabarn && x <= a.smabarn.till ? a.smabarn
      : a.barn && x >= a.barn.fran && x <= a.barn.till ? a.barn : null
    const kr = grupp?.pris != null ? tillKr(grupp.pris, a.valuta) : null
    if (kr == null) { okanda.push(x); continue }
    summa += kr
  }
  if (okanda.length === alder.length) return null
  return { kr: summa, gratis, okanda, kalla: a.kalla }
}
