// Jämförelsesidorna — /jamfor/<a>-vs-<b>.
//
// Två frågor som ser ut som en men inte är det:
//
//   Vad får besökaren jämföra?  Vilka två publicerade orter som helst.
//                               Väljaren på /jamfor hade varit oanvändbar
//                               annars — 30 orter ger 435 par, och en
//                               väljare som svarar "den jämförelsen finns
//                               inte" på 352 av dem är inget verktyg.
//
//   Vad får Google se?          De kuraterade paren nedan, och bara dem.
//                               Övriga svarar men står som noindex och
//                               ligger inte i sitemapen.
//
// Kuraterade är två sorter:
//
//   Kors-par   {Åre, Sälen} mot alporter. Det här är sidorna som svarar på
//              det val svensken faktiskt står inför: stanna i Norden eller
//              åka till Alperna. Listan över alporter är redaktionell —
//              databasen har inget fält för hur ofta en svensk överväger en
//              ort, och pistkilometer är fel mått på det.
//
//   Nordiska   alla par bland de elva nordiska orterna.
//
// Alporter ställs medvetet inte mot varandra bland de kuraterade. Chamonix
// mot Val d'Isère är en sida varje internationell skidsajt redan skrivit;
// den kan vi inte vinna, och den ska därför inte tävla om vår plats i
// sökresultaten. Den som ändå vill se paret får det — bara inte indexerat.

import { pris, kronorTal } from './pris'
import { harPris, pristyp } from './liftkortspriser'
import { fallhojd, pistadeDelar } from './delomraden'
import { bilresa, linjerFor, STADER } from './restider'
import { manad } from './months'

// Priser visas i kronor med ortens eget belopp inom parentes. `visa` får
// därför kurserna som andra argument och returnerar för prisfälten ett
// { kr, ursprung } i stället för en sträng — sidan sätter parentesen
// mindre och blekare, vilket den inte kan om delarna redan är hopslagna.
//
// Valutan ligger ännu inte i databasen; alla belopp är euro tills
// prisomhämtningen landar. Därför står 'EUR' hårdkodat nedan, på ett
// ställe, i stället för utspritt i varje fält.
//
// Den gäller liftkortsfälten, som numera är de enda prisfälten.
const VALUTA = (r) => r.lift_pass_currency || 'EUR'

export const SVENSKA_KORSORTER = ['are', 'salen']

export const ALPORTER_FOR_KORS = [
  // Österrike — störst för svenskar, och de fyra första nås med nattåg.
  'solden', 'ischgl', 'st-anton', 'mayrhofen', 'kitzbuehel',
  // Frankrike
  'chamonix', 'val-thorens', 'alpe-d-huez', 'les-arcs', 'tignes',
  // Italien
  'livigno', 'madonna-di-campiglio', 'cortina-d-ampezzo',
  // Schweiz
  'zermatt',
]

export const NORDISKA_ORTER = [
  'are', 'salen', 'hemavan', 'riksgransen',
  'trysil', 'hemsedal', 'geilo', 'voss', 'myrkdalen',
  'levi', 'ruka',
]

const NORDEN = new Set(['Sweden', 'Norway', 'Finland'])

/** Ligger orten i Norden? Avgör om resan dit kräver flyg. */
export const arNordisk = (resort) => NORDEN.has(resort.country)

const SKILJETECKEN = '-vs-'

/**
 * Kanonisk adress för ett par. Slugarna sorteras i bokstavsordning så att
 * paret alltid får samma adress oavsett vilken ort som nämns först —
 * annars hade are-vs-solden och solden-vs-are blivit två sidor med
 * identiskt innehåll, och Google fått välja vilken som räknas.
 */
export function parSlug(a, b) {
  return [a, b].sort().join(SKILJETECKEN)
}

/**
 * Tolkar en adress till sina två slugar.
 *
 * Ingen ortslug innehåller "-vs-", så delningen är entydig även för
 * sammansatta slugar som alpe-d-huez och val-thorens.
 *
 * Returnerar null bara för adresser som inte är två skilda slugar alls.
 * Om orterna finns avgörs av databasen, inte här.
 *
 * `kanonisk` är false när ordningen är omvänd — sidan svarar då med en
 * permanent vidarebefordran istället för innehåll. `kurerat` säger om paret
 * är ett av de 83 vi bygger och länkar; `indexerat` om det dessutom ska
 * indexeras. Ett kurerat par som inte är indexerat svarar och länkas som
 * vanligt, men står som noindex — se INDEXERADE_PAR.
 */
export function tolkaPar(slug) {
  const delar = String(slug || '').split(SKILJETECKEN)
  if (delar.length !== 2) return null

  const [forst, sedan] = delar
  if (!forst || !sedan || forst === sedan) return null

  const kanonisk = parSlug(forst, sedan)

  return {
    slugs: [forst, sedan],
    kanoniskSlug: kanonisk,
    kanonisk: kanonisk === slug,
    kurerat: PAR_ADRESSER.has(kanonisk),
    indexerat: INDEXERADE_PAR.has(kanonisk),
  }
}

/** Alla par som ska ha en sida, som kanoniska adresser. */
function byggParAdresser() {
  const par = new Set()

  for (const svensk of SVENSKA_KORSORTER) {
    for (const alport of ALPORTER_FOR_KORS) {
      par.add(parSlug(svensk, alport))
    }
  }

  for (let i = 0; i < NORDISKA_ORTER.length; i++) {
    for (let j = i + 1; j < NORDISKA_ORTER.length; j++) {
      par.add(parSlug(NORDISKA_ORTER[i], NORDISKA_ORTER[j]))
    }
  }

  return par
}

export const PAR_ADRESSER = byggParAdresser()

/** Kanoniska adresser för generateStaticParams och sitemap. */
export const allaParSlugs = () => [...PAR_ADRESSER].sort()

/**
 * Paren som är länkade från /jamfor.
 *
 * Listan har två jobb och det är samma lista med flit: den ger sidan en
 * ingång åt den som inte vet vad hon letar efter, och den avgör vad som
 * får indexeras. Mätning 2026-08-25 visade varför de hör ihop — 62 % av
 * de länkade paren var genomsökta av Google, mot 21 % av de olänkade.
 * Internlänken är det som avgör om sidan hämtas alls.
 */
export const LANKADE_PAR = [
  'are-vs-salen',
  'are-vs-solden',
  'salen-vs-trysil',
  'are-vs-trysil',
  'ischgl-vs-salen',
  'hemsedal-vs-trysil',
  'are-vs-chamonix',
  'riksgransen-vs-salen',
]

/**
 * Paren som får ligga i sitemapen och indexeras: alla kuraterade.
 *
 * Fram till november 2026 var bara 29 av 83 par indexerbara. Skälet var
 * genomsökningskön — 62 av 83 parsidor hade Google aldrig hämtat, och de
 * trängde undan ortsidorna. Search Console 11 augusti–13 november 2026
 * vände på kalkylen: jämförelsesidorna gav 23 klick på 1 020 visningar
 * (2,3 % CTR, ofta position 4–8), ortsidorna 20 klick på 5 535 (0,36 %).
 * Sidorna som faktiskt för hit besökare var de vi höll undan.
 *
 * Alport mot alport står fortfarande utanför, av skälet överst i filen.
 * Den listan finns inte här; ett par utanför PAR_ADRESSER är aldrig
 * indexerbart.
 */
export const INDEXERADE_PAR = PAR_ADRESSER

/** Indexerbara par där båda orterna är publicerade. Speglar parSlugsFor. */
export function indexeradeParFor(publiceradeSlugs) {
  const publicerade = new Set(publiceradeSlugs)
  return [...INDEXERADE_PAR].sort().filter((par) =>
    par.split(SKILJETECKEN).every((slug) => publicerade.has(slug))
  )
}

/**
 * Paren där båda orterna faktiskt är publicerade.
 *
 * Listorna ovan är redaktionella och står i koden; publiceringen står i
 * databasen. Går de isär — en ort döljs som Davos och Crans-Montana i
 * migration 013 — ska sidan inte byggas och adressen inte ligga i
 * sitemapen. Utan det här filtret hade en dold ort gett en länkad 404.
 */
export function parSlugsFor(publiceradeSlugs) {
  const publicerade = new Set(publiceradeSlugs)
  return allaParSlugs().filter((par) =>
    par.split(SKILJETECKEN).every((slug) => publicerade.has(slug))
  )
}

/** Paren en given ort förekommer i, för länkar från ortsidan. */
export function parFor(slug, publiceradeSlugs) {
  return parSlugsFor(publiceradeSlugs).filter((par) =>
    par.split(SKILJETECKEN).includes(slug)
  )
}

/** Den andra orten i ett par. */
export function motparten(par, slug) {
  return par.split(SKILJETECKEN).find((s) => s !== slug) || null
}

/**
 * Orterna som ligger närmast en given ort, för länkar mellan ortsidor.
 *
 * Varför blocket finns: ortsidan hade en enda inlänk från sajten själv —
 * startsidan — plus en per parsida orten förekommer i. Åre och Sälen
 * ligger i tjugofyra par var och blev därmed välbesökta av Google, medan
 * Courchevel, Méribel, Verbier, Saas-Fee och Grandvalira inte ingår i
 * något par alls och alltså hade **en** inlänk var.
 *
 * Mätning 2026-08-25 mot Search Console: 62 % av de internlänkade
 * parsidorna var genomsökta mot 21 % av de olänkade, och sjutton av de
 * tjugoen indexerade parsidorna innehåller Åre eller Sälen. Genomsökningen
 * följer internlänkvolym. Sex länkar per ortsida ger 180 nya kanter i
 * länkgrafen och lyfter de fem svältfödda från en inlänk till sju.
 *
 * Urvalet faller genom fyra nivåer och fyller på tills antalet är nått, så
 * att även Grandvalira — ensam ort i Andorra, ingen parsida — får sex
 * länkar. Inom varje nivå sorteras på närhet i pistlängd, eftersom det är
 * det tal som avgör om två orter är jämförbara alternativ.
 */
function egnaVal(resort, alla, antal) {
  const andra = alla.filter((r) => r.slug !== resort.slug)
  const km = (r) => (Number.isFinite(r?.total_pistes_km) ? r.total_pistes_km : 0)
  const storleksnara = (a, b) =>
    Math.abs(km(a) - km(resort)) - Math.abs(km(b) - km(resort)) ||
    a.slug.localeCompare(b.slug)

  const nivaer = [
    // Samma sammankopplade område: Les 3 Vallées, Tignes/Val d'Isère,
    // Matterhorn Ski Paradise och Ski Arlberg. Där är grannorten det mest
    // relevanta som finns.
    andra.filter((r) => resort.ski_area && r.ski_area === resort.ski_area),
    // Samma land — det svensken faktiskt väljer mellan.
    andra.filter((r) => r.country === resort.country),
    // Samma halva av sajten: Norden eller Alperna.
    andra.filter((r) => arNordisk(r) === arNordisk(resort)),
    // Sista utvägen, så att listan alltid blir full.
    andra,
  ]

  const valda = []
  for (const niva of nivaer) {
    for (const kandidat of [...niva].sort(storleksnara)) {
      if (valda.length >= antal) return valda
      if (!valda.some((v) => v.slug === kandidat.slug)) valda.push(kandidat)
    }
  }
  return valda
}

/**
 * Orterna en ortsida ska länka till — egna val plus de som valt oss.
 *
 * Relationen görs symmetrisk med flit. Första försöket lät varje ort välja
 * sina sex närmaste, och då blev utfallet det omvända mot det avsedda:
 * Frankrikes sju orter fyllde hela sin kvot inom landet och tittade aldrig
 * ut, medan Grandvalira — ensam ort i Andorra — hamnade i nästan ingens
 * lista och fick två inlänkar totalt. Uppmätt i bygget, inte gissat.
 *
 * Med symmetrin gäller att den vi pekar på pekar tillbaka. Varje ort väljer
 * sex, alltså får varje ort minst sex inlänkar, oavsett hur liten dess
 * hörna av kartan är. Det är den egenskap blocket finns för.
 */
export function naraOrter(resort, alla, antal = 6) {
  const egna = egnaVal(resort, alla, antal)
  const pekarHit = alla.filter(
    (r) =>
      r.slug !== resort.slug &&
      !egna.some((v) => v.slug === r.slug) &&
      egnaVal(r, alla, antal).some((v) => v.slug === resort.slug)
  )
  return [...egna, ...pekarHit]
}

// ── Fälten som jämförs ────────────────────────────────────────────────
//
// `riktning` säger vilket håll som är bättre, och används för att märka ut
// det vinnande värdet i tabellen. Den lämnas null där ett högre värde inte
// är bättre utan bara annorlunda: mer blå pist är en fördel för nybörjaren
// och en nackdel för den som vill ha brant, och att döma i den frågan vore
// att låtsas veta vem som läser.

const nummer = (v) => (Number.isFinite(v) ? v.toLocaleString('sv-SE') : null)

/** Högst fem procent isär räknas som samma pris, i Lika-raden och i färgen. */
const nastanLika = (x, y) => Math.max(x, y) <= Math.min(x, y) * 1.05

/**
 * Går det att säga vilken ort som är billigast? Inte när priserna nästan är
 * lika, och inte när den ena orten visar nätpris och den andra ordinarie:
 * Geilo såg billigare ut än Sälen, som är billigast på nätet.
 */
export const prisSkiljer = ([a, b], [x, y]) => pristyp(a) === pristyp(b) && !nastanLika(x, y)

// ── Punkterna som bär jämförelsen ─────────────────────────────────────
//
// Sidan visade först arton rader på en gång, alla lika tunga. Det var för
// mycket direkt, och fälten var för svaga: liftkapacitet, längsta nedfart
// och antalet snabba liftar avgör inget resval. De ligger kvar i tabellen
// längre ner för den som vill kontrollera, men de bär inte sidan.
//
// Tre tal står överst. De är valda för att de avgör valet och för att de
// går att lita på: pistkilometrarna och höjderna är kontrollerade mot
// källan. Snöfallet står inte här — se kommentaren om avg_snowfall_cm
// längre ner.
//
// Här stod "Vad veckan kostar" som andra punkt, ur est_weekly_cost_eur.
// Den avgjorde alltså vilken ort som vann en jämförelse på ett tal som
// aldrig hämtats någonstans ifrån — se migration 024. Liftkortet, som är
// hämtat, står här sedan 1 januari 2027 (styrelsen: priset låg i en
// hopfälld ruta). Raden visas bara när båda orterna har ett belagt pris.
//
// `varde` för priserna är kronor: 469 € är inte mindre än 4 156 kr.

export const HUVUDPUNKTER = [
  {
    etikett: 'Storleken på området',
    riktning: 'hog',
    varde: (r) => r.total_pistes_km,
    visa: (r) => nummer(r.total_pistes_km) && `${nummer(r.total_pistes_km)} km`,
    enhet: 'pist',
  },
  {
    // Ur höjderna, inte ur vertical_drop_m. Mätt 2026-08-30 går kolumnen
    // isär med topp minus botten för nitton av trettio orter, och åt båda
    // hållen — se fallhojd() i lib/ellerAlperna.js.
    etikett: 'Fallhöjd',
    riktning: 'hog',
    varde: (r) => fallhojd(r),
    visa: (r) => nummer(fallhojd(r)) && `${nummer(fallhojd(r))} m`,
    enhet: 'topp till botten',
  },
  {
    etikett: 'Liftkort, vuxen',
    riktning: 'lag',
    varde: (r, k) => veckaKr(r, k),
    visa: (r, k) => (harPris(r) ? pris(r.lift_pass_week_eur, VALUTA(r), k) : null),
    enhet: 'sex dagar, vecka 9',
    kraverBada: true,
    arPris: true,
  },
]

// Vem orten passar. Poängen är redaktionella omdömen på skalan i
// docs/poangskala.md, inte mätvärden — därför står de som staplar med
// utsatt tal och aldrig som ett samlat betyg.
export const PASSAR = [
  { etikett: 'Nybörjare',  falt: 'beginner_score' },
  { etikett: 'Mellannivå', falt: 'intermediate_score' },
  { etikett: 'Avancerad',  falt: 'expert_score' },
  { etikett: 'Barnfamilj', falt: 'family_friendly_score' },
]

export const GRUPPER = [
  {
    rubrik: 'Området',
    falt: [
      { etikett: 'Pist totalt',    riktning: 'hog', varde: (r) => r.total_pistes_km,        visa: (r) => nummer(r.total_pistes_km) && `${nummer(r.total_pistes_km)} km` },
      { etikett: 'Antal liftar',   riktning: 'hog', varde: (r) => r.total_lifts,            visa: (r) => nummer(r.total_lifts) },
      { etikett: 'Varav snabba',   riktning: 'hog', varde: (r) => r.high_speed_lifts,       visa: (r) => nummer(r.high_speed_lifts) },
      { etikett: 'Längsta nedfart', riktning: 'hog', varde: (r) => r.longest_run_km,        visa: (r) => nummer(r.longest_run_km) && `${nummer(r.longest_run_km)} km` },
      { etikett: 'Liftkapacitet',  riktning: 'hog', varde: (r) => r.lift_capacity_per_hour, visa: (r) => nummer(r.lift_capacity_per_hour) && `${nummer(r.lift_capacity_per_hour)} pers/tim` },
    ],
  },
  {
    rubrik: 'Höjd',
    falt: [
      { etikett: 'Lägsta',   riktning: null,  varde: (r) => r.altitude_base, visa: (r) => nummer(r.altitude_base) && `${nummer(r.altitude_base)} m` },
      { etikett: 'Högsta',   riktning: 'hog', varde: (r) => r.altitude_top,  visa: (r) => nummer(r.altitude_top) && `${nummer(r.altitude_top)} m` },
      // Fallhöjden räknas ur höjderna i stället för att läsas ur
      // vertical_drop_m, som går isär med dem för nitton av trettio orter —
      // Ruka har 292 m fallhöjd på ett berg som spänner 201. Sälen och
      // Chamonix är undantagen: där korsar höjdspannet två skilda områden,
      // och fallhojd() i lib/delomraden.js tar den största inom ett av dem.
      { etikett: 'Fallhöjd', riktning: 'hog', varde: (r) => fallhojd(r), visa: (r) => nummer(fallhojd(r)) && `${nummer(fallhojd(r))} m` },
    ],
  },
  {
    rubrik: 'Terräng',
    falt: [
      { etikett: 'Blå',   riktning: null, varde: (r) => r.blue_percent,  visa: (r) => nummer(r.blue_percent) && `${r.blue_percent} %` },
      { etikett: 'Röd',   riktning: null, varde: (r) => r.red_percent,   visa: (r) => nummer(r.red_percent) && `${r.red_percent} %` },
      { etikett: 'Svart', riktning: null, varde: (r) => r.black_percent, visa: (r) => nummer(r.black_percent) && `${r.black_percent} %` },
    ],
  },
  {
    rubrik: 'Snö',
    falt: [
      // "Snöfall per säsong" stod här och läste avg_snowfall_cm. Fältet
      // är borttaget ur allt som renderas, inte bara nedtonat: mätningen
      // 2026-08-12 visar att skiresort.com — sajtens enda källa — inte
      // bär någon säsongssiffra alls, bara aktuellt snödjup. Talen kan
      // alltså inte komma därifrån, och går inte att kontrollera mot
      // något. Kolumnen ligger kvar i databasen; orter döljs och fält
      // slutar visas, ingetdera raderas.
      { etikett: 'Konstsnö',           riktning: null,  varde: (r) => r.snowmaking_coverage_pct,  visa: (r) => nummer(r.snowmaking_coverage_pct) && `${r.snowmaking_coverage_pct} % av pisten` },
    ],
  },
  {
    rubrik: 'Pris',
    falt: [
      // harPris-spärren gäller här av två skäl, inte ett. Det uppenbara är
      // att ett obelagt tal inte ska visas. Det andra är att `varde` avgör
      // vilken ort som markeras som billigast — utan spärren hade Ruka
      // vunnit prisraden mot Åre på ett belopp som aldrig hämtats.
      { etikett: 'Dagskort',  riktning: 'lag', arPris: true, varde: (r, k) => (harPris(r) ? kronorTal(r.lift_pass_day_eur, VALUTA(r), k) : null),  visa: (r, k) => (harPris(r) ? pris(r.lift_pass_day_eur, VALUTA(r), k) : null) },
      { etikett: 'Veckokort', riktning: 'lag', arPris: true, varde: (r, k) => veckaKr(r, k), visa: (r, k) => (harPris(r) ? pris(r.lift_pass_week_eur, VALUTA(r), k) : null) },
    ],
  },
]

// Resan har medvetet ingen grupp i tabellen. transfer_minutes mäter bara
// sista biten: Åre står på 60 minuter från Östersund och Chamonix på 71
// från Genève, vilket ställt i två kolumner får Chamonix att se ut att
// ligga elva minuter längre bort — fast Åre nås med nattåg från Stockholm och
// Chamonix kräver flyg. Talet är jämförbart inom en region, aldrig mellan
// Norden och Alperna, och en tabell inbjuder till just den jämförelsen.
//
// Sidan har i stället ett eget stycke om resan, överst, där restiden står
// bredvid transport_info och läsaren ser vad talet faktiskt mäter.

// ── Meningarna ────────────────────────────────────────────────────────
//
// Ingen jämförelsesida har prosa skriven för sitt par. 83 par hade blivit
// 83 texter som var för sig kan hamna i strid med fälten så fort en
// migration rättar en siffra — och migration 013 rättade priset på 28
// orter på en dag. Meningarna nedan räknas fram ur samma tal som tabellen
// visar och kan därför inte motsäga den.
//
// Trösklarna finns för att en mening ska bära. "Ischgl har 239 km pist
// mot Söldens 144" är en upplysning; "Trysil har 71 km mot Hemsedals 68"
// är brus som får läsaren att tro att skillnaden betyder något.
//
// Om resan från Sverige sägs ingenting här. Att Åre nås med nattåg och
// Livigno kräver flyg är sidans viktigaste skillnad, men den står bara i
// transport_info — som är prosa. Att läsa ut ett påstående ur den vore
// att gissa; sidan visar texten som den är tills fälten för bil och
// nattåg finns.

/** Ordnar paret efter ett fält, högsta värdet först. Null om något saknas. */
function ordna(a, b, valj) {
  const va = valj(a)
  const vb = valj(b)
  if (!Number.isFinite(va) || !Number.isFinite(vb)) return null

  const forst = va >= vb
  return {
    hog: forst ? a : b,
    lag: forst ? b : a,
    hogV: forst ? va : vb,
    lagV: forst ? vb : va,
    skillnad: Math.abs(va - vb),
    kvot: Math.min(va, vb) > 0 ? Math.max(va, vb) / Math.min(va, vb) : null,
  }
}

/** 1.39 -> 39. Andelen mer, avrundad. */
const merProcent = (kvot) => Math.round((kvot - 1) * 100)

const GANGER = ['', '', 'dubbelt', 'tre gånger', 'fyra gånger', 'fem gånger', 'sex gånger', 'sju gånger', 'åtta gånger', 'nio gånger', 'tio gånger']

/**
 * Skillnaden som läsaren säger den. Under en fördubbling i procent,
 * därefter i gånger — docs/copy.md: "mer än sex gånger så mycket pist",
 * inte "559 % mer". Sidan Åre mot Val Thorens visade just det talet.
 *
 * Utan `mot` blir det "48 % mer" eller "mer än sex gånger så mycket";
 * med `mot` läggs "än" eller "som" till, så att meningen fortsätter.
 */
function merAn(kvot, mot = false) {
  if (kvot < 2) return `${merProcent(kvot)} % mer${mot ? ' än' : ''}`
  const hela = Math.floor(kvot)
  const ord = GANGER[hela] || `${hela} gånger`
  const jamnt = kvot - hela < 0.05
  return `${jamnt ? '' : 'mer än '}${ord} så mycket${mot ? ' som' : ''}`
}

/**
 * Meningarna som beskriver skillnaden mellan två orter.
 *
 * Returnerar en lista strängar i fallande ordning efter vad som skiljer
 * mest i praktiken: storleken på området först, priset sist. Listan kan
 * vara kort — två orter som liknar varandra ska ge få meningar, inte
 * påhittade skillnader.
 */
export function jamforelseMeningar(a, b, kurser) {
  const meningar = []

  const pist = ordna(a, b, (r) => r.total_pistes_km)
  if (pist?.kvot >= 1.25) {
    meningar.push(
      `${pist.hog.name} har ${nummer(pist.hogV)} km pist mot ${nummer(pist.lagV)} km i ${pist.lag.name} — ${merAn(pist.kvot)} att åka på.`
    )
  } else if (pist) {
    meningar.push(
      `Områdena är ungefär lika stora: ${nummer(pist.hogV)} km pist i ${pist.hog.name}, ${nummer(pist.lagV)} km i ${pist.lag.name}.`
    )
  }

  const liftar = ordna(a, b, (r) => r.total_lifts)
  if (liftar?.kvot >= 1.4) {
    meningar.push(
      `${liftar.hog.name} har ${nummer(liftar.hogV)} liftar, ${liftar.lag.name} ${nummer(liftar.lagV)}.`
    )
  }

  const topp = ordna(a, b, (r) => r.altitude_top)
  if (topp && topp.skillnad >= 400) {
    meningar.push(
      `Högsta punkten ligger ${nummer(topp.skillnad)} m högre i ${topp.hog.name}: ${nummer(topp.hogV)} m mot ${nummer(topp.lagV)} m.`
    )
  }

  const fall = ordna(a, b, (r) => fallhojd(r))
  if (fall && fall.skillnad >= 400) {
    meningar.push(
      `Fallhöjden är ${nummer(fall.hogV)} m i ${fall.hog.name} och ${nummer(fall.lagV)} m i ${fall.lag.name}.`
    )
  }

  // Andelarna säger inte vilken ort som är bäst, bara vem terrängen
  // passar. Att döma i den frågan vore att låtsas veta vem som läser —
  // samma skäl som riktning är null för de fälten i tabellen.
  const bla = ordna(a, b, (r) => r.blue_percent)
  if (bla && bla.skillnad >= 10) {
    meningar.push(
      `${bla.hog.name} har ${bla.hogV} % blå pist mot ${bla.lagV} % i ${bla.lag.name}.`
    )
  }

  const svart = ordna(a, b, (r) => r.black_percent)
  if (svart && svart.skillnad >= 8) {
    meningar.push(
      `Svart pist utgör ${svart.hogV} % av ${svart.hog.name} och ${svart.lagV} % av ${svart.lag.name}.`
    )
  }

  // Ingen mening om avg_snowfall_cm — fältet visas inte längre alls, se
  // kommentaren i GRUPPER ovan.

  const konstsno = ordna(a, b, (r) => r.snowmaking_coverage_pct)
  if (konstsno && konstsno.skillnad >= 25) {
    meningar.push(
      `Konstsnön täcker ${konstsno.hogV} % av pisten i ${konstsno.hog.name} och ${konstsno.lagV} % i ${konstsno.lag.name}.`
    )
  }

  // Beloppen skrivs i kronor, som överallt annars på sidan. Utan kurser
  // skrivs ingen prismening alls — hellre en mening mindre än ett belopp
  // i en valuta läsaren får räkna om själv mitt i en svensk text.
  const kronor = (ort) => pris(ort.lift_pass_week_eur, VALUTA(ort), kurser)?.kr

  // Samma spärr som i tabellen ovan: en prismening får inte byggas på ett
  // tal vi inte kan belägga. Utan den påstod sidan att Ruka är billigare
  // än Åre med så och så många procent, på ett belopp ur databasen som
  // ingen prislista stöder.
  const vecka = ordna(a, b, (r) => veckaKr(r, kurser))
  if (vecka?.kvot >= 1.15 && kronor(vecka.hog) && kronor(vecka.lag)) {
    meningar.push(
      `Veckokortet kostar ${kronor(vecka.hog)} i ${vecka.hog.name}, ${merAn(vecka.kvot, true)} ${kronor(vecka.lag)} i ${vecka.lag.name}.`
    )
  }

  // Här stod en mening till: "Hela veckan kostar uppskattningsvis X per
  // person i A mot Y i B, resa och boende inräknat." Den påstod en
  // kostnadsjämförelse ur est_weekly_cost_eur, ett fält som aldrig hämtats
  // någonstans ifrån — och tröskeln på 1,2 gick att passera enbart för att
  // de gissade talen låg ett femtiosteg isär. Se migration 024.

  return meningar
}

// Vad Google visar för en jämförelsesida.
//
// "åre eller sälen" 17 november 2026: Alpkoll låg på första sidan, men
// beskrivningen räknade km pist och liftar medan konkurrenterna (Sälen-
// godset, pistat.se) skrev vem orten passar. Den som söker "X eller Y"
// vill veta vilken av dem som passar dem, inte hur många liftar det finns.
//
// Därför börjar beskrivningen med var orterna skiljer sig mest i PASSAR,
// alltså de redaktionella poängen i docs/poangskala.md. Poängen är
// kalibrerade mot varandra över alla orter, och det är just jämförelsen
// mellan två orter de är byggda för. Fallhöjden står kvar efteråt: den är
// ett mätt tal, och fallhöjdsfrågor syns i Search Console.

const VEM = {
  beginner_score: 'nybörjare',
  intermediate_score: 'åkare på mellannivå',
  expert_score: 'avancerade åkare',
  family_friendly_score: 'barnfamiljer',
}

/**
 * Grupperna där `a` har störst försprång mot `b`, som text, eller null.
 *
 * Ett försprång på en poäng räcker inte. Skalan är grov, och en enda
 * poängs skillnad är inom det två bedömare kan vara oense om. Två poäng
 * är en skillnad värd att skriva i ett sökresultat. Delar två grupper
 * största försprånget nämns båda — Hemsedal leder Trysil med två poäng
 * både för nybörjare och avancerade, och att bara nämna den första hade
 * gett en skev bild.
 */
function starkastFor(a, b) {
  const forsprang = PASSAR
    .map(({ falt }) => ({ falt, d: Number(a[falt]) - Number(b[falt]) }))
    .filter((x) => Number.isFinite(x.d) && x.d >= 2)
  if (!forsprang.length) return null
  const max = Math.max(...forsprang.map((x) => x.d))
  const grupper = forsprang.filter((x) => x.d === max).map((x) => VEM[x.falt])
  return grupper.length > 1
    ? `${grupper.slice(0, -1).join(', ')} och ${grupper[grupper.length - 1]}`
    : grupper[0]
}

/** Mening om vem orterna passar, eller null om de inte skiljer sig. */
export function vemPassarMening(a, b) {
  const forA = starkastFor(a, b)
  const forB = starkastFor(b, a)
  if (forA && forB) return `${a.name} passar ${forA} bättre, ${b.name} ${forB}.`
  if (forA) return `${a.name} passar ${forA} bättre.`
  if (forB) return `${b.name} passar ${forB} bättre.`
  return null
}

// ── Kort svar ─────────────────────────────────────────────────────────
//
// Den som söker "trysil eller hemsedal" vill veta vilken av dem hon ska
// välja. Sidan svarade förut med en tabell och lät läsaren dra slutsatsen
// själv. Rutan överst säger det i stället rakt ut: "Välj Hemsedal om du
// vill åka brant. Välj Trysil om du vill ha mer att åka på." Ett villkorat
// svar och ingen vinnare, eftersom ingen ort är bäst för alla.
//
// Inga handskrivna domar per par. Varje skäl räknas fram ur samma fält som
// resten av sidan visar och bär sitt eget tal som bevis, så att rutan inte
// kan säga emot tabellen och följer med när en migration rättar en siffra.
//
// Ett skäl tas bara med när skillnaden är stor:
//   - redaktionella betyg (docs/poangskala.md): minst två steg, samma
//     tröskel som starkastFor ovan,
//   - pist: minst 25 % mer sammanhängande pist, se pistAttAka nedan,
//   - fallhöjd: minst 200 m och hälften till,
//   - blå pist: minst tio procentenheter,
//   - bilresan: minst en och en halv timme och en fjärdedel kortare,
//   - veckokortet: minst 15 % billigare, bara med belagt pris (harPris),
//   - säsongen: stänger en senare kalendermånad.
//
// crowd_score ("Gott om plats") är medvetet inte med. Poängen vilar inte
// på någon mätning av köer — faktafilerna skriver "ingen källa med
// uppmätta köer" — och ett skäl i rutan ska gå att belägga.
//
// Texterna jämför och dömer inte: "vill ha mer afterski", inte "vill ha
// afterski", eftersom orten med lägre betyg också har afterski. Och
// "snösäkerhet", aldrig något som låter som en garanti (CLAUDE.md).

const POANGSKAL = [
  { falt: 'family_friendly_score', text: 'reser med barn',              etikett: 'Barnfamilj' },
  { falt: 'beginner_score',        text: 'är nybörjare',                etikett: 'Nybörjare' },
  { falt: 'intermediate_score',    text: 'åker mest röda pister',       etikett: 'Mellannivå' },
  // Brant får fallhöjden som bevis när den pekar åt samma håll, se nedan.
  { falt: 'expert_score',          text: 'vill åka brant',              etikett: 'Avancerad' },
  { falt: 'off_piste_score',       text: 'vill åka offpist',            etikett: 'Offpist' },
  { falt: 'snowpark_score',        text: 'vill ha bättre snowpark',     etikett: 'Snowpark' },
  { falt: 'snow_guarantee_score',  text: 'vill ha bättre snösäkerhet',  etikett: 'Snösäkerhet' },
  { falt: 'apres_ski_score',       text: 'vill ha mer afterski',        etikett: 'Afterski' },
  { falt: 'village_charm_score',   text: 'sätter bykänslan högt',       etikett: 'Bykänsla' },
]

// Etiketterna i lika-raden. Samma ord som "Vem orten passar" på sidan.
const LIKA_ETIKETT = {
  family_friendly_score: 'barnfamiljer',
  beginner_score: 'nybörjare',
  intermediate_score: 'mellannivå',
  expert_score: 'avancerade',
}

/** Ett betyg som tal, eller NaN när det saknas. Number(null) är 0. */
const betyg = (ort, falt) => (ort[falt] == null ? NaN : Number(ort[falt]))

/**
 * 422 -> "7 timmar", 618 -> "10,3 timmar". Samma form som bilMening i
 * lib/restider.js, så att rutan och resestycket längre ner skriver samma
 * bilresa likadant.
 */
const timText = (minuter) => `${(minuter / 60).toFixed(1).replace('.', ',').replace(/,0$/, '')} timmar`

const betygBevis = (etikett, va, vb) => `${etikett}: Alpkolls betyg ${va}/10 mot ${vb}/10`

/**
 * Pisten man faktiskt kan åka utan att ta bil eller buss: den största
 * sammanhängande delen för orter som Sälen, Vemdalen och Chamonix, vars
 * total är en summa av områden som inte når varandra med lift — se
 * lib/delomraden.js. Sälens 87 km är 45 km som går att åka i ett svep.
 */
function pistAttAka(ort) {
  const delar = pistadeDelar(ort)
  return delar.length ? { km: delar[0].pist_km, delad: true } : { km: ort.total_pistes_km, delad: false }
}

/** Veckokortet i kronor som tal, eller null utan belagt pris. */
const veckaKr = (ort, kurser) =>
  harPris(ort) ? kronorTal(ort.lift_pass_week_eur, VALUTA(ort), kurser) : null

const veckaText = (ort, kurser) => pris(ort.lift_pass_week_eur, VALUTA(ort), kurser)?.kr

/** "Les Arcs" -> "Les Arcs", "Trysil" -> "Trysils". */
export const genitiv = (namn) => (/[sxz]$/i.test(namn) ? namn : `${namn}s`)

/** Skälen att välja `a` framför `b`, starkast först, högst tre. */
function skalFor(a, b, kurser) {
  const skal = []
  const nordiskA = arNordisk(a)
  const nordiskB = arNordisk(b)
  const fa = fallhojd(a)
  const fb = fallhojd(b)
  const fallOk = Number.isFinite(fa) && Number.isFinite(fb)

  // ── Resan, när paret korsar gränsen mellan Norden och Alperna ──
  // Bara när den nordiska resan faktiskt är kort nog att välja för: ett
  // nattåg, eller högst tio timmar med bil. Levi och Ruka ligger 16–18
  // timmar bort och nås i praktiken med flyg, de också.
  if (nordiskA && !nordiskB) {
    const nattag = linjerFor(a.slug).find((l) => /nattåg/i.test(l.rubrik))
    const bil = bilresa(a.slug, 'Stockholm')
    if (nattag) {
      skal.push({ vikt: 10, text: 'vill slippa flyget', bevis: `nattåg från Stockholm till ${a.name}` })
    } else if (bil && bil.minuter <= 600) {
      skal.push({ vikt: 10, text: 'vill slippa flyget', bevis: `${timText(bil.minuter)} med bil från Stockholm` })
    }
  }
  if (!nordiskA && nordiskB && fallOk && fa - fb >= 400) {
    skal.push({ vikt: 9.5, text: 'vill ha högre berg och större fallhöjd', bevis: `${nummer(fa)} m fallhöjd mot ${nummer(fb)}` })
  }

  // ── Bilresan, när båda ligger i Norden ──
  if (nordiskA && nordiskB) {
    const snabbare = STADER
      .map((s) => ({ stad: s.namn, ra: bilresa(a.slug, s.nyckel), rb: bilresa(b.slug, s.nyckel) }))
      .filter(({ ra, rb }) => ra && rb && rb.minuter - ra.minuter >= 90 && rb.minuter >= ra.minuter * 1.25)
    if (snabbare.length) {
      const [forst] = snabbare
      const stader = snabbare.map((s) => s.stad)
      // Kortare från alla tre städerna säger mer än en uppräkning av dem.
      const fran = stader.length === STADER.length
        ? ''
        : ` från ${stader.length > 1 ? `${stader.slice(0, -1).join(', ')} och ${stader.at(-1)}` : stader[0]}`
      skal.push({
        vikt: 6.5,
        text: `vill ha kortare bilresa${fran}`,
        bevis: `${timText(forst.ra.minuter)} mot ${timText(forst.rb.minuter)} från ${forst.stad}`,
      })
    }
  }

  // ── Storleken ──
  const pa = pistAttAka(a)
  const pb = pistAttAka(b)
  if (Number.isFinite(pa.km) && Number.isFinite(pb.km) && pb.km > 0 && pa.km >= pb.km * 1.25) {
    const kvot = pa.km / pb.km
    skal.push({
      vikt: kvot >= 1.5 ? 9 : 6,
      // Med en delad ort i paret säger "mer att åka på" emot ingressen,
      // som räknar totalen: Åre 91 km mot Sälen 87 är "ungefär lika
      // stora", men bara 45 av Sälens hänger ihop.
      text: pa.delad || pb.delad ? 'vill ha mer sammanhängande pist' : 'vill ha mer att åka på',
      bevis: `${nummer(pa.km)} km ${pa.delad || pb.delad ? 'sammanhängande ' : ''}pist mot ${nummer(pb.km)}`,
    })
  }

  // ── Betygen ──
  let brantMedFallhojd = false
  for (const { falt, text, etikett } of POANGSKAL) {
    const va = betyg(a, falt)
    const vb = betyg(b, falt)
    if (!Number.isFinite(va) || !Number.isFinite(vb) || va - vb < 2) continue
    // Med fallhöjdsskälet för alporten redan på plats säger "brant" samma sak två gånger.
    if (falt === 'expert_score' && skal.some((s) => s.text === 'vill ha högre berg och större fallhöjd')) continue

    let bevis = betygBevis(etikett, va, vb)
    // Brant: fallhöjden är ett mätt tal och säger samma sak tydligare än
    // betyget, men bara när den pekar åt samma håll. Hemsedal har 830 m
    // mot Trysils 705 och betyget 8 mot 6 — där bär fallhöjden.
    if (falt === 'expert_score' && fallOk && fa - fb >= 100) {
      bevis = `${nummer(fa)} m fallhöjd mot ${nummer(fb)}. ${betygBevis(etikett, va, vb)}`
      brantMedFallhojd = true
    }
    skal.push({ vikt: 4 + (va - vb), text, bevis })
  }

  // ── Fallhöjden på egen hand ──
  // Trysil mot Sälen: 705 m mot 308, men inget betyg skiljer två steg.
  // Utan det här skälet sade rutan att inget talar för Trysil, medan
  // raden under den lyste Trysils fallhöjd i guld.
  if (!brantMedFallhojd && nordiskA === nordiskB && fallOk && fa - fb >= 200 && fa >= fb * 1.5) {
    skal.push({ vikt: 7, text: 'vill ha större fallhöjd', bevis: `${nummer(fa)} m fallhöjd mot ${nummer(fb)}` })
  }

  // ── Blå pist ──
  // Mätt, inte bedömt. Avgör för en familj när betygen står lika:
  // Hemsedal och Trysil har båda 8 för barnfamiljer, men två tredjedelar
  // av Hemsedal är blått mot hälften av Trysil.
  const bla = ordna(a, b, (r) => r.blue_percent)
  // Samma vakt som för svart pist nedan: inte mot en ort som har högre
  // nybörjarbetyg, annars står "reser med barn" mot "större andel lätta backar".
  // Andelen, inte antalet: Trysil har fler kilometer blått än Hemsedal.
  if (bla?.hog === a && bla.skillnad >= 10 && !(betyg(b, 'beginner_score') > betyg(a, 'beginner_score'))) {
    skal.push({ vikt: 5, text: 'vill ha en större andel lätta backar', bevis: `${bla.hogV} % blå pist mot ${bla.lagV} %` })
  }

  // ── Svart pist ──
  // Bara när orten inte samtidigt ligger efter på betyget för avancerade.
  // Trysil har 26 % svart mot Hemsedals 9 %, men de branta nedfarterna är
  // korta och betyget är 6 mot 8. "Välj Trysil om du vill ha svart pist"
  // bredvid "Välj Hemsedal om du vill åka brant" hade fått rutan att säga
  // emot sig själv.
  const svart = ordna(a, b, (r) => r.black_percent)
  if (svart?.hog === a && svart.skillnad >= 10 && !(betyg(b, 'expert_score') > betyg(a, 'expert_score'))) {
    skal.push({ vikt: 4.5, text: 'vill ha många svarta pister', bevis: `${svart.hogV} % svart pist mot ${svart.lagV} %` })
  }

  // ── Priset ──
  const ka = veckaKr(a, kurser)
  const kb = veckaKr(b, kurser)
  if (Number.isFinite(ka) && Number.isFinite(kb) && kb >= ka * 1.15 && veckaText(a, kurser) && veckaText(b, kurser)) {
    skal.push({
      vikt: 6,
      text: 'vill betala mindre för liftkortet',
      bevis: `veckokort för vuxen ${veckaText(a, kurser)} mot ${veckaText(b, kurser)}`,
    })
  }

  // ── Säsongen ──
  // Bara vårsidan: att en ort öppnar tidigare spelar sällan roll för den
  // som åker på sportlovet, men påsken flyttar sig in i april. Månaderna
  // är heltal, så skillnaden kan vara dagar; därför den låga vikten.
  const sa = a.season_end_month
  const sb = b.season_end_month
  if (Number.isInteger(sa) && Number.isInteger(sb) && sa >= 3 && sa <= 7 && sb >= 3 && sa > sb) {
    // Två månader eller mer är en egen sorts ort: Riksgränsen har öppet
    // till juni, och det är skälet folk åker dit.
    skal.push({ vikt: 3.5 + (sa - sb >= 2 ? 4 : 0), text: 'vill åka sent på säsongen', bevis: `öppet till ${manad(sa)} mot ${manad(sb)}` })
  }

  return skal.sort((x, y) => y.vikt - x.vikt).slice(0, 3).map(({ text, bevis }) => ({ text, bevis }))
}

/** Det orterna har gemensamt, högst tre saker. */
function likaFor(a, b, kurser) {
  const lika = []

  // Samma skidområde: Les 3 Vallées, Ski Arlberg. "600 km mot 600" säger
  // ingenting; namnet på området gör det.
  if (a.ski_area && a.ski_area === b.ski_area) {
    lika.push(`skidområdet (båda ligger i ${a.ski_area})`)
  } else {
    const pa = pistAttAka(a)
    const pb = pistAttAka(b)
    // Bara när båda hänger ihop: Sälens 87 km är inte lika stort som Åres 91.
    if (!pa.delad && !pb.delad && Number.isFinite(pa.km) && Number.isFinite(pb.km) && Math.max(pa.km, pb.km) < Math.min(pa.km, pb.km) * 1.1) {
      lika.push(`storleken (${nummer(pa.km)} km pist mot ${nummer(pb.km)})`)
    }
  }

  for (const [falt, etikett] of Object.entries(LIKA_ETIKETT)) {
    const va = betyg(a, falt)
    if (Number.isFinite(va) && va === betyg(b, falt)) {
      lika.push(`${etikett} (${va}/10 i båda)`)
    }
  }

  const ka = veckaKr(a, kurser)
  const kb = veckaKr(b, kurser)
  if (Number.isFinite(ka) && Number.isFinite(kb) && nastanLika(ka, kb)) {
    const ta = veckaText(a, kurser)
    const tb = veckaText(b, kurser)
    if (ta && tb) lika.push(ta === tb ? `liftkortet (${ta} för en vecka)` : `liftkortet (${ta} mot ${tb} för en vecka)`)
  }

  return lika.slice(0, 3)
}

/**
 * ["vill åka brant", "vill åka offpist"] -> "vill åka brant eller offpist".
 * Orden som upprepar föregående led ("vill", "vill åka", "vill ha")
 * stryks, så att meningen läses som en mening.
 */
function ellerLista(delar) {
  const korta = delar.map((d, i) => {
    if (i === 0) return d
    for (const prefix of ['vill åka ', 'vill ha ', 'vill ']) {
      if (d.startsWith(prefix) && delar[i - 1].startsWith(prefix)) return d.slice(prefix.length)
    }
    return d
  })
  return korta.length > 1 ? `${korta.slice(0, -1).join(', ')} eller ${korta.at(-1)}` : korta[0]
}

/**
 * Det korta svaret för ett par.
 *
 * `sidor` har en post per ort som har minst ett skäl. `text` är samma svar
 * som löptext — för Googles beskrivning och för FAQPage, så att det
 * maskinläsbara svaret är det som syns.
 */
export function kortSvar(a, b, kurser) {
  const sidor = [a, b]
    .map((ort, i) => ({ ort, skal: skalFor(ort, i === 0 ? b : a, kurser) }))
    .filter((s) => s.skal.length)
  const lika = likaFor(a, b, kurser)

  const meningar = sidor.map(({ ort, skal }) => `Välj ${ort.name} om du ${ellerLista(skal.map((s) => s.text))}.`)
  const reserv = sidor.length
    ? null
    : `Inget av talen här skiljer ${a.name} och ${b.name} tydligt åt. Jämför resan och boendet längre ner.`

  return { sidor, lika, reserv, text: reserv || meningar.join(' ') }
}
