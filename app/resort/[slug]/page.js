import { notFound } from 'next/navigation'
import Link from 'next/link'
import { landsidaAdress } from '../../../lib/landsidor'
import Image from 'next/image'
import { farOptimeras } from '../../../lib/images'
import Reseplanerare from '../../resa/Reseplanerare'
import TreFlygplatser from '../../resa/TreFlygplatser'
import { PLANERAREN_SYNLIG } from '../../../lib/features'
import SiteHeader from '../../SiteHeader'
import SiteFooter from '../../SiteFooter'
import { getResort, getResorts, getResortSlugs } from '../../../lib/resorts'
import { bookingSok, BOOKING_BLA } from '../../../lib/booking'
import { SITE_URL } from '../../../lib/lang'
import { manadVersal } from '../../../lib/months'
import { pris, kronorTal } from '../../../lib/pris'
import { hamtaKurser, skrivDatum } from '../../../lib/valuta'
import { getPrisLast } from '../../../lib/prislast'
import { arNordisk, motparten, naraOrter, parFor } from '../../../lib/jamfor'
import { alpsidaFor, NATTAG_SASONG } from '../../../lib/ellerAlperna'
import { nattagFor, restidText, sasongenSlut, stationFor } from '../../../lib/nattaget'
import { restid } from '../../../lib/travel'
import { STADER, bilresa, linjeMeningar, linjerFor } from '../../../lib/restider'
import { land, region } from '../../../lib/countries'
import { aldersRegler, barnPris, dagOchManad, forkop, gratisUnder, pristyp, prissida, seniorPris, VERIFIERADE, harPris, UTAN_PRIS } from '../../../lib/liftkortspriser'
import { vanligaFragor } from '../../../lib/vanligaFragor'
import { delomraden, fallhojd as fallhojdFor, pistadeDelar, spannMening, summaText, tal } from '../../../lib/delomraden'
import { getOrtbilder } from '../../../lib/ortbilder'
import { kreditering } from '../../../lib/kreditering'
import { jamforOrdning, narVeckan, ortBeskrivning, ortTitel, resanKort } from '../../../lib/sokresultat'
import Bildgalleri from './Bildgalleri'
import { SemboVarDuBor } from '../../SemboBoende'
import RolfsResa from '../../RolfsResa'
import { ROLFS_RESOR } from '../../../lib/rolfs'
import Partnerlank from '../../Partnerlank'
import { VAR_BO } from '../../../lib/varbo'
import { sasongenFor } from '../../../lib/sasongen'
import Sasongen from './Sasongen'
import Liftkortsruta from './Liftkortsruta'
import { andraVeckor, barnVeckopris, billigasteVeckan, forkopVecka, REFERENS_INDEX, VECKA_SAKNAS, valbaraVeckor, veckoprisLast, VECKOR, veckopris } from '../../../lib/liftkortsveckor'
import { LIFTKORT_FORST, pistkartaNamn } from '../../../lib/liftkortForst'
import Hopprad from './Hopprad'
import { taSigDit } from '../../../lib/tasigdit'

// Ortsidorna genereras statiskt vid bygget och byggs om en gång i timmen.
// Möjligt först sedan rotlayouten slutade läsa request-headers (se lib/lang.js).
export const revalidate = 3600

export async function generateStaticParams() {
  const slugs = await getResortSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const slug = (await params).slug
  const resort = await getResort(slug)

  if (!resort) {
    return { title: 'Skidorten hittades inte — Alpkoll' }
  }

  const baseUrl = SITE_URL

  // Hur titeln och beskrivningen är byggda, och varför, står i
  // lib/sokresultat.js. Två spärrar ligger kvar här:
  //
  // "Snögaranti" betyder i svensk resebransch pengarna tillbaka och får
  // inte stå i det Google visar.
  //
  // Samma spärr som /liftkortspriser. Sju orter bär tal i databasen som
  // aldrig hämtats ur ortens egen prislista, och just de talen får inte
  // stå i det Google visar — se lib/liftkortspriser.js. Därför lovar
  // titeln inte heller ett liftkortspris för de orterna.
  const kurser = await hamtaKurser()
  const prisAttVisa = harPris(resort)
  const valutan = resort.lift_pass_currency || 'EUR'
  const dagspass = prisAttVisa ? pris(resort.lift_pass_day_eur, valutan, kurser) : null
  const sexdagar = prisAttVisa ? pris(resort.lift_pass_week_eur, valutan, kurser) : null
  const sasong = prisAttVisa ? VERIFIERADE[resort.slug].sasong : null

  // Beskrivningen nämner bara orter som sidan länkar en jämförelse till.
  const allaOrter = await getResorts()
  const motparter = parFor(resort.slug, allaOrter.map((r) => r.slug))
    .map((par) => allaOrter.find((r) => r.slug === motparten(par, resort.slug)))
    .filter(Boolean)

  const title = ortTitel({ namn: resort.name, harPris: prisAttVisa, harPistkarta: Boolean(resort.piste_map_url), sasong })
  // De två första under "Starkast" i Vårt omdöme längre ner: samma
  // poäng, samma etiketter och samma ordning vid lika poäng.
  const starkast = [
    ['nybörjare', resort.beginner_score], ['mellannivå', resort.intermediate_score],
    ['avancerad', resort.expert_score], ['offpist', resort.off_piste_score],
    ['snowpark', resort.snowpark_score], ['snösäkerhet', resort.snow_guarantee_score],
    ['bykänsla', resort.village_charm_score], ['afterski', resort.apres_ski_score],
    ['familjer', resort.family_friendly_score], ['gott om plats', resort.crowd_score],
  ]
    .filter(([, v]) => Number.isFinite(v))
    .sort((a, b) => b[1] - a[1])
    .map(([namn]) => namn)

  const nattaget = sasongenSlut() ? null : nattagFor(resort.slug)
  const resan = resanKort({
    nordisk: arNordisk(resort),
    bil: STADER.map((s) => ({ stad: s.namn, minuter: bilresa(resort.slug, s.nyckel)?.minuter }))
      .filter((x) => Number.isFinite(x.minuter)),
    nattag: Boolean(nattaget),
    flyg: resort.nearest_airport || null,
  })

  // Billigaste veckan som är kvar och barnets lägsta pris, för
  // beskrivningen (lib/sokresultat.js). Samma veckopriser som veckoväljaren
  // på sidan (lib/liftkortsveckor.js).
  const vecka = prisAttVisa ? billigasteVeckan(resort) : null
  const krFor = (belopp) => pris(belopp, valutan, kurser)?.kr || null
  const barnet = prisAttVisa ? barnPris(resort) : null

  const description = ortBeskrivning({
    namn: resort.name,
    fallhojd: tal(fallhojdFor(resort)),
    pistKm: tal(resort.total_pistes_km),
    dagspass: dagspass?.kr,
    sexdagar: sexdagar?.kr,
    billigast: vecka ? { kr: krFor(vecka.billigast), nar: narVeckan(vecka.datum, vecka.lov) } : null,
    sammaAllaVeckor: Boolean(vecka?.sammaAllaVeckor),
    barnSportlov: barnet?.pris ? krFor(barnet.pris) : null,
    barnAlder: barnet?.fran && barnet?.till ? `${barnet.fran}–${barnet.till} år` : null,
    sasong,
    starkast,
    resan,
    jamforMed: jamforOrdning(motparter).map((r) => r.name),
  })

  const path = `/resort/${resort.slug}`

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}${path}`,
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${path}`,
      siteName: 'Alpkoll',
      type: 'article',
      locale: 'sv_SE',
      images: resort.image_url
        ? [{ url: resort.image_url, width: 1200, height: 630, alt: resort.name }]
        : ['/og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: resort.image_url ? [resort.image_url] : ['/og-image.png'],
    },
  }
}

export default async function ResortPage({ params }) {
  const slug = (await params).slug
  const resort = await getResort(slug)

  if (!resort) notFound()

  const verticalDrop = fallhojdFor(resort)
  const estimatedTransferMins = restid(resort)

  const mapsUrl = `https://www.google.com/maps?q=${resort.latitude},${resort.longitude}`
  // Utan bild med licens visas ingen bild alls, i stället för ett
  // stockfoto från en annan ort — se utanOlicensieradBild i lib/images.js.
  const heroImageUrl = resort.image_url

  // Bilderna ur resort_images: position 0 är hjältebilden, resten galleriet.
  // Migration 025 satte image_url till samma adress som position 0, men
  // krediteringen läggs bara på hjältebilden när adresserna faktiskt är
  // desamma — annars hade en fotograf kunnat stå under någon annans bild.
  const bilder = await getOrtbilder(resort.slug)
  const hjalte = bilder[0]?.position === 0 && bilder[0].url === resort.image_url ? bilder[0] : null
  const galleri = bilder.filter((b) => b.position > 0)

  // Vad Booking söker på, eller null när orten saknar boenden där — då
  // visas ingen av de tre knapparna. Se BOOKING_SOK i lib/booking.js.
  // Varje knapp har ett eget spårningsnamn, så att CJ:s rapporter visar
  // vilken placering som ger klick.
  const bookingDestination = bookingSok(resort)

  // Priserna visas i kronor med ortens eget belopp inom parentes — sajten
  // är svensk och läsaren ska slippa räkna om i huvudet. Omräkningen sker
  // mot ECB:s dagskurs, se lib/valuta.js.
  //
  // Här stod förut också en veckokostnad ur est_weekly_cost_eur. Den är
  // borta ur hela sajten: fältet var aldrig hämtat någonstans ifrån. Alla
  // trettio värdena var delbara med femtio, trettio orter delade på sexton
  // tal, och fyra orter bar en veckokostnad utan att ha något känt
  // liftkortspris alls. Se migration 024 för hela underlaget.
  const kurser = await hamtaKurser()
  const valuta = resort.lift_pass_currency || 'EUR'

  // Samma spärr som /liftkortspriser och som taggarna. Sju orter bär tal
  // i databasen som aldrig hämtats ur en prislista, och ortsidan skrev ut
  // dem ändå: Ruka stod som "släpps 2 oktober" i prislistan och som
  // "Veckokort ca 3 150 kr" här. Ett rättat Ischgl bredvid ett orättat
  // Ruka är sämre än två gamla tal — så priserna visas nu på samma villkor
  // överallt, och där de saknas står skälet i stället för ett streck.
  const prisAttVisa = harPris(resort)
  const dagskort = prisAttVisa ? pris(resort.lift_pass_day_eur, valuta, kurser) : null
  const veckokort = prisAttVisa ? pris(resort.lift_pass_week_eur, valuta, kurser) : null
  const utanPris = prisAttVisa ? null : UTAN_PRIS[resort.slug]

  // Vad talet betyder, inte varför vi saknar ett annat tal. Rutan sade
  // förut att resa och boende varierar för mycket för att sätta en siffra
  // på — en ursäkt för något som inte står på sidan, och som besökaren
  // aldrig frågat efter. Det som faktiskt behövs för att förstå 3 744 kr
  // är vad kortet omfattar och vilken säsong det gäller.
  //
  // Säsongen är inte en detalj. En ort som inte publicerat nästa säsong
  // bär förra årets pris (2026-11-25 ingen, Geilo var den sista). /liftkortspriser märker ut dem med en etikett per
  // rad; ortsidan gjorde det inte alls, och visade alltså förra årets
  // pris som om det vore årets.
  const prismeta = prisAttVisa ? VERIFIERADE[resort.slug] : null

  /** Sant när kronbeloppet är omräknat ur en annan valuta och alltså avrundat. */
  const omraknat = Boolean(dagskort?.ursprung || veckokort?.ursprung)

  // Fjällortens lägre pris på nätet i förväg, bredvid ordinarie pris
  // (Fabians val 2026-12-08: ordinarie för alla, förköp bredvid).
  const fk = prisAttVisa ? forkop(resort) : null

  // Barnens pris och ortens egen köpsida: det föräldrarna i granskningen
  // letade efter först (2026-12-08).
  const barn = prisAttVisa ? barnPris(resort) : null
  const barnKr = barn ? pris(barn.pris, valuta, kurser) : null
  const gratis = prisAttVisa ? (barn?.gratisUnder ?? gratisUnder(resort)) : null
  const senior = prisAttVisa ? seniorPris(resort) : null
  const seniorKr = senior?.pris ? pris(senior.pris, valuta, kurser) : null
  const aldersRad = (() => {
    if (!prisAttVisa) return null
    const gratisText = gratis ? `Under ${gratis} år åker man gratis.` : ''
    if (barnKr && seniorKr && barnKr.kr === seniorKr.kr) {
      return `Sex dagar för barn ${barn.fran}–${barn.till} år och senior från ${senior.fran} år: ${barnKr.kr}. ${gratisText}`.trim()
    }
    const delar = []
    if (barnKr) delar.push(`Sex dagar för barn ${barn.fran}–${barn.till} år: ${barnKr.kr}.`)
    if (gratisText) delar.push(gratisText)
    const seniorKand = seniorKr || senior?.ingen || senior?.pris === 0
    if (seniorKr) delar.push(`Senior från ${senior.fran} år: ${seniorKr.kr}.`)
    else if (senior?.pris === 0) delar.push(`Från ${senior.fran} år åker man gratis.`)
    else if (senior?.ingen) delar.push('Inget seniorpris.')
    if (!barnKr || !seniorKand) {
      delar.push(!barnKr && !seniorKand ? 'Barn- och seniorpris har vi inte fått fram än. Orten säljer dem på sin egen sida.'
        : !barnKr ? 'Barnpriset har vi inte fått fram än.' : 'Seniorpriset har vi inte fått fram än.')
    }
    return delar.join(' ')
  })()
  // Förköpet för barn och senior, där orten säljer det (SkiStar, Idre,
  // Kläppen, Levi): pensionären i granskningen undrade om rabatten gällde honom.
  const forkopBarnRad = fk?.barn && barn
    ? `Barn${seniorKr && seniorKr.kr === barnKr?.kr ? ' och senior' : ''} på nätet: ${pris(fk.barn, valuta, kurser).kr}.`
    : null
  // Räknaren för sällskapet: priserna i kronor, summan räknas i webbläsaren.
  const raknare = prisAttVisa && barn ? {
    vuxen: kronorTal(resort.lift_pass_week_eur, valuta, kurser),
    barn: { fran: barn.fran, till: barn.till, pris: kronorTal(barn.pris, valuta, kurser) },
    gratis,
    senior: senior?.pris != null && !senior.ingen ? { fran: senior.fran, pris: kronorTal(senior.pris, valuta, kurser) } : null,
    natet: fk?.barn ? { vuxen: kronorTal(fk.vecka, valuta, kurser), barn: kronorTal(fk.barn, valuta, kurser), senast: dagOchManad(fk.senast) } : null,
    ca: valuta !== 'SEK',
    veckor: VECKOR.map((v, i) => {
      const vx = veckopris(resort, i)
      const bx = barnVeckopris(resort, i, barn.pris)
      const fx = i === REFERENS_INDEX ? null : forkopVecka(resort, i)
      return { namn: v.namn, vecka: v.vecka, lov: v.lov || null, vuxen: vx == null ? null : kronorTal(vx, valuta, kurser), barn: bx == null ? null : kronorTal(bx, valuta, kurser), natet: fx == null ? null : { vuxen: kronorTal(fx, valuta, kurser), barn: null } }
    }),
    saknas: VECKA_SAKNAS[resort.slug] || null,
  } : null
  /** "ca 5 150 kr (469 €)" som ren sträng, för rutor utan egen styling. */
  const rakt = (p) => (p ? (p.ursprung ? `${p.kr} (${p.ursprung})` : p.kr) : '—')
  // Prisrutans innehåll per startvecka; Liftkortsruta.js väljer vilken
  // som syns. Vecka 9 är databasens pris, som resten av sajten visar.
  const veckoData = prisAttVisa ? VECKOR.map((v, i) => {
    const ar9 = i === REFERENS_INDEX
    const vx = veckopris(resort, i)
    const fx = ar9 ? fk?.vecka ?? null : forkopVecka(resort, i)
    let barnRad = aldersRad
    if (ar9) barnRad = [aldersRad, forkopBarnRad].filter(Boolean).join(' ')
    else if (barn) {
      const bx = barnVeckopris(resort, i, barn.pris)
      const gratisText = gratis ? ` Under ${gratis} år åker man gratis.` : ''
      const ocksaSenior = seniorKr && barnKr && seniorKr.kr === barnKr.kr ? ` och senior från ${senior.fran} år` : ''
      barnRad = bx != null
        ? `Sex dagar för barn ${barn.fran}–${barn.till} år${ocksaSenior}: ${pris(bx, valuta, kurser).kr}.${gratisText}`
        : `Barnpriset den veckan vet vi inte.${gratisText}`
    }
    return {
      namn: v.namn, vecka: v.vecka, lov: v.lov || null, datum: `${dagOchManad(v.datum)} 2027`,
      sexDagar: vx == null ? null : rakt(pris(vx, valuta, kurser)),
      dagskort: ar9 && dagskort ? rakt(dagskort) : null,
      natet: fx == null ? null : pris(fx, valuta, kurser).kr,
      senast: ar9 && fk ? dagOchManad(fk.senast) : null,
      saknas: vx == null ? (VECKA_SAKNAS[resort.slug] || null) : null,
      barnRad: vx == null ? null : barnRad,
    }
  }) : null
  const veckorRad = prisAttVisa ? andraVeckor(resort, (b) => pris(b, valuta, kurser).kr) : null
  // Paketresenären i granskningen visste inte om kortet ingick (2026-12-08).
  const paketRad = prisAttVisa ? 'Åker du på paketresa: kolla i bokningen om liftkortet redan ingår.' : null
  // Kursen utskriven, så att den som vill kan räkna efter (granskning 2026-12-08).
  const kursText = (() => {
    if (!omraknat || !kurser?.SEK) return ''
    if (valuta === 'EUR') return ` (1 € = ${kurser.SEK.toFixed(2).replace('.', ',')} kr)`
    if (kurser[valuta]) return ` (1 ${valuta} = ${(kurser.SEK / kurser[valuta]).toFixed(2).replace('.', ',')} kr)`
    return ''
  })()
  const kopsida = prisAttVisa ? prissida(resort) : null
  const prisLast = prisAttVisa ? (await getPrisLast())[resort.slug] : null
  const lastRad = prisLast
    ? `Läst på ortens sida ${skrivDatum(prisLast)}${omraknat && kurser?.datum ? `, omräknat med kursen den ${skrivDatum(kurser.datum)}${kursText}` : ''}.`
    : null


  // Orterna i lib/liftkortForst.js har liftkortet och pistkartan först
  // på sidan, och rubriken bär säsongen. Första meningen svarar på
  // "vad kostar liftkortet": lägsta sexdagarspriset för en vuxen bland
  // veckorna som är kvar, samma tal som Google-beskrivningen
  // (lib/sokresultat.js), och dagen priset kollades.
  const forst = LIFTKORT_FORST.has(resort.slug)
  const franMening = (() => {
    if (!forst || !prisAttVisa) return null
    const v = billigasteVeckan(resort)
    const kr = (belopp) => rakt(pris(belopp, valuta, kurser))
    const franVeckolistan = v && v.datum !== VECKOR[REFERENS_INDEX].datum
    const kollat = franVeckolistan ? veckoprisLast(resort) : prisLast
    const kollText = kollat ? `, kollat ${skrivDatum(kollat)}` : ''
    if (v?.sammaAllaVeckor) return `Sex dagar för en vuxen kostar ${kr(v.billigast)}, samma pris alla veckor januari–mars${kollText}.`
    // Sportlovsveckan står med, eftersom rutan under öppnar på den
    // (granskning 2026-12-21: två olika tal bredvid varandra såg ut som ett fel).
    const v9 = franVeckolistan && veckokort ? ` och ${rakt(veckokort)} på sportlovet vecka 9` : ''
    if (v) return `Sex dagar för en vuxen kostar från ${kr(v.billigast)} med start ${dagOchManad(v.datum)}${v9}${kollText}.`
    return veckokort ? `Sex dagar för en vuxen kostar ${rakt(veckokort)} sportlovsveckan, vecka 9${kollText}.` : null
  })()
  const liftkortRubrik = forst && prismeta?.sasong === '26/27'
    ? `Liftkort ${resort.name} 2026/27`
    : forst ? `Liftkort ${resort.name}` : `Liftkort och priser i ${resort.name}`

  // Jämförelserna orten förekommer i. Utan det här blocket nås
  // /jamfor-sidorna bara från väljaren och sitemapen, och ortsidan
  // förblir den återvändsgränd den varit sedan sajten byggdes: du står
  // på Åre-sidan och det finns ingen väg vidare till Åre mot Sälen.
  //
  // Talen står med i länken så att den säger något innan man klickar.
  // Samma två som på korten i väljaren, av samma skäl.
  const allaOrter = await getResorts()
  const jamforelser = parFor(resort.slug, allaOrter.map((r) => r.slug))
    .map((par) => ({ par, annan: allaOrter.find((r) => r.slug === motparten(par, resort.slug)) }))
    .filter((x) => x.annan)

  const jamforGrupper = [
    { rubrik: 'I Norden', par: jamforelser.filter((x) => arNordisk(x.annan)) },
    { rubrik: 'I Alperna', par: jamforelser.filter((x) => !arNordisk(x.annan)) },
  ].filter((g) => g.par.length > 0)

  // Sex ortsidor att gå vidare till. Skilt från jämförelserna ovan: de
  // länkar till /jamfor-sidor, det här till andra ortsidor. Det är den
  // kanten som saknades i länkgrafen — se naraOrter i lib/jamfor.js.
  const nara = naraOrter(resort, allaOrter)

  // Åre och Sälen har en egen sida mot Alperna som helhet. Den är sajtens
  // enda ingång till frågan besökaren faktiskt ställer före bokningen.
  const alpsida = alpsidaFor(resort.slug)

  // Nattågsrutan visas bara för de orter tåget faktiskt går till, och bara
  // under säsongen. Efter 14 mars vore en tidtabell på en ortsida ett
  // påstående om ett tåg som inte går — se lib/nattaget.js.
  const nattag = sasongenSlut() ? null : nattagFor(resort.slug)

  // Tågen till de svenska orterna, med operatören utskriven. Åre har två
  // nattåg från Stockholm, och sidan beskrev dem förut som ett — se
  // lib/restider.js. Linjerna faller bort när deras sista dag passerat.
  const taglinjer = linjerFor(resort.slug)

  // Frågorna som når sidan i Search Console, besvarade ur samma fält som
  // sifferrutorna — se lib/vanligaFragor.js.
  const fragor = vanligaFragor(resort, allaOrter, kurser)

  // Årets öppning och stängning, och länkar till ortens egen snörapport
  // och webbkamera, som en rad i hjältebilden. Bara orterna i
  // lib/sasongen.js; efter sista dagen försvinner raden.
  const arets = sasongenFor(resort.slug)

  // Placering bland de publicerade orterna, så att ett tal får ett
  // sammanhang: "89 km" säger lite, "plats 9 av 29" säger om det är mycket.
  // Delade värden får samma plats. Orter utan värde räknas inte.
  const placering = (varde, matt) => {
    if (!Number.isFinite(varde)) return null
    const alla = allaOrter.map(matt).filter(Number.isFinite)
    return { plats: 1 + alla.filter((v) => v > varde).length, av: alla.length }
  }
  const siffror = [
    { label: 'Pist', value: `${tal(resort.total_pistes_km)} km`, rank: placering(resort.total_pistes_km, (r) => r.total_pistes_km) },
    { label: 'Fallhöjd', value: `${tal(verticalDrop)} m`, rank: placering(verticalDrop, fallhojdFor) },
    { label: 'Högsta punkt över havet', value: `${tal(resort.altitude_top)} m`, rank: placering(resort.altitude_top, (r) => r.altitude_top) },
    { label: 'Lägsta punkt över havet', value: `${tal(resort.altitude_base)} m`, rank: null },
    { label: 'Liftar', value: tal(resort.total_lifts), rank: placering(resort.total_lifts, (r) => r.total_lifts) },
    { label: 'Liftkapacitet', value: resort.lift_capacity_per_hour ? `${tal(resort.lift_capacity_per_hour)} personer/tim` : '—', rank: placering(resort.lift_capacity_per_hour, (r) => r.lift_capacity_per_hour) },
    { label: 'Konstsnö', value: Number.isFinite(resort.snowmaking_coverage_pct) ? `${resort.snowmaking_coverage_pct} % av pisten` : '—', rank: null },
    { label: 'Säsong', value: resort.season_start_month && resort.season_end_month ? `${manadVersal(resort.season_start_month)}–${manadVersal(resort.season_end_month).toLowerCase()}` : '—', rank: null },
  ]

  // Vårt omdöme i två grupper och en färg. Förut hade varje stapel en
  // egen färg, tio färger på en ruta, och ingenting sade vad orten var
  // bäst eller sämst på. Raden överst gör det nu, ur samma poäng.
  //
  // "Snögaranti" betyder i svensk resebransch ett avtalsvillkor —
  // pengarna tillbaka om snön uteblir. Poängen är en bedömning av
  // sannolikhet, inte en utfästelse. Högt crowd_score betyder FÄRRE
  // människor, därför "Gott om plats".
  const omdome = [
    {
      grupp: 'Åkningen',
      rader: [
        { label: 'Nybörjare',     value: resort.beginner_score },
        { label: 'Mellannivå',    value: resort.intermediate_score },
        { label: 'Avancerad',     value: resort.expert_score },
        { label: 'Offpist',       value: resort.off_piste_score },
        { label: 'Snowpark',      value: resort.snowpark_score },
      ],
    },
    {
      grupp: 'Orten',
      rader: [
        { label: 'Snösäkerhet',   value: resort.snow_guarantee_score },
        { label: 'Bykänsla',      value: resort.village_charm_score },
        { label: 'Afterski',      value: resort.apres_ski_score },
        { label: 'Familjer',      value: resort.family_friendly_score },
        { label: 'Gott om plats', value: resort.crowd_score },
      ],
    },
  ]
  const allaPoang = omdome.flatMap((g) => g.rader).filter((r) => Number.isFinite(r.value))
  const sorterade = [...allaPoang].sort((a, b) => b.value - a.value)
  // En femma är ingen styrka: Romme Alpin visade "mellannivå" med 5/10.
  const starkast = sorterade.slice(0, 3).filter((r) => r.value >= 6)
  const svagast = sorterade.slice(-2).reverse().filter((r) => r.value <= 6)
  const lista = (rader) => rader.map((r) => r.label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' och $1')

  const card = {
    background: '#1c1a17',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: 10,
  }

  const sectionTitle = {
    fontFamily: 'var(--font-heading)', fontSize: 22,
    color: '#f0ece4', letterSpacing: '0.04em', marginBottom: 20,
  }

  const fieldLabel = {
    fontFamily: 'var(--font-body)', fontSize: 10,
    color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase',
    letterSpacing: '0.08em', marginBottom: 5,
  }

  const fieldValue = {
    fontFamily: 'var(--font-body)', fontSize: 14,
    fontWeight: 500, color: '#f0ece4',
  }

  const erbjudanden = harPris(resort)
    ? [
        { namn: 'Dagskort', belopp: resort.lift_pass_day_eur },
        { namn: 'Liftkort sex dagar', belopp: resort.lift_pass_week_eur },
      ]
        .filter((p) => Number.isFinite(p.belopp))
        .map((p) => ({
          '@type': 'Offer',
          name: p.namn,
          price: p.belopp,
          priceCurrency: valuta,
          category: 'Liftkort',
          url: `${SITE_URL}/resort/${resort.slug}`,
        }))
    : []

  // Strukturerad data för Google. Medvetet utan aggregateRating —
  // poängen är vår egen redaktionella bedömning, inte användarbetyg,
  // och att presentera den som betyg vore missvisande.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SkiResort',
    name: resort.name,
    description: resort.notes || undefined,
    url: `${SITE_URL}/resort/${resort.slug}`,
    image: bilder.length ? bilder.map((b) => b.url) : resort.image_url || undefined,
    sameAs: resort.resort_url || undefined,
    address: {
      '@type': 'PostalAddress',
      addressRegion: region(resort.region) || undefined,
      // Strukturerad data läses av maskiner, inte av besökare — här ska
      // det engelska landsnamnet stå kvar.
      addressCountry: resort.country || undefined,
    },
    geo:
      resort.latitude && resort.longitude
        ? {
            '@type': 'GeoCoordinates',
            latitude: resort.latitude,
            longitude: resort.longitude,
            elevation: resort.altitude_base,
          }
        : undefined,
    // Liftkortet i maskinläsbar form. Beloppen står i ortens egen valuta
    // och med källans exakta tal — kronorpriset på sidan är en omräkning
    // som dessutom avrundas till närmaste femtio för alporterna, och ett
    // avrundat tal hör inte hemma i data som läses som fakta. Sidan visar
    // originalet inom parentes, så talen går att känna igen.
    //
    // Samma spärr som beskrivningen: bara priser vi kan belägga. De sju
    // orter som saknar hämtat pris får ingen Offer alls hellre än en med
    // ett tal ur databasen som ingen prislista stöder.
    makesOffer: erbjudanden.length ? erbjudanden : undefined,
  }

  // Frågorna i maskinläsbar form, med exakt samma svarstext som syns på
  // sidan. Länkarna står bara i den synliga versionen.
  const fragorLd = fragor.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: fragor.map((f) => ({
          '@type': 'Question',
          name: f.fraga,
          acceptedAnswer: { '@type': 'Answer', text: f.svar },
        })),
      }
    : null

  // Liftkortet och pistkartan, som står först på sidan för orterna i
  // lib/liftkortForst.js och på sin vanliga plats för resten.
  // Kortet lovar en pistkarta: utan kartadress visas det inte alls,
  // i stället för att bli en död länk eller leda till startsidan.
  const pistkortet = resort.piste_map_url ? (
              <a id={forst ? undefined : 'pistkarta'} href={resort.piste_map_url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: forst ? 0 : 16, scrollMarginTop: 90, textDecoration: 'none', background: '#1c1a17', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
                <svg viewBox="0 0 400 80" style={{ position: 'absolute', bottom: 0, right: 0, width: '55%', opacity: 0.04, pointerEvents: 'none' }}>
                  <path d="M400,80 L400,35 L350,10 L310,30 L280,5 L240,28 L210,15 L170,38 L130,20 L100,40 L60,25 L30,45 L0,35 L0,80 Z" fill="#D4A574" />
                </svg>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, position: 'relative' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, flexShrink: 0, background: 'rgba(212,165,116,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D4A574" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                      <line x1="8" y1="2" x2="8" y2="18" />
                      <line x1="16" y1="6" x2="16" y2="22" />
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    {forst ? null : <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, color: '#f0ece4', letterSpacing: '0.04em', marginBottom: 4 }}>Pistkarta {pistkartaNamn(resort)}</div>}
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.57)', lineHeight: 1.5, margin: '0 0 12px' }}>Se hela pistkartan för {resort.name}, med alla nedfarter och liftar, på ortens officiella karta.</p>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: '#D4A574', letterSpacing: '0.04em' }}>Öppna pistkartan →</span>
                  </div>
                </div>
              </a>
  ) : null

  const liftkortSektion = (
            <>
            {/* What it costs */}
            <div id="liftkort" style={{ marginBottom: 48, scrollMarginTop: 90 }}>
              {/*
                Rubriken hette "Vad det kostar" och innehöll varken ordet
                liftkort eller ortens namn. Frågorna som når sidan gör
                det: "liftkort sälen pris", "vad kostar liftkort i sälen",
                "liftkort hemsedal pris", "sälen skipass pris". En rubrik
                som bär samma ord som frågan är det ortsidan har och som
                den generella prislistan aldrig kan få — den sidan har
                noll exponeringar på sex månader just för att den svarar
                på en fråga ingen ställer.
              */}
              <h2 style={sectionTitle}>{liftkortRubrik}</h2>
              {franMening ? <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#f0ece4', lineHeight: 1.6, margin: '-8px 0 16px' }}>{franMening}</p> : null}
              <div style={{ ...card, padding: '20px 24px' }}>
                {prisAttVisa ? (
                  <Liftkortsruta
                    veckor={veckoData}
                    start={REFERENS_INDEX}
                    valbara={valbaraVeckor()}
                    utanVecka={prismeta?.sasong !== '26/27'}
                    typ={omraknat && !lastRad ? pristyp(resort).replace(/\.$/, ', omräknat till kronor.') : pristyp(resort)}
                    veckorRad={veckorRad}
                    paketRad={paketRad}
                    lastRad={lastRad}
                    raknare={raknare}
                  >
                        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', marginTop: 6 }}>
                          {kopsida ? (
                            <a href={kopsida} target="_blank" rel="noopener noreferrer" style={{ color: '#D4A574', textDecoration: 'none' }}>Ortens egen prissida ›</a>
                          ) : null}
                          <Link href="/liftkortspriser" style={{ color: '#D4A574', textDecoration: 'none' }}>Jämför alla orter ›</Link>
                        </span>
                        {prismeta?.not ? (
                          <details style={{ marginTop: 8 }}>
                            <summary style={{ cursor: 'pointer', color: 'rgba(255,255,255,0.7)' }}>Vad kortet gäller</summary>
                            <p style={{ margin: '6px 0 0' }}>{prismeta.not}</p>
                          </details>
                        ) : null}
                  </Liftkortsruta>
                ) : (
                <div style={{ background: 'rgba(212,165,116,0.05)', border: '1px solid rgba(212,165,116,0.1)', borderRadius: 8, padding: '12px 16px' }}>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.57)', lineHeight: 1.6 }}>
                        Vi visar inget liftkortspris för {resort.name}.{' '}
                        {utanPris?.skal ? <>{utanPris.skal}{' '}</> : null}
                        Ett pris vi inte kan belägga mot ortens egen prislista är sämre än inget pris. De priser vi har belagt står i{' '}
                        <Link href="/liftkortspriser" style={{ color: '#D4A574', textDecoration: 'none' }}>prislistan</Link>.
                  </div>
                </div>
                )}
              </div>
            </div>
            </>
  )

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {fragorLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(fragorLd) }}
        />
      )}

      <style>{`
        .resort-grid {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 48px;
          align-items: start;
        }
        .resort-resan-knapp { transition: border-color .15s; }
        .resort-resan-knapp:hover { border-color: rgba(212,165,116,0.55) !important; }
        .resort-resan-knapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
        .resort-sidebar {
          position: sticky;
          top: 84px;
          /* Lägre skärmar: sidokolumnen rullar i stället för att klippas. */
          max-height: calc(100vh - 100px);
          overflow-y: auto;
          scrollbar-width: thin;
        }
        .resort-sidebar-mobile-cta {
          display: none;
        }
        @media (max-width: 768px) {
          .resort-grid {
            grid-template-columns: 1fr;
            gap: 0;
          }
          .resort-sidebar {
            display: none;
          }
          .resort-sidebar-mobile-cta {
            display: block;
            margin-bottom: 48px;
          }
          .hero-stat-pills {
            gap: 6px;
          }
          .hero-stat-pills > div {
            padding: 6px 10px;
          }
        }
      `}</style>

      <SiteHeader />

      {/* ── Hero ── */}
      <div style={{ position: 'relative', height: '75vh', minHeight: 520, overflow: 'hidden' }}>
        {/* Hjältebilden är sidans LCP-element. Den optimeras när källan
            får kopieras — se lib/images.js. */}
        {farOptimeras(heroImageUrl) ? (
          <Image
            src={heroImageUrl}
            alt={hjalte?.alt || resort.name}
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover', objectPosition: 'center 30%' }}
          />
        ) : heroImageUrl ? (
          <img
            src={heroImageUrl}
            alt={hjalte?.alt || resort.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }}
          />
        ) : (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 70% 20%, #2a2520 0%, #121110 70%)' }} />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(18,17,16,0.3) 0%, rgba(18,17,16,0.1) 35%, rgba(18,17,16,0.9) 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(18,17,16,0.5) 0%, transparent 60%)' }} />

        <div style={{ position: 'absolute', top: 80, left: 'clamp(24px, 4vw, 64px)' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.5)', textDecoration: 'none', letterSpacing: '0.08em', textTransform: 'uppercase' }}>← Alla skidorter</Link>
        </div>

        {/* Hjältebildens kreditering, uppe till höger där den inte krockar
            med sifferrutorna. Licenser som CC BY kräver att fotografen
            namnges där bilden visas. */}
        {hjalte && (
          <a href={hjalte.source_page} target="_blank" rel="noopener noreferrer" style={{ position: 'absolute', top: 84, right: 'clamp(24px, 4vw, 64px)', maxWidth: '45%', textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>
            {kreditering(hjalte)}
          </a>
        )}

        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 clamp(24px, 4vw, 64px) 48px' }}>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 500, color: '#D4A574', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 10 }}>{region(resort.region)} · {landsidaAdress(resort.country)
            ? <Link href={landsidaAdress(resort.country)} style={{ color: '#D4A574', textDecoration: 'none' }}>{land(resort.country)}</Link>
            : land(resort.country)}</p>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(40px, 8vw, 88px)', fontWeight: 400, lineHeight: 0.95, color: '#f0ece4', letterSpacing: '0.02em', marginBottom: 24 }}>{resort.name}</h1>

          <div className="hero-stat-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              { label: 'Lägsta',     value: `${tal(resort.altitude_base)} m` },
              { label: 'Högsta',     value: `${tal(resort.altitude_top)} m` },
              { label: 'Fallhöjd',   value: `${tal(verticalDrop)} m` },
              { label: 'Pist',       value: `${resort.total_pistes_km} km` },
              { label: 'Liftar',     value: resort.total_lifts },
              // Prisrutorna faller bort helt för de orter vi inte har ett
              // hämtat pris för, i stället för att visa "—". Ett streck i
              // hjältebilden ser ut som saknad data i en tabell som annars
              // är full; skälet står i prissektionen längre ner.
              ...(dagskort ? [{ label: 'Dagskort', value: dagskort.kr }] : []),
              ...(veckokort ? [{ label: 'Sex dagar', value: veckokort.kr }] : []),
            ].map(s => (
              <div key={s.label} style={{ background: 'rgba(18,17,16,0.75)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '8px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--font-heading)', fontSize: 17, color: '#f0ece4', lineHeight: 1 }}>{s.value}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 9, color: 'rgba(255,255,255,0.54)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 3 }}>{s.label}</span>
              </div>
            ))}
          </div>
          {arets && <Sasongen s={arets} />}
          <Hopprad lankar={[
            { href: '#liftkort', text: 'Liftkort' },
            ...(resort.piste_map_url ? [{ href: '#pistkarta', text: 'Pistkarta' }] : []),
            ...(fragor.length > 0 ? [{ href: '#vanliga-fragor', text: 'Vanliga frågor' }] : []),
          ]} />
        </div>
      </div>

      {/* ── Main content ── */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '60px clamp(24px, 4vw, 40px) 120px' }}>

        {/* Mobile-only CTA — shows above content on small screens */}
        <div className="resort-sidebar-mobile-cta">
          {PLANERAREN_SYNLIG && (
            <div style={{ background: 'rgba(212,165,116,0.07)', border: '1px solid rgba(212,165,116,0.2)', borderRadius: 12, padding: '22px', marginBottom: 12 }}>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500, color: '#D4A574', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>Redo att åka?</p>
              <p style={{ fontFamily: 'var(--font-heading)', fontSize: 20, color: '#f0ece4', letterSpacing: '0.03em', marginBottom: 18 }}>{resort.name}</p>
              <Link href="/plan" style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#121110', background: '#D4A574', borderRadius: 6, padding: '14px 24px', textDecoration: 'none' }}>Planera resan →</Link>
            </div>
          )}
          <ResanHitRuta namn={resort.name} />
          {bookingDestination && (
            <Partnerlank sid={`resort-mobile-${resort.slug}`} sok={{ destination: bookingDestination }} markningStyle={{ marginBottom: 8, textAlign: 'center' }} style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: '#fff', background: BOOKING_BLA, borderRadius: 6, padding: '12px 24px', textDecoration: 'none', letterSpacing: '0.04em' }}>Hitta boende på Booking.com →</Partnerlank>
          )}
        </div>

        <div className="resort-grid">

          {/* ── Left column ── */}
          <div>

            {/* Liftkort och pistkarta först, före beskrivningen, för orterna
                i lib/liftkortForst.js (styrelsen 21 december 2026). */}
            {forst && liftkortSektion}
            {forst && pistkortet && (
              <div id="pistkarta" style={{ marginBottom: 48, scrollMarginTop: 90 }}>
                <h2 style={sectionTitle}>Pistkarta {pistkartaNamn(resort)}</h2>
                {pistkortet}
              </div>
            )}

            {resort.notes && (
              <div style={{ background: 'rgba(212,165,116,0.06)', border: '1px solid rgba(212,165,116,0.15)', borderLeft: '3px solid #D4A574', borderRadius: '0 10px 10px 0', padding: '16px 20px', marginBottom: 48 }}>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 1.7, margin: 0 }}>{resort.notes}</p>
              </div>
            )}

            {/* ── Bilder ──
                Direkt efter beskrivningen: det är där känslan av platsen
                hör hemma, före siffrorna. Se Bildgalleri.js. */}
            <Bildgalleri bilder={galleri} ortnamn={resort.name} />

            {/* ── I siffror ──
                En tabell i stället för tre. Säsong och konstsnö stod i egna
                rutor under "Snö och förhållanden", höjden i en stapel, och
                pist, fallhöjd, liftar och kapacitet i sex rutor under
                Terräng — samma tal som rutorna överst och sidorutan. Nu står
                varje tal en gång här, med ortens plats bland alla orter så
                att talet får ett sammanhang. Snöfall per säsong visas inte:
                skiresort.com bär ingen sådan siffra (se migration 013). */}
            <div style={{ marginBottom: 48 }}>
              <h2 style={sectionTitle}>I siffror</h2>
              <div style={{ ...card, padding: '6px 22px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-body)' }}>
                  <thead>
                    <tr>
                      <th scope="col" style={{ ...fieldLabel, textAlign: 'left', padding: '14px 0 10px', fontWeight: 500 }}>Fakta</th>
                      <th scope="col" style={{ ...fieldLabel, textAlign: 'right', padding: '14px 0 10px', fontWeight: 500 }}>{resort.name}</th>
                      <th scope="col" style={{ ...fieldLabel, textAlign: 'right', padding: '14px 0 10px 16px', fontWeight: 500 }}>Bland {allaOrter.length} orter</th>
                    </tr>
                  </thead>
                  <tbody>
                    {siffror.map((rad) => (
                      <tr key={rad.label} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <th scope="row" style={{ textAlign: 'left', fontWeight: 400, fontSize: 13, color: 'rgba(255,255,255,0.6)', padding: '12px 0' }}>{rad.label}</th>
                        <td style={{ textAlign: 'right', fontSize: 14, fontWeight: 500, color: '#f0ece4', padding: '12px 0', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{rad.value}</td>
                        <td style={{ textAlign: 'right', fontSize: 12, padding: '12px 0 12px 16px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: rad.rank && rad.rank.plats <= 5 ? '#D4A574' : 'rgba(255,255,255,0.45)' }}>
                          {rad.rank ? `plats ${rad.rank.plats}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Länken till /fallhojd. Fallhöjd och höjd över havet är det
                  folk oftast söker på för en ort, och listan svarar på
                  följdfrågan: är det mycket? */}
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'rgba(255,255,255,0.57)', margin: '12px 0 0' }}>
                Fallhöjd och höjd över havet för alla {allaOrter.length} orter:{' '}
                <Link href="/fallhojd" style={{ color: '#D4A574', textDecoration: 'none' }}>Fallhöjd i skidorterna ›</Link>
              </p>
            </div>

            {/* Terrain */}
            <div style={{ marginBottom: 48 }}>
              <h2 style={sectionTitle}>Terräng</h2>

              {/* Utan den här raden ser tre orter i Les 3 Vallées ut att ha
                  identiska siffror av misstag. Se migration 004. */}
              {resort.ski_area && (
                <p style={{
                  fontFamily: 'var(--font-body)', fontSize: 12,
                  color: 'rgba(255,255,255,0.57)', lineHeight: 1.6,
                  margin: '-12px 0 18px',
                }}>
                  Pist, liftar och höjder avser hela{' '}
                  <span style={{ color: '#D4A574' }}>{resort.ski_area}</span>, området
                  du kommer åt med liftkortet, inte bara {resort.name}.
                </p>
              )}

              {/* Motsatsen till raden ovan. Där säger ski_area att talen
                  avser ett större område som hänger ihop; här säger rutan
                  att de är en summa av områden som inte gör det.

                  Staplar och inte en tabell: namnen är olika långa, och i
                  en rad med namnet till vänster och talen till höger bröt
                  de två längsta raderna medan de två korta inte gjorde
                  det. Stapeln är dessutom det enda som visar själva
                  poängen — att största delen är en tredjedel av talet
                  ovanför. Samma grepp som restiden på sportlovssidan i
                  #57, och samma stapelmått som höjdrutan här intill. */}
              {delomraden(resort) && (
                <div style={{ ...card, padding: '16px 18px', margin: '-4px 0 20px' }}>
                  <div style={fieldLabel}>Delområden</div>
                  <p style={{
                    fontFamily: 'var(--font-body)', fontSize: 13,
                    color: 'rgba(255,255,255,0.72)', lineHeight: 1.65,
                    margin: '8px 0 0',
                  }}>{summaText(resort)}</p>

                  {pistadeDelar(resort).map(d => (
                    <div key={d.namn} style={{ marginTop: 16 }}>
                      <div style={{
                        display: 'flex', justifyContent: 'space-between',
                        alignItems: 'baseline', gap: 12, marginBottom: 6,
                      }}>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: '#f0ece4' }}>
                          {d.namn}
                        </span>
                        <span style={{
                          fontFamily: 'var(--font-body)', fontSize: 13, color: '#D4A574',
                          fontVariantNumeric: 'tabular-nums', flexShrink: 0,
                        }}>
                          {d.pist_km} km
                        </span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${Math.round((d.pist_km / resort.total_pistes_km) * 100)}%`,
                          background: '#D4A574', borderRadius: 3,
                        }} />
                      </div>
                      <div style={{
                        fontFamily: 'var(--font-body)', fontSize: 11,
                        color: 'rgba(255,255,255,0.5)', marginTop: 5,
                      }}>
                        {d.liftar} liftar · {tal(d.topp - d.bas)} m fallhöjd
                      </div>
                    </div>
                  ))}

                  {/* Varför fallhöjden i rutnätet nedan inte är högsta
                      topp minus lägsta bas. Sälen fick 315 m ur den
                      uträkningen, Chamonix 2 807. */}
                  <p style={{
                    fontFamily: 'var(--font-body)', fontSize: 12,
                    color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, margin: '18px 0 0',
                  }}>{spannMening(resort)}</p>
                </div>
              )}

              <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 12 }}>
                <div style={{ width: `${resort.blue_percent}%`, background: '#3b82f6' }} />
                <div style={{ width: `${resort.red_percent}%`, background: '#ef4444' }} />
                <div style={{ width: `${resort.black_percent}%`, background: 'rgba(255,255,255,0.5)' }} />
              </div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                {[
                  { label: 'Blå', pct: resort.blue_percent, color: '#3b82f6' },
                  { label: 'Röd', pct: resort.red_percent, color: '#ef4444' },
                  { label: 'Svart', pct: resort.black_percent, color: 'rgba(255,255,255,0.6)' },
                ].map(t => (
                  <div key={t.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: t.color, flexShrink: 0 }} />
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.61)' }}>{t.label}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: '#f0ece4' }}>{t.pct}%</span>
                  </div>
                ))}
              </div>
              {!forst && pistkortet}
            </div>

            {/* Resort scores */}
            <div style={{ marginBottom: 48 }}>
              <h2 style={sectionTitle}>Vårt omdöme</h2>
              <div style={{ ...card, padding: '20px 24px' }}>
                {starkast.length > 0 && (
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 1.6, margin: '0 0 20px' }}>
                    <span style={{ color: '#D4A574' }}>Starkast:</span> {lista(starkast)}.
                    {svagast.length > 0 && (<><br /><span style={{ color: 'rgba(255,255,255,0.5)' }}>Svagast:</span> {lista(svagast)}.</>)}
                  </p>
                )}
                <div className="omdome-grupper" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px 36px' }}>
                  {omdome.map((g) => (
                    <div key={g.grupp}>
                      <div style={{ ...fieldLabel, marginBottom: 12 }}>{g.grupp}</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {g.rader.map((r) => (
                          <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.61)', minWidth: 96 }}>{r.label}</span>
                            <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                              <div style={{ height: '100%', borderRadius: 2, width: `${(r.value || 0) * 10}%`, background: '#D4A574', opacity: r.value >= 8 ? 1 : 0.55 }} />
                            </div>
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: '#f0ece4', minWidth: 36, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{r.value}/10</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Här stod en mening per poängband ("Måttlig trängsel, mest
                    folk under högsäsong och helger."). Den blev likadan på 47 av
                    50 orter och sade "trängsel" under betyget Gott om plats, så
                    den är struken: docs/copy.md, Framräknade meningar. */}
              </div>
            </div>

            {/* Getting there */}
            <div style={{ marginBottom: 48 }}>
              <h2 style={sectionTitle}>Ta sig dit</h2>
              <div style={{ ...card, padding: '20px 24px', marginBottom: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                  {[
                    // "Flyg till", inte "Närmaste flygplats" — fältet anger porten
                    // hit, den flygplats man faktiskt kan boka sig till från
                    // Sverige. Den geografiskt närmaste saknar ibland trafik.
                    { label: 'Flyg till',          value: resort.nearest_airport },
                    { label: 'Avstånd',            value: `${resort.airport_distance_km} km` },
                    { label: 'Ungefärlig restid',  value: estimatedTransferMins },
                    { label: 'Boendeområde',       value: resort.accommodation_zone },
                  ].map(item => (
                    <div key={item.label}>
                      <div style={fieldLabel}>{item.label}</div>
                      <div style={fieldValue}>{item.value}</div>
                    </div>
                  ))}
                </div>
                {/* I Norden är bilen eller tåget den vanliga vägen, så flygplatsrutan
                    visas bara för orterna i Alperna. */}
                {!arNordisk(resort) && <TreFlygplatser slug={resort.slug} ortnamn={resort.name} />}
                {resort.transport_info && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
                    {/* "Med tåg och flyg" stod över texter som mest handlade
                        om bilen. Sedan migration 029 säger texten hur man
                        reser, och bilens tider står i frågorna längre ner. */}
                    <div style={fieldLabel}>Resan dit</div>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, margin: 0 }}>{resort.transport_info}</p>
                  </div>
                )}
                {taglinjer.length > 0 && (
                  <div style={{ background: 'rgba(212,165,116,0.06)', border: '1px solid rgba(212,165,116,0.16)', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
                    <div style={{ ...fieldLabel, color: '#D4A574' }}>Med tåg</div>
                    {taglinjer.map((linje, i) => (
                      <p key={linje.id} style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, margin: i === 0 ? '4px 0 0' : '10px 0 0' }}>
                        {linjeMeningar(linje).join(' ')}{' '}
                        <a href={linje.kalla} target="_blank" rel="noopener noreferrer" style={{ color: '#D4A574', textDecoration: 'none' }}>{linje.kallnamn} →</a>
                      </p>
                    ))}
                  </div>
                )}
                {/* Nattåget, för orterna i lib/nattaget.js.
                    Uppgiften stod tidigare bara på alpsidorna, som Åre och
                    Sälen länkar till — alltså aldrig på den ortsida resan
                    handlar om. Texten kommer ur lib/nattaget.js så att den
                    inte kan säga "utan byte" om en ort som kräver buss. */}
                {nattag && (
                  <div style={{ background: 'rgba(212,165,116,0.06)', border: '1px solid rgba(212,165,116,0.16)', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
                    <div style={{ ...fieldLabel, color: '#D4A574' }}>Med nattåg från Sverige</div>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, margin: '4px 0 0' }}>
                      {nattag.buss
                        ? `Snälltåget kör Malmö–Österrike ${NATTAG_SASONG}. ${nattag.station
                            ? `Kliv av i ${nattag.station} och ta transferbussen${nattag.hallplats ? `, som stannar vid ${nattag.hallplats}` : ''}.`
                            : `Sista biten går med transferbuss${nattag.hallplats ? ` till hållplatsen vid ${nattag.hallplats}` : ''}.`}`
                        : `Snälltåget kör Malmö–Österrike ${NATTAG_SASONG} och stannar i ${nattag.station}. ${nattag.station === resort.name ? 'Du kliver av mitt i orten utan byte.' : nattag.not || ''} Restiden från Malmö är ${restidText(stationFor(resort.slug)?.restidMin)}.`}
                      {' '}
                      <Link href="/nattaget-till-alperna" style={{ color: '#D4A574', textDecoration: 'none' }}>Tider och orter →</Link>
                    </p>
                  </div>
                )}
                {taSigDit(resort.slug) && (
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, margin: '0 0 14px' }}>
                    <Link href={taSigDit(resort.slug).path} style={{ color: '#D4A574', textDecoration: 'none', fontWeight: 600 }}>Så tar du dig till {resort.name} med {taSigDit(resort.slug).vagar || 'bil, buss, tåg och flyg'} ›</Link>
                  </p>
                )}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.61)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '9px 16px', textDecoration: 'none', letterSpacing: '0.04em' }}>Visa på Google Maps →</a>
                </div>
              </div>
              {/* Resan hit räknas live från läsarens adress: bil, tåg och
                  flyg dörr till dörr på kartan. De fasta restiderna ovan står
                  kvar som ett snabbt hum. */}
              <div id="resan-hit">
                <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 26, letterSpacing: '0.03em', color: '#f0ece4', margin: '26px 0 6px' }}>Resan hit från din dörr</h3>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(255,255,255,0.55)', lineHeight: 1.6, margin: '0 0 14px' }}>
                  Skriv var du bor, så visas resan med bil, tåg och flyg på kartan.
                </p>
                <Reseplanerare ort={{ slug: resort.slug, namn: resort.name, land: resort.country || null, lat: Number(resort.latitude), lng: Number(resort.longitude), portkod: resort.nearest_airport_code || null, ...(prisAttVisa ? { liftkort: { kr: kronorTal(resort.lift_pass_week_eur, valuta, kurser), sasong: VERIFIERADE[resort.slug].sasong }, alder: aldersRegler(resort) } : {}) }} kurser={kurser} boende={bookingDestination} />
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, margin: '14px 0 0' }}>
                  <Link href={`/resa?ort=${resort.slug}&jamfor=${resort.slug}`} style={{ color: '#D4A574', textDecoration: 'none' }}>Jämför resan hit med andra orter på kartan ›</Link>
                </p>
              </div>
            </div>

            {/* Where to stay */}
            <div style={{ marginBottom: 48 }}>
              <h2 style={sectionTitle}>Var du bor</h2>
              <div style={{ ...card, padding: '20px 24px', marginBottom: 10 }}>
                <div style={{ marginBottom: resort.where_to_stay ? 16 : 0 }}>
                  <div style={fieldLabel}>Boendeområde</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500, color: '#f0ece4', marginBottom: resort.where_to_stay ? 16 : 0 }}>{resort.accommodation_zone}</div>
                </div>
                {resort.where_to_stay && (
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.7, margin: 0 }}>{resort.where_to_stay}</p>
                )}
                {/* Orter med en egen sida om var man ska bo, se lib/varbo.js. */}
                {VAR_BO[resort.slug] && (
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.7, margin: '12px 0 0' }}>
                    {VAR_BO[resort.slug].teaser}{' '}
                    <Link href={VAR_BO[resort.slug].path} style={{ color: '#D4A574' }}>Var du ska bo, område för område</Link>.
                  </p>
                )}
              </div>
              {/* Bookings egen logga, oförändrad fil ur deras partnerkit. Reglerna
                  (Brand Standards 2.1): minst 120 px bred, fritt utrymme runt om lika
                  brett som ett "o" — 9,6 % av loggans bredd, alltså 13 px vid 132 px. */}
              {bookingDestination && (
                <Partnerlank sid={`resort-stay-${resort.slug}`} sok={{ destination: bookingDestination }} markning="full" markningStyle={{ margin: '0 0 8px' }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: BOOKING_BLA, borderRadius: 10, padding: '18px 22px', textDecoration: 'none' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 3 }}>Hitta boende nära {resort.name}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>Sök boende på Booking.com →</div>
                  </div>
                  <Image src="/partner/booking-com-vit.png" alt="" width={132} height={22} unoptimized style={{ flexShrink: 0, marginLeft: 20, width: 132, height: 'auto' }} />
                </Partnerlank>
              )}
              {bookingDestination && <SemboVarDuBor slug={resort.slug} namn={resort.name} />}
              {ROLFS_RESOR[resort.slug] && <RolfsResa key={resort.slug} slug={resort.slug} />}
            </div>

            {!forst && liftkortSektion}

            {/* ── Vanliga frågor ──
                Direkt efter priserna, eftersom prisfrågan är den som söks
                mest. Utfällda och inte hopfällda: svaret är det besökaren
                kom för, och en fråga man måste klicka på för att läsa
                svaret är en omväg. */}
            {fragor.length > 0 && (
              <div id="vanliga-fragor" style={{ marginBottom: 48, scrollMarginTop: 90 }}>
                <h2 style={sectionTitle}>Vanliga frågor om {resort.name}</h2>
                <div style={{ ...card, padding: '0 24px' }}>
                  {fragor.map((f, i) => (
                    <div key={f.fraga} style={{ padding: '20px 0', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.06)' }}>
                      <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: '#f0ece4', lineHeight: 1.4, margin: '0 0 8px' }}>
                        {f.fraga}
                      </h3>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'rgba(255,255,255,0.62)', lineHeight: 1.7, margin: 0 }}>
                        {f.svar}
                        {f.lank?.extern ? <>{' '}<a href={f.lank.href} target="_blank" rel="noopener noreferrer" style={{ color: '#D4A574', textDecoration: 'none' }}>{f.lank.text}</a></> : null}
                        {f.lank && !f.lank.extern ? <>{' '}<Link href={f.lank.href} style={{ color: '#D4A574', textDecoration: 'none' }}>{f.lank.text}</Link></> : null}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Jämförelser ──
                Ortsidan var en återvändsgränd: ingen väg härifrån till
                någon annan ort, trots att sajtens namn lovar jämförelse.
                Länkarna bär talen så att de säger något oklickade. */}
            <div>
              <h2 style={sectionTitle}>{resort.name} mot andra orter</h2>

              {alpsida && (
                <Link href={alpsida} style={{
                  display: 'block', ...card, padding: '16px 18px', marginBottom: 16,
                  textDecoration: 'none', borderColor: 'rgba(212,165,116,0.22)',
                }}>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, fontWeight: 600, color: '#D4A574' }}>
                    {resort.name} eller Alperna? →
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'rgba(255,255,255,0.62)', marginTop: 5, lineHeight: 1.6 }}>
                    Storlek, pris i kronor och hur lång resan är — inklusive alporterna du når med nattåg.
                  </div>
                </Link>
              )}

              {/* Fem orter ingår inte i något kuraterat par — Courchevel,
                  Méribel, Verbier, Saas-Fee och Grandvalira. De skulle
                  annars förbli exakt den återvändsgränd blocket finns för
                  att laga. Väljaren tar vilka två orter som helst, så det
                  finns någonstans att skicka dem. */}
              {jamforGrupper.length === 0 && (
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.61)', lineHeight: 1.7, margin: '0 0 14px' }}>
                  Vi har ingen färdig jämförelse för {resort.name} ännu, men du
                  kan ställa orten mot vilken som helst av de andra.
                </p>
              )}

              {jamforGrupper.map((grupp) => (
                  <div key={grupp.rubrik} style={{ marginBottom: 20 }}>
                    {jamforGrupper.length > 1 && (
                      <div style={{ ...fieldLabel, marginBottom: 10 }}>{grupp.rubrik}</div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
                      {grupp.par.map(({ par, annan }) => (
                        <Link key={par} href={`/jamfor/${par}`} style={{ ...card, padding: '12px 14px', textDecoration: 'none', display: 'block' }}>
                          <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 500, color: '#f0ece4' }}>
                            <span style={{ color: 'rgba(255,255,255,0.54)' }}>mot</span> {annan.name}
                          </div>
                          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 5 }}>
                            {annan.total_pistes_km} km pist
                            {' · '}{tal(fallhojdFor(annan))} m fallhöjd
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              <Link href="/jamfor" style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: '#D4A574', textDecoration: 'none', letterSpacing: '0.04em' }}>Välj vilka två orter du vill →</Link>
            </div>

            {/* ── Liknande orter ──
                Länkar till andra ORTSIDOR, inte till jämförelser. Blocket
                ovan pekar på /jamfor-sidor; den här kanten saknades helt.
                Fem orter — Courchevel, Méribel, Verbier, Saas-Fee och
                Grandvalira — ingår inte i något par och hade därför en enda
                inlänk från hela sajten, startsidan. Nu har varje ortsida sex
                inlänkar till på köpet. Se naraOrter i lib/jamfor.js. */}
            <div style={{ marginTop: 40 }}>
              <h2 style={sectionTitle}>Liknande orter</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
                {nara.map((annan) => (
                  <Link key={annan.slug} href={`/resort/${annan.slug}`} style={{ ...card, padding: '12px 14px', textDecoration: 'none', display: 'block' }}>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 500, color: '#f0ece4' }}>
                      {annan.name}
                    </div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 5 }}>
                      {land(annan.country)} · {annan.total_pistes_km} km pist
                    </div>
                  </Link>
                ))}
              </div>
            </div>

          </div>

          {/* ── Right column — sticky sidebar (desktop only) ── */}
          <div className="resort-sidebar">
            <ResanHitRuta namn={resort.name} kompakt />
            {PLANERAREN_SYNLIG && (
              <div style={{ background: 'rgba(212,165,116,0.07)', border: '1px solid rgba(212,165,116,0.2)', borderRadius: 12, padding: '22px', marginBottom: 12 }}>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500, color: '#D4A574', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>Redo att åka?</p>
                <p style={{ fontFamily: 'var(--font-heading)', fontSize: 20, color: '#f0ece4', letterSpacing: '0.03em', marginBottom: 8 }}>{resort.name}</p>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.57)', lineHeight: 1.6, marginBottom: 18 }}>Använd reseplaneraren för att se hur orten står sig mot din nivå, budget och månad.</p>
                <Link href="/plan" style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#121110', background: '#D4A574', borderRadius: 6, padding: '14px 24px', textDecoration: 'none' }}>Planera resan →</Link>
              </div>
            )}
            {bookingDestination && (
              <Partnerlank sid={`resort-sidebar-${resort.slug}`} sok={{ destination: bookingDestination }} markningStyle={{ marginBottom: 8, textAlign: 'center' }} style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: '#fff', background: BOOKING_BLA, borderRadius: 6, padding: '12px 24px', textDecoration: 'none', marginBottom: 12, letterSpacing: '0.04em' }}>Hitta boende på Booking.com →</Partnerlank>
            )}
            {resort.resort_url && (
              <a href={resort.resort_url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.61)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '12px 24px', textDecoration: 'none', marginBottom: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Ortens officiella webbplats →</a>
            )}
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.61)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '12px 24px', textDecoration: 'none', marginBottom: 16, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Visa på Google Maps →</a>
            <div style={{ ...card, padding: '20px' }}>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 14 }}>I korthet</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Lägsta',         value: `${tal(resort.altitude_base)} m` },
                  { label: 'Högsta',         value: `${tal(resort.altitude_top)} m` },
                  { label: 'Fallhöjd',       value: `${tal(verticalDrop)} m` },
                  { label: 'Pist totalt',    value: `${resort.total_pistes_km} km` },
                  { label: 'Antal liftar',   value: resort.total_lifts },
                  { label: 'Liftkapacitet',  value: resort.lift_capacity_per_hour ? `${resort.lift_capacity_per_hour.toLocaleString('sv-SE')} personer/tim` : '—' },
                  // Raderna faller bort helt när priset inte är hämtat, av
                  // samma skäl som i hjältebilden: ett streck läses som
                  // "vi vet inte" i en lista där allt annat står ifyllt.
                  ...(dagskort ? [{ label: 'Dagskort', value: dagskort.kr }] : []),
                  ...(veckokort ? [{ label: 'Sex dagar', value: veckokort.kr }] : []),
                  // "Snöfall i snitt" läste avg_snowfall_cm — se kommentaren
                  // under Snö och förhållanden om varför fältet inte visas.
                  { label: 'Konstsnö',       value: Number.isFinite(resort.snowmaking_coverage_pct) ? `${resort.snowmaking_coverage_pct} %` : '—' },
                  { label: 'Flyg till',      value: resort.nearest_airport },
                  { label: 'Restid',         value: estimatedTransferMins },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: 8 }}>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.52)' }}>{row.label}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: '#f0ece4' }}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

      <SiteFooter />

    </div>
  )
}

// Ruta högt upp på ortsidan som hoppar ner till reseplaneraren.
function ResanHitRuta({ namn, kompakt = false }) {
  return (
    <a href="#resan-hit" className="resort-resan-knapp" style={{ display: 'block', background: 'rgba(212,165,116,0.07)', border: '1px solid rgba(212,165,116,0.2)', borderRadius: 12, padding: kompakt ? '14px 18px' : '18px 22px', marginBottom: 12, textDecoration: 'none' }}>
      <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500, color: '#D4A574', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 4 }}>Resan hit</span>
      <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: kompakt ? 18 : 20, color: '#f0ece4', letterSpacing: '0.03em', marginBottom: kompakt ? 2 : 6 }}>Från din dörr till {namn}</span>
      {kompakt
        ? <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 12.5, color: '#D4A574', fontWeight: 600 }}>Bil, tåg och flyg ›</span>
        : <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'rgba(255,255,255,0.6)', lineHeight: 1.55 }}>Bil, tåg och flyg med restid och kostnad. <span style={{ color: '#D4A574', fontWeight: 600, whiteSpace: 'nowrap' }}>Räkna ut resan ›</span></span>}
    </a>
  )
}
