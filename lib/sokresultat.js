// Det Google visar för en ortsida: titeln och beskrivningen.
//
// Underlaget är Search Console 11 augusti–13 november 2026. Ortsidorna
// hade 5 535 exponeringar och 20 klick (0,36 %), jämförelsesidorna 2,3 %.
// Folk klickar när de väljer mellan två orter, inte när de letar en
// siffra. Därför slutar beskrivningen med jämförelsen, och den nämner
// bara orter som den här sidan faktiskt länkar en jämförelse till.
//
// Säsongen skrivs i titeln när priset avser den säsong som pågår, och
// annars i beskrivningen bredvid priset ("liftkort 2025/26: ..."), så att
// ett pris aldrig står utan säsong.
//
// Search Console 24 oktober–20 november 2026: 1 861 exponeringar, 15
// klick. De vanligaste frågorna var "fallhöjd sälen/åre/trysil/hemsedal"
// och "zermatt höjd över havet", ingen gav ett klick. De frågorna tar
// /fallhojd för alla orter på en gång. Ortsidan svarar på det större:
// ska jag åka hit, och hur kommer jag dit (beslut 22 november 2026).

/** Säsongen som pågår, som "26/27". Ny säsong räknas från 1 juli. */
export function aktuellSasong(nu = new Date()) {
  const ar = nu.getFullYear()
  const start = nu.getMonth() >= 6 ? ar : ar - 1
  return `${String(start).slice(2)}/${String(start + 1).slice(2)}`
}

/** "26/27" -> "2026/27". Annat, som "Gällande", ger null. */
export function sasongUtskriven(sasong) {
  return /^\d\d\/\d\d$/.test(sasong || '') ? `20${sasong}` : null
}

// Titeln säger vad sidan hjälper till med: att välja ort och komma dit.
// Fallhöjden står kvar i beskrivningen, men frågan "fallhöjd sälen"
// besvaras för alla orter på /fallhojd. En ortsida som bara lovar en
// siffra blir läst i Google och inte klickad (beslut 22 november 2026).
//
// "Pistkarta" i stället för "pister": Google Ads-volymer för Sverige
// (hämtade 22 november 2026) ger ca 29 000 sökningar i månaden på
// "pistkarta <ort>" (trysil pistkarta 3 600, åre pistkarta 3 600) och
// ca 26 000 på "liftkort <ort>". Sidan länkar redan ortens pistkarta.
// Underlaget är projektets sökordskarta från 22 november 2026.
// En ort utan kartadress visar inget pistkartekort, och då säger
// titeln "pister" som förut.
//
// Liftkort först i titeln (styrelsens förslag 2, ja av Fabian 15 december
// 2026). Search Console 15 november–12 december 2026: liftkortsfrågorna
// hade 4 299 visningar, 10 klick, CTR 0,23 % och snittplats 13,7.
// Träffarna på sida ett börjar med "Liftkort <ort>" och har priset i
// texten. Mål i exporten runt 11 januari 2027: minst 25 klick och CTR
// minst 0,5 % på liftkortsfrågorna.
export function ortTitel({ namn, harPris, harPistkarta = false, sasong, nu }) {
  const pist = harPistkarta ? 'pistkarta' : 'pister'
  if (!harPris) return `${namn}: ${pist}, snö och resan dit | Alpkoll`
  const ar = sasong === aktuellSasong(nu) ? ` ${sasongUtskriven(sasong)}` : ''
  // Utan " | Alpkoll": Google skriver sajtens namn på en egen rad ovanför
  // titeln och visar ungefär 60 tecken av den. Med namnet hade nästan
  // varje titel klippts mitt i "resan dit". Långa ortnamn, som Madonna di
  // Campiglio, tappar "och resan dit" av samma skäl.
  const hel = `Liftkort ${namn}${ar}: pris, ${pist} och resan dit`
  return hel.length <= 60 ? hel : `Liftkort ${namn}${ar}: pris och ${pist}`
}

// Beskrivningen hålls under ungefär 155 tecken; Google klipper vid
// ungefär 155 på datorn och kortare på mobilen.
//
// För orter med pris börjar den med vad sex dagar kostar en vuxen. Fem
// testläsare (15 december 2026, Google-sidor med SkiStar, Skidresor och
// Stöten bredvid) klickade hellre på ett veckopris än på ett dagspris,
// men litade inte på ett ensamt sportlovspris: SkiStar visar dagens pris,
// och då såg Alpkoll dyrast ut utan att säga varför. Därför står den
// billigaste veckan som är kvar bredvid sportlovsveckan, och veckan har
// ett namn ("på sportlovet", "i januari"), inte bara ett nummer.
// Fallhöjd och "Starkast" förstod de inte och de står inte med när det
// finns ett pris; frågan om fallhöjd tar /fallhojd.
//
// Ordningen:
//   pris      sex dagar för vuxen: billigaste veckan och sportlovsveckan,
//             eller ett pris om det är samma januari–mars (de veckor vi läst). Dagskortet bara
//             när priset inte beror på veckan (det vi har är vecka 9).
//   barn      barnets pris för sex dagar på sportlovet, där vi har det
//   orten     pist, och fallhöjd och Starkast för orter utan pris
//   resan     bil för nordiska orter inom sju timmar, annars flyg/nattåg
//   jämför    en eller två orter sidan länkar en jämförelse till
//
// Blir texten för lång stryks jämförelsen först, sedan pistlängden och
// därefter barnpriset (det väger tyngre än pisten för familjen som söker
// liftkort), sist resan.
const MANAD = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

/** "2027-01-09" -> "i januari", påskveckan -> "i påsk". */
export function narVeckan(datum, lov = null) {
  if (lov === 'påsk') return 'i påsk'
  return `i ${MANAD[Number(datum.slice(5, 7)) - 1]}`
}

export function ortBeskrivning({
  namn, fallhojd, pistKm, dagspass, sexdagar, billigast = null, sammaAllaVeckor = false, barnSportlov = null, barnAlder = null,
  sasong, nu, starkast = [], resan = null, jamforMed = [],
}) {
  const ar = sasong && sasong !== aktuellSasong(nu) ? sasongUtskriven(sasong) : null
  let pris = ''
  if (sexdagar && ar) pris = `Liftkort ${ar}, vuxen: 6 dagar ${sexdagar}${dagspass ? `, 1 dag ${dagspass}` : ''}.`
  else if (sexdagar && sammaAllaVeckor) pris = `Liftkort vuxen: 6 dagar ${sexdagar}${dagspass ? `, 1 dag ${dagspass}` : ''}, samma pris jan–mars.`
  else if (sexdagar && billigast && billigast.kr !== sexdagar) pris = `Liftkort 6 dagar, vuxen: ${billigast.kr} ${billigast.nar}, ${sexdagar} på sportlovet vecka 9.`
  else if (sexdagar) pris = `Liftkort vuxen på sportlovet vecka 9: 6 dagar ${sexdagar}${dagspass ? `, 1 dag ${dagspass}` : ''}.`
  else if (dagspass) pris = `Liftkort vuxen: ${dagspass} per dag.`

  // Barnpriset för samma vecka som vuxenpriset den sista siffran gäller,
  // sportlovsveckan. "Barn från" blandade januari och sportlov (testläsare
  // 15 december: "kan inte räkna ihop familjen").
  const barn = pris && barnSportlov ? ` Barn${barnAlder ? ` ${barnAlder}` : ''}: ${barnSportlov}${billigast && !sammaAllaVeckor ? ' på sportlovet' : ''}.` : ''
  const orten = pris
    ? ` ${namn}: ${pistKm} km pist.`
    : `${namn}: ${pistKm} km pist, ${fallhojd} m fallhöjd.${starkast.length ? ` Starkast: ${starkast.slice(0, 2).join(' och ')}.` : ''}`
  const resa = resan ? ` ${resan}.` : ''
  const jamfor = (antal) => {
    const andra = jamforMed.slice(0, antal)
    return andra.length ? ` Jämför med ${andra.join(' och ')}.` : ''
  }
  const forsok = [
    `${pris}${barn}${orten}${resa}${jamfor(2)}`,
    `${pris}${barn}${orten}${resa}${jamfor(1)}`,
    `${pris}${barn}${orten}${resa}`,
    pris ? `${pris}${barn}${resa}` : '',
    `${pris}${orten}${resa}${jamfor(1)}`,
    `${pris}${orten}${resa}`,
  ].map((t) => t.trim()).filter(Boolean)
  // Sista försöket får vara några tecken längre: Google klipper på
  // bredd, inte på exakt 155 tecken, och resan är det titeln lovar.
  return forsok.find((text) => text.length <= 155) || (forsok.at(-1).length <= 160 ? forsok.at(-1) : `${pris}${orten}`.trim())
}

/**
 * Resan i en kort mening, eller null.
 *
 * @param bil     [{ stad, minuter }] för de städer som har en mätt bilresa
 * @param nattag  stationens namn när nattåget från Malmö når orten
 * @param flyg    flygplatsen, nearest_airport
 */
export function resanKort({ nordisk, bil = [], nattag = false, flyg = null }) {
  // Bilen bara när den är den rimliga vägen. Voss är 9,6 timmar från
  // Göteborg, och dit flyger man till Bergen.
  const narmast = [...bil].sort((a, b) => a.minuter - b.minuter)[0]
  if (nordisk && narmast && narmast.minuter <= 420) {
    // Hela timmar: "5,9 timmar" läste testläsarna 15 december som konstigt.
    return `Ca ${Math.round(narmast.minuter / 60)} timmar med bil från ${narmast.stad}`
  }
  // Flygplatsen som skiresort.com och databasen kallar den.
  const plats = flyg === 'Scandinavian Mountains' ? 'Sälen (Scandinavian Mountains)' : flyg
  // Nattåget går en gång i veckan och oftast vidare med buss, så flyget
  // står först, som i vanliga frågor (lib/vanligaFragor.js).
  if (plats && nattag) return `Flyg till ${plats} eller nattåg från Malmö`
  if (plats) return `Flyg till ${plats}`
  if (nattag) return 'Nattåg från Malmö'
  return null
}

// Vilka orter beskrivningen nämner. De som svenskar oftast väljer mellan
// står först — de fyra stod för 17 av 23 klick på jämförelsesidorna.
const FORST = ['are', 'salen', 'trysil', 'hemsedal']

/** Ordnar motparterna så att de mest sökta kommer först. */
export function jamforOrdning(motparter) {
  const plats = (slug) => {
    const i = FORST.indexOf(slug)
    return i === -1 ? FORST.length : i
  }
  return [...motparter].sort((a, b) => plats(a.slug) - plats(b.slug))
}

