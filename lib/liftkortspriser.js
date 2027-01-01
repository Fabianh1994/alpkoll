/**
 * Vad vi kan stå för om varje orts liftkortspris.
 *
 * Sidan /liftkortspriser visar bara belopp som är hämtade från ortens egen
 * sida och kontrollerade mot en produkt vi kan namnge. Databasen innehåller
 * fler tal än så: tre orter bär värden som aldrig hämtats, från tiden innan
 * migration 019, och dem visar vi inte. Ett tal vi inte kan belägga är
 * sämre än inget tal — samma hållning som migration 020, som nollade fyra
 * omöjliga veckopriser hellre än att låta dem stå.
 *
 * Listan är redaktionell och underhålls för hand, som spegling av
 * docs/liftkortspriser.md. Den ligger i kod och inte i databasen därför att
 * den beskriver vad VI vet om priset, inte vad orten tar betalt. Går de
 * isär ska dokumentet vinna; det är där skälen står utskrivna.
 *
 * BEROENDE: listan förutsätter att migration 020 och 021 är körda.
 * Före 021 bär Livigno och Voss sina gamla värden i databasen medan tabellen
 * nedan märker dem 26/27 — sidan skulle då sätta årets etikett på förra årets
 * pris, och Voss dessutom räknas om från fel valuta. Kör SQL:en före deploy.
 *
 * Uppdaterad 2026-08-25. Geilo fick 26/27-pris i omkontrollen
 * 2026-11-25, Vemdalen 2026-12-07 (migration 063). Nästa genomgång: början av oktober, när de sju
 * årstidsblockerade orterna har publicerat. Ruka anger 2 oktober och är
 * den enda med ett datum; ta hela rundan då.
 */

/**
 * Vad ett pris omfattar, i två delar.
 *
 * Delningen finns därför att andra halvan bara gäller 26/27-priser.
 * Referensveckan ligger i februari 2027. En ort som inte publicerat nästa
 * säsong bär sitt gamla pris märkt 25/26 (ingen ort gör det 2026-11-25,
 * men grenen och fotnoten finns kvar till nästa höst). På ortsidan, där säsongen skrivs
 * ut intill definitionen, blev "Säsongen 2025/2026" följt av "Referensvecka
 * är v9 2027" en motsägelse.
 *
 * Prislistesidan visar båda delarna tillsammans som DEFINITION — där står
 * säsongen som etikett per rad i stället, och tabellen bär båda sorterna.
 */
import { ALDERSLIFTKORT } from './resa/aldersliftkort.js'

export const OMFATTNING =
  'Vuxen, sex sammanhängande dagar, huvudsäsong.'

/**
 * Vilket av ortens priser som visas. Beslut av Fabian 2026-12-08, efter
 * tio testläsare: ordinarie pris för alla orter, så att Sälen och Ischgl
 * jämförs på samma sorts pris. Fjällorternas lägre pris på nätet i förväg
 * står i VERIFIERADE[slug].forkop och visas bredvid (migration 064).
 *
 * Tidigare samma dag valdes förköpspris i Norden. Läsarna, båda
 * journalisterna först, läste då jämförelsen med Alperna som vinklad.
 */
export const PRISTYP_ORDINARIE = 'Ordinarie pris, det du betalar utan förköp.'

/** Vilket av ortens priser som visas, som en mening för ortsidan. */
export function pristyp(ort) {
  return VERIFIERADE[ort.slug]?.pristyp || PRISTYP_ORDINARIE
}

/**
 * Går det fortfarande att köpa? Sant till och med den sista köpdagen
 * ("2027-01-17") i svensk tid, falskt från dagen efter.
 */
export function garAttKopa(senast, idag = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(idag) <= senast
}

/**
 * Förköpet i kronor eller ortens valuta: { vecka, dag, senast } eller null.
 * Bara när det faktiskt är lägre än priset i databasen; före migration 064
 * står SkiStar fortfarande med förköpspris där, och då visas inget dubbelt.
 * Null också när sista köpdagen har passerat (styrelsen 2026-12-28: Idres
 * pris hade annars stått kvar efter 17 januari).
 */
export function forkop(ort, idag = new Date()) {
  const f = VERIFIERADE[ort.slug]?.forkop
  const vecka = Number(ort.lift_pass_week_eur)
  if (!f || !vecka || f.vecka >= vecka || !garAttKopa(f.senast, idag)) return null
  return f
}

/**
 * Familjepasset, som två vuxna delar på: { pris, forkop } i ortens
 * valuta, eller null. `forkop` är null när sista köpdagen har passerat;
 * det ordinarie priset gäller fortfarande.
 */
export function familjepass(ort, idag = new Date()) {
  const fp = VERIFIERADE[ort.slug]?.familjepass
  return fp ? { ...fp, forkop: forkop(ort, idag) ? fp.forkop : null } : null
}

/**
 * Hur mycket under ordinarie pris förköpet ligger, i hela procent, eller null.
 * Utan datumspärr: rabatten är densamma för de senare veckorna, som går att
 * köpa i förväg även när vecka 9 har gått ut.
 */
export function forkopsRabatt(ort) {
  const f = VERIFIERADE[ort.slug]?.forkop
  const vecka = Number(ort.lift_pass_week_eur)
  return f && f.vecka < vecka ? Math.round((1 - f.vecka / vecka) * 100) : null
}

/**
 * Hela regeln, för prislistan och indexet. Rabattspannet och namnen
 * räknas fram ur datan, så texten följer med när priserna ändras.
 */
export function pristypRegel(orter = [], { forkopUnder = true } = {}) {
  const rabatter = orter.map(forkopsRabatt).filter((r) => r != null)
  const lag = Math.min(...rabatter)
  const hog = Math.max(...rabatter)
  const natet = orter
    .filter((o) => VERIFIERADE[o.slug]?.pristyp === PRISTYP_NATET)
    .map((o) => o.name)
    .sort((a, b) => a.localeCompare(b, 'sv'))
  const lista = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' och $1')
  const utom = natet.length ? ` utom ${lista(natet)}, som visar priset på nätet` : ''
  const forkopText = !rabatter.length ? ''
    : forkopUnder ? ` Där fjällorten säljer billigare i förväg står det priset under, ${lag === hog ? lag : `${lag}–${hog}`} procent lägre.`
      : ` Fjällorter som säljer billigare i förväg är ${lag === hog ? lag : `${lag}–${hog}`} procent billigare då; det priset står i prislistan.`
  return `Ordinarie pris för alla orter${utom}.${forkopText}`
}

/**
 * Barn- och seniorpris för sex dagar, ordinarie pris i ortens valuta, för
 * samma kort som vuxenpriset. Lästa på ortens egen sida 2026-12-08, start
 * 27.2.2027 (rapporter i /mnt/project-files/alpkoll/pressutskick/omlasning-dec/).
 * Åldrar som orten anger i födelseår är omräknade till ålder 27.2.2027.
 *
 * barn: { fran, till, pris } · gratis: barn under den åldern åker gratis
 * senior: { fran, pris } (pris 0 = gratis) · { ingen: true } när ortens
 * prislista saknar seniorpris · null när vi inte vet.
 *
 * Går före lib/resa/aldersliftkort.js, både på ortsidan och i planeraren
 * (aldersRegler nedanför).
 */
export const ALDERSPRIS = {
  // Norden
  branas: { barn: { fran: 7, till: 17, pris: 2080 }, gratis: 7, senior: { fran: 65, pris: 2080 } },
  hemavan: { barn: { fran: 7, till: 17, pris: 2320 }, gratis: 7, senior: { fran: 65, pris: 2320 } },
  // Idre: läst av Fabian i ortens bokning 2026-12-09 (start 27.2, sex dagar).
  'idre-fjall': { barn: { fran: 8, till: 15, pris: 2451 }, gratis: 8, senior: { fran: 65, pris: 2451 } },
  riksgransen: { barn: { fran: 8, till: 15, pris: 2138 }, gratis: 8, senior: { fran: 65, pris: 2138 } },
  klappen: { barn: { fran: 8, till: 15, pris: 2600 }, gratis: 8, senior: { fran: 65, pris: 2600 } },
  // Stöten: prislistan 2026/27, högsta nivån för ungdom 7–17 (se VERIFIERADE).
  stoten: { barn: { fran: 7, till: 17, pris: 2352 }, gratis: 7, senior: { ingen: true } },
  // Romme och Kungsberget: lästa 2027-01-01 (se VERIFIERADE).
  'romme-alpin': { barn: { fran: 7, till: 17, pris: 1990 }, gratis: 7, senior: { fran: 65, pris: 1990 } },
  kungsberget: { barn: { fran: 7, till: 17, pris: 1765 }, gratis: 7, senior: { fran: 65, pris: 1765 } },
  voss: { barn: { fran: 7, till: 19, pris: 2040 }, gratis: 7, senior: { fran: 65, pris: 2040 } },
  geilo: { barn: { fran: 7, till: 17, pris: 2570.5 }, gratis: 7, senior: { fran: 65, pris: 2570.5 } },
  hafjell: { barn: { fran: 7, till: 17, pris: 2909 }, gratis: 7, senior: { fran: 65, pris: 2979 } },
  levi: { barn: { fran: 6, till: 11, pris: 159 }, gratis: 6, senior: { fran: 65, pris: 159 } },
  ruka: { barn: { fran: 6, till: 11, pris: 163 }, gratis: 6, senior: { fran: 65, pris: 242 } },
  // Österrike
  mayrhofen: { barn: { fran: 6, till: 14, pris: 179.5 }, gratis: 6, senior: { ingen: true } },
  kitzbuehel: { barn: { fran: 6, till: 15, pris: 211.5 }, gratis: 6, senior: { ingen: true } },
  'bad-gastein': { barn: { fran: 6, till: 15, pris: 216.5 }, gratis: 6, senior: { ingen: true } },
  solden: { barn: { fran: 8, till: 14, pris: 258 }, gratis: null, senior: { fran: 75, pris: 258 } },
  obergurgl: { barn: { fran: 8, till: 14, pris: 258 }, gratis: null, senior: { fran: 75, pris: 258 } },
  saalbach: { barn: { fran: 6, till: 15, pris: 220 }, gratis: 6, senior: { ingen: true } },
  'zell-am-see-kaprun': { barn: { fran: 6, till: 15, pris: 220 }, gratis: 6, senior: { ingen: true } },
  'st-anton': { barn: { fran: 8, till: 15, pris: 276 }, gratis: null, senior: { fran: 64, pris: 405 } },
  'lech-zuers': { barn: { fran: 8, till: 15, pris: 276 }, gratis: null, senior: { fran: 64, pris: 405 } },
  ischgl: { barn: { fran: 10, till: 16, pris: 231 }, gratis: 10, senior: { fran: 65, pris: 352 } },
  // Frankrike
  'les-arcs': { barn: { fran: 5, till: 12, pris: 295 }, gratis: 5, senior: { fran: 65, pris: 295 } },
  'la-plagne': { barn: { fran: 5, till: 12, pris: 296 }, gratis: 5, senior: { fran: 65, pris: 296 } },
  courchevel: { barn: { fran: 5, till: 17, pris: 345 }, gratis: 5, senior: { fran: 75, pris: 105 } },
  meribel: { barn: { fran: 5, till: 17, pris: 345 }, gratis: 5, senior: { fran: 75, pris: 105 } },
  'val-thorens': { barn: { fran: 5, till: 17, pris: 345 }, gratis: 5, senior: { fran: 75, pris: 105 } },
  'les-deux-alpes': { barn: { fran: 5, till: 12, pris: 266.5 }, gratis: 5, senior: { fran: 65, pris: 311.5 } },
  'serre-chevalier': { barn: { fran: 6, till: 11, pris: 283 }, gratis: 6, senior: { fran: 65, pris: 314 } },
  'val-d-isere': { barn: { fran: 8, till: 18, pris: 378 }, gratis: 8, senior: { fran: 65, pris: 378 } },
  tignes: { barn: { fran: 8, till: 18, pris: 378 }, gratis: 8, senior: { fran: 65, pris: 378 } },
  'alpe-d-huez': { barn: { fran: 5, till: 12, pris: 264 }, gratis: 5, senior: { fran: 65, pris: 289 } },
  chamonix: { barn: { fran: 5, till: 14, pris: 317.1 }, gratis: 5, senior: { fran: 65, pris: 317.1 } },
  // Schweiz och Andorra
  'saas-fee': { barn: { fran: 6, till: 15, pris: 219 }, gratis: 6, senior: { ingen: true } },
  engelberg: { barn: { fran: 6, till: 15, pris: 122 }, gratis: null, senior: { ingen: true } },
  'st-moritz': { barn: { fran: 6, till: 12, pris: 150 }, gratis: null, senior: { ingen: true } },
  verbier: { barn: { fran: 7, till: 14, pris: 205 }, gratis: 7, senior: { fran: 77, pris: 0 } },
  laax: { barn: { fran: 6, till: 12, pris: 158 }, gratis: null, senior: { fran: 64, pris: 407 } },
  zermatt: { barn: { fran: 9, till: 15, pris: 288 }, gratis: 9, senior: { ingen: true } },
  grandvalira: { barn: { fran: 6, till: 11, pris: 249 }, gratis: 6, senior: null },
  // Italien
  'alta-badia': { barn: { fran: 8, till: 18, pris: 294 }, gratis: 8, senior: { fran: 65, pris: 378 } },
  cervinia: { barn: { fran: 8, till: 16, pris: 325 }, gratis: 8, senior: { fran: 64, pris: 409 } },
  livigno: { barn: { fran: 8, till: 16, pris: 187 }, gratis: 8, senior: { fran: 64, pris: 318.5 } },
  'madonna-di-campiglio': { barn: { fran: 8, till: 18, pris: 312 }, gratis: 8, senior: { ingen: true } },
}

export const PRISTYP_NATET = 'Pris på nätet.'

const MANAD = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
/** "2027-01-17" -> "17 januari". */
export const dagOchManad = (iso) => {
  const [, m, d] = String(iso).split('-').map(Number)
  return `${d} ${MANAD[m - 1]}`
}

/**
 * Seniorens veckokort: { fran, pris } i ortens valuta, { ingen: true } när
 * orten saknar seniorpris, eller null när vi inte vet.
 */
export function seniorPris(ort) {
  const ap = ALDERSPRIS[ort.slug]
  if (ap) return ap.senior
  const meta = VERIFIERADE[ort.slug]
  if (meta && 'senior' in meta) return meta.senior
  if (meta && 'barn' in meta && meta.barn === null) return null
  const a = ALDERSLIFTKORT[ort.slug]
  if (!a?.senior || a.perDatum || (a.valuta || 'EUR') !== (ort.lift_pass_currency || 'EUR')) return null
  if (a.senior.ingen) return { ingen: true }
  return a.senior.pris ? { fran: a.senior.fran, pris: a.senior.pris } : null
}

/**
 * Barnets veckokort, för raden under vuxenpriset: { fran, till, pris,
 * gratisUnder } med pris i ortens valuta, eller null. Samma pristyp som
 * vuxenpriset: förköp i fjällen, ordinarie i Alperna. SkiStar sätter
 * priset per datum, så deras barnpris för vecka 9 står i VERIFIERADE.
 */
export function barnPris(ort) {
  const ap = ALDERSPRIS[ort.slug]
  if (ap) return ap.barn ? { ...ap.barn, gratisUnder: ap.gratis } : null
  const meta = VERIFIERADE[ort.slug]
  if (meta && 'barn' in meta) return meta.barn
  const a = ALDERSLIFTKORT[ort.slug]
  if (!a || a.perDatum || !a.barn?.pris || (a.valuta || 'EUR') !== (ort.lift_pass_currency || 'EUR')) return null
  return { fran: a.barn.fran, till: a.barn.till, pris: a.barn.pris, gratisUnder: a.gratis || null }
}

/**
 * Åldersreglerna för planeraren, i samma form som lib/resa/aldersliftkort.js
 * men med ALDERSPRIS först, så att planeraren och ortsidan räknar med samma
 * barn- och seniorpris (granskning 2026-12-13: Ischgl gav två olika svar).
 * Där ALDERSPRIS saknar gratisålder behålls småbarnspriset därifrån.
 */
export function aldersRegler(ort) {
  const a = ALDERSLIFTKORT[ort.slug] || null
  const ap = ALDERSPRIS[ort.slug]
  if (!ap) return a
  const smabarn = ap.gratis == null ? a?.smabarn : undefined
  return {
    valuta: ort.lift_pass_currency || 'EUR',
    gratis: ap.gratis ?? (smabarn ? a?.gratis : null) ?? null,
    ...(smabarn ? { smabarn } : {}),
    barn: ap.barn || null,
    senior: ap.senior || null,
    not: a?.not,
    kalla: a?.kalla || prissida(ort) || null,
  }
}

/** Åldern under vilken barn åker gratis, eller null. */
export const gratisUnder = (ort) => (ALDERSPRIS[ort.slug] ? ALDERSPRIS[ort.slug].gratis : ALDERSLIFTKORT[ort.slug]?.gratis) || null

/** Ortens egen prissida, där läsaren kan läsa vidare och köpa. */
export function prissida(ort) {
  return VERIFIERADE[ort.slug]?.prissida || ALDERSLIFTKORT[ort.slug]?.kalla || null
}

/** Startdagen som dynamiska priser läses för: lördag i referensveckan. */
export const REFERENSSTART = '2027-02-27'

/**
 * Veckan som resenären kallar den: lördag 27 februari–lördag 6 mars är
 * sportlovets vecka 9, fast lördagen själv är ISO-vecka 8. Google-
 * beskrivningen på ortsidorna skriver ut den (lib/sokresultat.js).
 */
export const REFERENSVECKA_NR = 9

export const REFERENSVECKA =
  'Referensvecka är v9 2027 (27 februari–6 mars) där priset varierar över säsongen.'

/**
 * En rad under priset: "Vuxen, vecka 9 2027. Köpt på nätet i god tid."
 * `omraknat` lägger till att kronbeloppet är omräknat, i samma mening.
 */
export function kortRad(ort, { omraknat = false } = {}) {
  const meta = VERIFIERADE[ort.slug]
  const nar = meta?.sasong === '26/27' ? 'Vuxen, sex dagar från lördag 27 februari 2027 (vecka 9, sportlov i bl.a. Stockholm och Västerås).'
    : meta?.sasong === '25/26' ? 'Vuxen, säsongen 2025/26.'
      : 'Vuxen.'
  const typ = pristyp(ort)
  return `${nar} ${omraknat ? typ.replace(/\.$/, ', omräknat till kronor.') : typ}`
}

export const DEFINITION = `${OMFATTNING} ${REFERENSVECKA}`

/**
 * Orter med ett pris vi kan stå för, och vilken säsong det avser.
 *
 * `sasong` är det som skiljer raderna åt i tabellen. En ort som ännu inte
 * publicerat 26/27 bär sitt 25/26-pris, och det ska synas — annars läser
 * besökaren ett gammalt tal som om det vore årets.
 *
 * `pristyp` skriver över regeln där den inte stämmer: Voss, Geilo och
 * Engelberg säljer billigast på nätet utan förköp, Branäs och Riksgränsen
 * har ingen förköpsrabatt.
 *
 * `forkop` är fjällortens lägre pris på nätet i förväg, { vecka, dag, senast }
 * i ortens valuta, med sista köpdagen för start 27 februari; `barn` är SkiStars
 * ordinarie ungdomspris för vecka 9 (läst 2026-12-08), eftersom de sätter det per
 * datum; `prissida` går till ortens egen köpsida där den är bättre än
 * prissidan i lib/resa/aldersliftkort.js.
 *
 * Ordinarie pris i databasen är för SkiStar "Online samma dag" och för
 * Levi kassapriset (migration 064).
 */
export const VERIFIERADE = {
  // ── Säsongen 26/27, hämtade från ortens egen sida ──
  solden: { sasong: '26/27', not: 'Sexdagarskortet är Ötztal Superskipass, som från tre dagar gäller alla skidområden i Ötztal.' },
  // Omgång 8, migration 047: veckopriset är VIP-kortet, 385 €, som bara
  // säljs till gäster i Ischgl och Mathon och gäller Silvretta Arena, det
  // område våra tal avser. Silvretta-kortet står under STORRE_KORT.
  // barn: null, eftersom barnpriset i lib/resa/aldersliftkort.js är
  // Silvretta-kortets och vuxenpriset här är VIP-kortets.
  ischgl: { sasong: '26/27', barn: null, not: 'VIP-kortet, som säljs till dig som bor i Ischgl eller Mathon och gäller Ischgl och Samnaun. Bor du i Galtür, Kappl eller See köper du Silvretta-kortet.' },
  kitzbuehel: { sasong: '26/27' },
  tignes: { sasong: '26/27' },
  'val-d-isere': { sasong: '26/27' },
  'alpe-d-huez': { sasong: '26/27' },
  'les-arcs': { sasong: '26/27', not: 'Classic Pass — Les Arcs och Peisey-Vallandry, det område våra tal avser.' },
  courchevel: { sasong: '26/27', not: 'Les 3 Vallées.' },
  meribel: { sasong: '26/27', not: 'Les 3 Vallées.' },
  'val-thorens': { sasong: '26/27', not: 'Les 3 Vallées.' },
  livigno: { sasong: '26/27' },
  zermatt: { sasong: '26/27', not: 'Internationella kortet Zermatt–Cervinia, som ger de 322 kilometrarna. Priset är dynamiskt; talet gäller start 27 februari 2027. Zermatt ensamt kostar 104 / 510 CHF.' },
  // Omgång 9, migration 048: fast pris och nätrabatt lästa på
  // verbier4vallees.ch 2026-11-18.
  verbier: { sasong: '26/27', not: '4 Vallées. Fast pris; tio procent lägre på nätet minst tio dagar före. Verbier–Tzoumaz ensamt kostar 86 / 374 CHF.' },
  'saas-fee': { sasong: '26/27', not: 'Saas-Fee-kortet, som gäller Saas-Fee och Saas-Almagell. Hela Saastal står som större kort.' },
  // Omgång 10, migration 049: SkiStar omläst i webbläsare 2026-11-18 för
  // start 27.2 och 1.3. Bara Hemsedals dagskort skiljer mellan datumen.
  // Åre omläst 2026-12-28: förköpen oförändrade, priset online samma dag upp
  // ca 1 % (vuxen 4 118 / 835 -> 4 156 / 843, ungdom och senior 3 297 ->
  // 3 327, migration 071). Trysil och Hemsedal lästa samma dag, oförändrade.
  are: { sasong: '26/27', not: 'SkiPass gäller hela Åre: Åre by, Duved, Tegefjäll och Björnen.', forkop: { vecka: 3744, dag: 759, senast: '2027-02-26', barn: 2997 }, barn: { fran: 7, till: 17, pris: 3327, gratisUnder: 7 }, senior: { fran: 65, pris: 3327 }, prissida: 'https://www.skistar.com/sv/boka-online/skipass/are/?date=2027-02-27&category=10&length=11764322%3AD%3A08' },
  // skistar.com: "kan du använda 2 av dagarna på den andra destinationen",
  // alltså inga extra dagar (omkontrollen 2026-11-25).
  // Familjepasset (SkiStars "Familjepass", i folkmun föräldrakort): ett
  // kort som två vuxna delar och turas om på, för familjer med barn under
  // 18. Läst i SkiStars bokning 2026-12-15 för start 27.2, 6–8 dagar:
  // 3 909 SEK förbokat, "Online samma dag 4 300 SEK". Omläst 2026-12-21
  // ("Priset gäller idag 2026-12-21"): förköpen oförändrade (familjepass
  // 3 909, vuxen 3 126 / 650, ungdom och senior 2 505), priset online samma
  // dag upp ca 1 %: familjepass 4 339, ungdom och senior 2 780, vuxen
  // 3 470 / 722 (databasen, migration 070).
  salen: { sasong: '26/27', familjepass: { pris: 4339, forkop: 3909 }, forkop: { vecka: 3126, dag: 650, senast: '2027-02-26', barn: 2505 }, barn: { fran: 7, till: 17, pris: 2780, gratisUnder: 7 }, senior: { fran: 65, pris: 2780 }, prissida: 'https://www.skistar.com/sv/boka-online/skipass/salen/?date=2027-02-27&category=8&length=11231134%3AD%3A08', not: 'Två av veckokortets dagar kan du åka i Trysil.' },
  // Läst 2026-12-07, se migration 063. Lika för start 27.2 och 1.3.
  // Omläst 2026-12-21: förköpen oförändrade, ungdom och senior online samma
  // dag 2 799 -> 2 825, vuxen 3 512 / 721 -> 3 544 / 727 (migration 070).
  vemdalen: { sasong: '26/27', forkop: { vecka: 3193, dag: 655, senast: '2027-02-26', barn: 2545 }, barn: { fran: 7, till: 17, pris: 2825, gratisUnder: 7 }, senior: { fran: 65, pris: 2825 }, prissida: 'https://www.skistar.com/sv/boka-online/skipass/vemdalen/?date=2027-02-27&category=12&length=11131304%3AD%3A08', not: 'SkiPass gäller Vemdalsskalet, Björnrike och Klövsjö/Storhogna, som inte hänger ihop med lift.' },
  trysil: { sasong: '26/27', forkop: { vecka: 3806, dag: 775, senast: '2027-02-26', barn: 3044 }, barn: { fran: 7, till: 17, pris: 3348, gratisUnder: 7 }, senior: { fran: 65, pris: 3348 }, prissida: 'https://www.skistar.com/sv/boka-online/skipass/trysil/?date=2027-02-27&category=17&length=13777797%3AD%3A08', not: 'Två av veckokortets dagar kan du åka i Sälen.' },
  hemsedal: { sasong: '26/27', forkop: { vecka: 3769, dag: 775, senast: '2027-02-26', barn: 3014 }, barn: { fran: 7, till: 17, pris: 3316, gratisUnder: 7 }, senior: { fran: 65, pris: 3316 }, prissida: 'https://www.skistar.com/sv/boka-online/skipass/hemsedal/?date=2027-02-27&category=21&length=12742957%3AD%3A08', not: 'Priset ändras med datum; talet gäller start lördag 27 februari 2027.' },
  // Omgång 10, migration 049: 2 750, inte 2 990, i bokningskalendern
  // 2026-11-18. Voss visar bara nätpris.
  voss: { sasong: '26/27', pristyp: PRISTYP_NATET, not: 'Kvällsåkning och gondol ingår. Pris på nätet, där orten säljer billigast; talet gäller start 27 februari 2027.' },
  // Omkontrollen 2026-11-25: butikens prisfunktion ger 690 / 3 173,50 för
  // start 27.2.2027. Orten publicerar inget kassapris, så nätpriset lagras
  // som för Voss. De närmaste startdagarna kostade 745 / 3 427; läs om i
  // februari.
  geilo: { sasong: '26/27', pristyp: PRISTYP_NATET, not: 'Sex, sju och åtta dagar kostar samma. Priset ändras med datum. Pris på nätet, där orten säljer billigast; talet gäller start 27 februari 2027.' },
  // Hämtade 2026-11-16, se migration 030.
  'st-anton': { sasong: '26/27', not: 'Ski Arlberg kallar priset preliminärt och kan justera det.' },
  // Omgång 9, migration 048: söndagstillägget ("SUNDAY RULE", 10 € för
  // vuxen på tre- till sexdagarskort) finns kvar 26/27. Listpriset 435
  // står kvar, som regeln i 019; en vecka från lördag kostar 445.
  'madonna-di-campiglio': { sasong: '26/27', not: 'Pris i kassan; på nätet ändras priset med datum och kan vara lägre. Sex dagar som innehåller en söndag kostar 10 € mer; det ingår i talet.' },
  ruka: { sasong: '26/27', not: 'Pris i kassan. På nätet är kortet fem procent billigare från 1 december.' },
  // Hämtat 2026-11-18, se migration 033. Det enda veckokortet gäller hela
  // dalen, se LIFTKORT nedan.
  mayrhofen: { sasong: '26/27', not: 'Det enda veckokortet är Zillertal Superskipass, som gäller hela Zillertal på 546 km med buss mellan områdena.' },
  // Hämtat 2026-11-18, se migration 032.
  levi: { sasong: '26/27', forkop: { vecka: 255.6, dag: 57, senast: '2027-02-13', barn: 151.1 }, not: 'Talet är kassapriset. På nätet är det fem procent billigare minst 14 dagar i förväg.' },
  // Hämtade 2026-11-18 via ortens bokning eller prislista, se migration 034.
  // Grandvalira, Cortina och Hemavan sätter priset efter datum; talet gäller
  // en vecka med start 27 februari–1 mars 2027, se noten för varje ort.
  chamonix: { sasong: '26/27', not: 'Chamonix Le Pass, som gäller dalens skidområden utom Les Houches. Mont-Blanc Unlimited kostar mer och gäller också Les Houches, Evasion Mont-Blanc med Megève, Courmayeur och en dag i Crans-Montana.' },
  // Omgång 10, migration 049: dagspriset 72 € i kassan, och även dagskortet
  // (Andorra Pass) gäller de tre områdena.
  grandvalira: { sasong: '26/27', not: 'Pris i kassan för start 27 februari; priset ändras med datum och är lägre på nätet. Korten gäller även Pal Arinsal och Ordino Arcalís.' },
  'cortina-d-ampezzo': { sasong: '26/27', not: 'Cortinas eget kort. Priset ändras med datum; talet gäller start i början av mars och är lägre på nätet. Dolomiti Superski, som gäller tolv områden i Dolomiterna utan liftförbindelse mellan dem, kostar 453 € för sex dagar i högsäsong.' },
  hemavan: { sasong: '26/27', not: 'Kortet gäller sex till åtta dagar för samma pris, i Hemavan och Tärnaby. Pris i kassan för start 27 februari; lägre på nätet.' },
  // Omgång 10, migration 049: 26/27 läst på riksgransen.se 2026-11-18.
  riksgransen: {
    sasong: '26/27',
    not: 'Kortet gäller Björkliden och Riksgränsen tillsammans, medan våra pisttal avser Riksgränsen ensamt. Orten säljer inget kort för bara den egna sidan. Ett pris hela säsongen.',
  },
  // Hämtade 2026-11-18, se migration 040 och granskningen av omgång 2.
  // Orterna ligger dolda (published = false); listan slås bara upp för
  // orter som lib/resorts.js redan släppt igenom, så posterna syns först
  // när orten publiceras.
  'lech-zuers': { sasong: '26/27', not: 'Samma Ski Arlberg-kort som St. Anton. Ski Arlberg kallar priset preliminärt och kan justera det.' },
  saalbach: { sasong: '26/27', not: 'Det enda kortet är Ski ALPIN CARD, som också gäller Schmittenhöhe i Zell am See och Kitzsteinhorn i Kaprun, 408 km utan lift mellan de tre.' },
  'zell-am-see-kaprun': { sasong: '26/27', not: 'Det enda kortet är Ski ALPIN CARD, som också gäller Skicircus Saalbach Hinterglemm Leogang Fieberbrunn, 408 km utan lift mellan de tre.' },
  obergurgl: { sasong: '26/27', not: 'Sexdagarskortet är Ötztal Superskipass, som från tre dagar gäller alla skidområden i Ötztal, Sölden inräknat. Dagspriset är ortens lägsta kassapris i perioden.' },
  'bad-gastein': { sasong: '26/27', not: 'Pris i kassan; på nätet ändras priset med datum och är lägre. Sexdagarskortet är Ski amadé, 760 km utan lift mellan regionerna. Dagskortet gäller också Dorfgastein-Großarl och Sportgastein.' },
  // Hämtade 2026-11-18, se migration 041 och granskningen av omgång 3.
  // Dolda som omgång 2 ovan. Alla tre korten gäller samma område som
  // pisttalen, så ingen av dem står i LIFTKORT.
  'la-plagne': { sasong: '26/27', not: 'La Plagne-kortet, det område våra tal avser.' },
  'les-deux-alpes': { sasong: '26/27', not: "Sexdagarskortet ger också två dagar i Alpe d'Huez och en dag vardera i Serre Chevalier, Montgenèvre, Puy Saint-Vincent och Sestriere." },
  'serre-chevalier': { sasong: '26/27', not: "Sexdagarskortet ger också en dag vardera i Alpe d'Huez, Les Deux Alpes, Puy Saint-Vincent, Montgenèvre och Sestriere." },
  // Hämtade 2026-11-18, se migration 042 och granskningen av omgång 4.
  // Dolda som omgång 2 och 3. Val Gardena saknar sexdagarspris och står i
  // UTAN_PRIS i stället. Cervinias kort är samma internationella kort som
  // Zermatts, köpt på italienska sidan till fast pris.
  'alta-badia': { sasong: '26/27', not: 'Alta Badias eget kort. Fasta prisnivåer; hela februari och mars fram till 20 mars är högsäsong. Fem procent lägre på nätet minst två dagar före.' },
  cervinia: { sasong: '26/27', not: 'Internationella kortet Breuil-Cervinia–Valtournenche–Zermatt, som ger de 322 kilometrarna. Fast pris hela säsongen. Cervinia och Valtournenche ensamt kostar 64 / 338 €.' },
  // Hämtade 2026-11-18, se migration 043 och granskningen av omgång 5.
  // Dolda som omgång 2–4. Alla tre priserna är dynamiska och lästa för
  // start 27 februari 2027, referensveckans första dag, som Zermatt.
  laax: { sasong: '26/27', not: 'LAAX-kortet, det område våra tal avser. Priset är dynamiskt; talet gäller start 27 februari 2027.' },
  'st-moritz': { sasong: '26/27', not: 'Upper Engadin, det enda flerdagskortet, som också gäller Zuoz och de små backarna i dalen och bussar och tåg i Oberengadin. Priset är dynamiskt; talet gäller start 27 februari 2027.' },
  engelberg: { sasong: '26/27', pristyp: PRISTYP_NATET, not: 'Kortet för Titlis och Brunni, som inte hänger ihop med lift. Pris på nätet; i kassan tillkommer 5 CHF per köp. Priset är dynamiskt; talet gäller start 27 februari 2027.' },
  // Hämtade 2026-11-18, se migration 044 och granskningen av omgång 6.
  // Dolda som omgång 2–5.
  'idre-fjall': { sasong: '26/27', forkop: { vecka: 2827, dag: 671, senast: '2027-01-17', barn: 2206 }, prissida: 'https://www.idrefjall.se/skipass/', not: 'Idre Fjälls eget kort. Sex, sju och åtta dagar kostar samma. Priset ändras med veckan; talet gäller start 27 februari 2027. På nätet är det fem procent billigare, tio procent mer än 40 dagar före. Tilläggskortet Idrepasset gäller också Fjätervålen, Idre Himmelfjäll och Grövelfjäll.' },
  // Hafjell: läst 2026-12-08 i Alpincos bokningskalender, migration 065.
  // Alpinco visar ett enda pris, så nätpriset är det som visas.
  hafjell: { sasong: '26/27', pristyp: PRISTYP_NATET, not: 'Sex, sju och åtta dagar kostar samma. Priset ändras med datum; talet är Alpincos nätpris för start 27 februari 2027.' },
  branas: { sasong: '26/27', not: 'Sex, sju och åtta dagar kostar samma. Ett pris hela säsongen utom premiärhelgen.' },
  // Hämtade 2026-11-20, se migration 050. Visas från 051.
  funasfjallen: { sasong: '26/27', barn: { fran: 7, till: 17, pris: 2505, gratisUnder: 7 }, senior: { fran: 65, pris: 2505 }, forkop: { vecka: 2661, senast: '2027-01-28' }, not: 'Fjällpass Lift, som gäller alla sex anläggningarna. Ett pris hela säsongen. Sex, sju och åtta dagar kostar samma. Veckokortet är 15 procent billigare köpt minst 30 dagar före. I kassan tillkommer 55 kr. Barn under sju år med hjälm åker gratis.' },
  klappen: { sasong: '26/27', forkop: { vecka: 2961, dag: 621, senast: '2027-01-28', barn: 2340 }, not: 'Kläppens eget kort; SkiStars SkiPass gäller inte. Sex, sju och åtta dagar kostar samma. Priset ändras med veckan; talet gäller start 27 februari 2027. På nätet är det tio procent billigare fram till 30 dagar före och fem procent fram till 10 dagar före. Barn till och med sju år åker gratis.' },
  // Stöten: läst 2026-12-21 i Stötens prislista, migration 069. Listan anger
  // nätpris ("alltid billigare online än på plats"); priset på plats står inte.
  // Sex dagar: högsta nivån i spannet 2 371–2 995, som är sportlovets nivå för
  // 1, 3 och 7 dagar. Läs i bokningen för start 27 februari 2027.
  stoten: { sasong: '26/27', pristyp: PRISTYP_NATET, prissida: 'https://www.stoten.se/skidakning/skipass/', not: 'Stötens eget kort; SkiStars SkiPass gäller inte. Priset ändras med veckan; talet gäller sportlovet. Sju dagar kostar 3 120 kr. Barn till och med sex år åker gratis med hjälm och eget keycard.' },
  // Romme Alpin: läst 2027-01-01 i Rommes bokning, migration 072. Samma pris
  // på nätet och på plats enligt Romme, men kortet måste förbokas.
  'romme-alpin': { sasong: '26/27', prissida: 'https://www.rommealpin.se/sv/skipass', not: 'Sex, sju och åtta dagar kostar samma. Kortet måste bokas i förväg på nätet och säljs inte på plats. Lägre pris i januari och mars. Dagskortet kostar 525 kr på vardagar utanför loven. Barn till och med sex år åker gratis men behöver ett förbokat kort, och ett nytt kort kostar 60 kr.' },
  // Kungsberget: prislistan 26/27, läst 2027-01-01, migration 073.
  kungsberget: { sasong: '26/27', prissida: 'https://www.kungsberget.se/skidakning-i-kungsberget/liftkort/', not: 'Sex, sju och åtta dagar kostar samma. Ett pris hela säsongen utom premiärhelgen. Två dagar en helg kostar 1 110 kr, och dagskortet 540 kr på vardagar. Barn till och med sex år åker gratis, men kortet kostar 55 kr.' },

  // ── Prislista utan årtal, men den som gäller nu ──
  myrkdalen: {
    sasong: 'Gällande',
    not: 'Orten sätter samma pris för sex, sju och åtta dagar. Den som stannar en vecka betalar för knappt fyra dagar.',
  },

}

/**
 * Orter utan pris på sidan, och varför.
 *
 * Skälen är två sorters. De flesta är årstid: orten har helt enkelt inte
 * släppt vinterns priser i augusti. Två är något annat — där vet vi priset
 * men inte vilket kort som motsvarar orten, och det löses inte av att vänta.
 */
export const UTAN_PRIS = {
  // Skälen skrevs om 2026-11-16. De gamla talade om sommarläge och om
  // ett släpp 2 oktober, och stod kvar långt in i november. Ett skäl ska
  // inte bära ett datum som går ut av sig självt.
  // Tom sedan 2026-11-18: de fyra sista orterna fick pris i migration 034.
  // Strukturen står kvar för nästa ort som saknar en prislista.
  //
  // Val Gardena, omgång 4 (migration 042): dagspriset 83 € är läst, men
  // sexdagarspriset för dalkortet räknas i Dolomiti Superskis kalkylator
  // bakom Cloudflare. Orten är dold, så raden syns först när den publiceras.
  'val-gardena': { skal: 'Vi har inte kunnat läsa sexdagarspriset i Dolomiti Superskis kalkylator, och orten har ingen egen prislista.', typ: 'kalla' },
  //
  // Hafjell stod här till 2026-12-08; priset lästes då i en vanlig
  // webbläsare och ligger i VERIFIERADE (migration 065).
}

/**
 * Orter med ordinarie pris här som är billigare på nätet, utan att vi visar
 * beloppet. Samma uppgift står i ortens `not` ovan.
 */
export const BILLIGARE_PA_NATET = new Set(['verbier', 'ruka', 'grandvalira', 'cortina-d-ampezzo', 'hemavan', 'bad-gastein', 'alta-badia'])

/** Har orten ett pris vi visar? */
export const harPris = (resort) =>
  Boolean(VERIFIERADE[resort.slug]) && Number.isFinite(resort.lift_pass_week_eur)

/**
 * Vad veckokortet gäller, där det inte är samma område som pisttalen.
 *
 * Beslut av Fabian 2026-11-18: priset följer det kort man faktiskt köper
 * för en vecka, och varje ort visar två tal — pisten man når med lift, som
 * förut, och vad kortet gäller. För de flesta orter är det samma område,
 * och de står inte här. Pris per kilometer räknas på kortets kilometer,
 * eftersom det är dem priset betalar för.
 *
 * `km: null` betyder att kortet gäller mer än pisttalen men att vi inte
 * har ett belagt tal för hur mycket. Orten räknas då inte per kilometer.
 */
export const LIFTKORT = {
  mayrhofen: { namn: 'Zillertal Superskipass', km: 546, perKm: false, kalla: 'mayrhofen.at, 2026-11-18' },
  riksgransen: { namn: 'Björkliden + Riksgränsen', km: null },
  chamonix: { namn: 'Chamonix Le Pass', km: 114, perKm: false, kalla: 'Brévent–Flégère, Grands Montets och Balme ur lib/delomraden.js' },
  grandvalira: { namn: 'Grandvalira med Pal Arinsal och Ordino Arcalís', km: 308, perKm: false, kalla: 'skiresort.com, 215 + 63 + 30 km, 2026-11-18' },
  hemavan: { namn: 'Hemavan + Tärnaby', km: 50, perKm: false, kalla: 'skiresort.com, 30 + 20 km, 2026-11-18' },
  'saas-fee': { namn: 'Saas-Fee + Saas-Almagell', km: 116, perKm: false, kalla: 'skiresort.com, 101 + 15 km, 2026-11-18' },
  // Omgång 2, se migration 040. ALPIN CARD:s 408 km är kortets eget tal
  // (saalbach.com, skiresort size), som Mayrhofens 546 från mayrhofen.at;
  // summan av skiresorts poster vore 409,5. Ski amadé och Ötztal saknar
  // ett belagt tal för det som går att åka, och räknas inte per km.
  saalbach: { namn: 'Ski ALPIN CARD', km: 408, perKm: false, kalla: 'saalbach.com och skiresort.com, 2026-11-18' },
  'zell-am-see-kaprun': { namn: 'Ski ALPIN CARD', km: 408, perKm: false, kalla: 'saalbach.com och skiresort.com, 2026-11-18' },
  'bad-gastein': { namn: 'Ski amadé', km: null },
  obergurgl: { namn: 'Ötztal Superskipass', km: null },
  solden: { namn: 'Ötztal Superskipass', km: null },
  // Omgång 5, se migration 043. Upper Engadin gäller också Zuoz och fem
  // små backar, och Maloja och Muottas Muragl saknar egen post hos
  // skiresort. Något belagt tal för hela kortet finns inte.
  'st-moritz': { namn: 'Upper Engadin', km: null },
  engelberg: { namn: 'Engelberg-Titlis (Titlis och Brunni)', km: 79, perKm: false, kalla: 'skiresort.com, 70 + 8,5 km, 2026-11-18' },
}

/** Kilometer pist som veckokortet ger, eller null om det inte är känt. */
/**
 * Orter vars eget kort gäller flera områden utan lift emellan, där vi
 * räknar på ortens kilometrar. Granskarna 2026-12-08 påpekade att regeln
 * annars gällde Riksgränsen men inte Sälen; nu gäller den alla.
 */
export const UTAN_LIFTFORBINDELSE = new Set(['salen', 'vemdalen', 'funasfjallen', 'livigno'])

/**
 * Kilometrarna som priset per km räknas på, eller null. Ett kort som
 * gäller flera områden utan lift emellan räknas inte per km, även när
 * kortets kilometrar är kända: Zillertal och ALPIN CARD hade annars
 * ställts mot Les Arcs, som räknas på sitt eget område (granskning
 * 2026-12-08, och CLAUDE.md: prisavtal är inte skidområden).
 */
export function perKmKm(resort) {
  if (LIFTKORT[resort.slug]?.perKm === false || UTAN_LIFTFORBINDELSE.has(resort.slug)) return null
  return kortKm(resort)
}

export function kortKm(resort) {
  const kort = LIFTKORT[resort.slug]
  if (kort) return kort.km
  const km = Number(resort.total_pistes_km)
  return Number.isFinite(km) && km > 0 ? km : null
}

/**
 * Större kort, där orten ingår i ett kort som gäller fler områden än det
 * vi räknar på.
 *
 * Önskemål av Fabian 2026-11-18: liftkortspriser ska visa ortens eget kort
 * och, där det finns, det stora kortet på en egen rad under. Ortens kort
 * styr sortering och index, så att alla orter jämförs på samma sätt.
 *
 * Priserna ligger här och inte i databasen därför att de inte är ortens
 * pris, utan ett tillval. Samma definition som ortkortet: vuxen, sex dagar,
 * huvudsäsong, referensvecka v9 2027. Km är skiresort.com där inget annat
 * står.
 */
export const STORRE_KORT = {
  'cortina-d-ampezzo': {
    namn: 'Dolomiti Superski', valuta: 'EUR', dag: 89, vecka: 453, km: 1200,
    // Tolv skilda områden. Kronor per km vore missvisande, eftersom man
    // inte når kilometrarna från en och samma by.
    perKm: false,
    galler: 'Tolv områden i Dolomiterna, utan lift mellan alla.',
    kalla: 'dolomitisuperski.com, högsäsong 26/27; 1 200 km enligt Dolomiti Superski',
  },
  chamonix: {
    namn: 'Mont-Blanc Unlimited', valuta: 'EUR', dag: 104, vecka: 499, km: null,
    // Omkontrollen 2026-11-25: för 26/27 gäller kortet också Evasion
    // Mont-Blanc. En summa skulle dubbelräkna Saint-Gervais, som delar
    // område med Les Houches, och områdena hänger inte ihop med lift.
    perKm: false,
    galler: 'Chamonixdalen med Les Houches, Evasion Mont-Blanc med Megève, Saint-Gervais och Les Contamines, Courmayeur i Italien och en dag i Crans-Montana i Schweiz. Områdena når inte varandra med lift.',
    kalla: 'compagniedumontblanc.fr, hög säsong 26/27; montblancnaturalresort.com/en/montblanc-unlimited, 2026-11-25',
  },
  'les-arcs': {
    namn: 'Paradiski', valuta: 'EUR', dag: 78, vecka: 412, km: 425,
    galler: 'Les Arcs, Peisey-Vallandry och La Plagne via Vanoise Express.',
    kalla: 'lesarcs-peiseyvallandry.com, högsäsong 26/27, 2026-11-18; 200 + 225 km',
  },
  // Omgång 3, se migration 041. Samma kort och pris som för Les Arcs;
  // La Plagnes prislista kallar det bara "Paradiski".
  'la-plagne': {
    namn: 'Paradiski', valuta: 'EUR', dag: 78, vecka: 412, km: 425,
    galler: 'La Plagne, Les Arcs och Peisey-Vallandry via Vanoise Express.',
    kalla: 'skipass-laplagne.com, prislista 26/27, 2026-11-18; 225 + 200 km',
  },
  // Omgång 4, se migration 042. Samma kort och pris som för Cortina.
  // Dalkortet gäller samma område som pisttalen för båda orterna.
  'val-gardena': {
    namn: 'Dolomiti Superski', valuta: 'EUR', dag: 89, vecka: 453, km: 1200,
    perKm: false,
    galler: 'Tolv områden i Dolomiterna, utan lift mellan alla. Sellaronda når Alta Badia, Arabba och Val di Fassa med lift.',
    kalla: 'dolomitisuperski.com, högsäsong 26/27; 1 200 km enligt Dolomiti Superski',
  },
  'alta-badia': {
    namn: 'Dolomiti Superski', valuta: 'EUR', dag: 89, vecka: 453, km: 1200,
    perKm: false,
    galler: 'Tolv områden i Dolomiterna, utan lift mellan alla. Sellaronda når Val Gardena, Arabba och Val di Fassa med lift.',
    kalla: 'dolomitisuperski.com, högsäsong 26/27; 1 200 km enligt Dolomiti Superski',
  },
  // Omgång 8, se migration 047. Ischgls veckopris är VIP-kortet (385 €),
  // som bara gästerna i Ischgl och Mathon får köpa. Den som bor i
  // grannbyarna köper i stället Silvretta-kortet, som också gäller Galtür,
  // Kappl och See. Områdena hänger inte ihop med lift, så inga kronor per km,
  // som Dolomiti Superski.
  ischgl: {
    namn: 'Silvretta Ski Pass', valuta: 'EUR', dag: 83, vecka: 451, km: 370,
    perKm: false,
    galler: 'Ischgl/Samnaun, Galtür, Kappl och See, med skidbuss mellan dem. Säljs bara till dig som bor utanför Ischgl och Mathon.',
    kalla: 'ischgl.com, 26.11.2026–2.5.2027, 2026-11-18; 239 + 43 + 45 + 42,5 km (skiresort.com)',
  },
  'saas-fee': {
    namn: 'Saastal (Destination)', valuta: 'CHF', dag: null, vecka: 428, km: 143,
    galler: 'Saas-Fee, Saas-Grund, Saas-Almagell och Saas-Balen.',
    kalla: 'saas-fee.ch, 2026-11-18; 101 + 26 + 15 + 1 km',
  },
}
