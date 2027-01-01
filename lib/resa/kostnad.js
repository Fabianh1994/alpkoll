import { kravLangsVagen } from './lander'
import { heltal } from './resvag'
import { transferPris } from './transferpris'
import { flygbussen, prisetGaller } from './flygplatsvag'
import { TILL_ORTEN, FRAN_FLYGPLATSEN, TILL_FLYGPLATSEN, galler } from './kollektivpris'

/**
 * Vad resan kostar för hela sällskapet, uppdelat i delar.
 *
 * Bara delar med känt belopp räknas in: bränslet (sträckan från Google
 * gånger förbrukning och literpris, som läsaren kan ändra), broar och
 * vinjetter med källa i lib/resa/lander.js, flyget gånger antal resenärer
 * och skidbagaget för de flygbolag vi har kontrollerat. Resten nämns som
 * "tillkommer" utan belopp, hellre än en gissning.
 */

export const STANDARD_FORBRUKNING = 0.7 // liter per mil
export const STANDARD_LITERPRIS = 18 // kr, ett antagande som läsaren kan ändra

/**
 * Skidbagage per flygbolag och riktning, kontrollerat 25 november 2026.
 * Uppdateras varje höst.
 */
export const SKIDBAGAGE = {
  SK: { text: 'Skidväskan räknas som ett incheckat kolli, upp till 23 kg. Den billigaste biljetten har inget incheckat bagage, och då kostar kollit extra.', kort: 'incheckat bagage för skidväskan om biljetten saknar det (hos SAS räknas den som ett vanligt kolli, upp till 23 kg)', eur: 0, kalla: 'https://www.flysas.com/en/travel-info/baggage/sports-equipment' },
  DY: { text: '40–45 € per riktning om den bokas online, dyrare på flygplatsen. Platserna är begränsade, så boka den direkt.', eur: 45, kalla: 'https://www.norwegian.com/en/travel-info/baggage/sports-equipment/' },
  D8: { text: '40–45 € per riktning om den bokas online, dyrare på flygplatsen. Platserna är begränsade, så boka den direkt.', eur: 45, kalla: 'https://www.norwegian.com/en/travel-info/baggage/sports-equipment/' },
}

const kr = (belopp, kurser) => {
  if (!belopp) return null
  if (Number.isFinite(belopp.sek)) return belopp.sek
  if (Number.isFinite(belopp.eur) && kurser?.SEK) return belopp.eur * kurser.SEK
  if (Number.isFinite(belopp.chf) && kurser?.SEK && kurser?.CHF) return (belopp.chf / kurser.CHF) * kurser.SEK
  return null
}

/**
 * @param resa      den valda resan (bil, tag eller flyg)
 * @param personer  { vuxna, barn }
 * @param bil       { forbrukning, literpris, bilar }; bilar är antalet bilar
 *                  sällskapet kör, förvalt en bil per fem resenärer
 * @param kurser    { SEK, CHF } mot euro, från lib/valuta.js
 * @returns { rader: [{ namn, kr, not, kalla }], summa, perPerson, ovrigt: [text], krav: [...] }
 */
/** En bil tar fem personer, men knappt fem med skidor och packning för en vecka. */
export const bilarFor = (antal) => Math.max(1, Math.ceil(antal / 5))

export function kostnad(resa, personer, bil, kurser) {
  const antal = Math.max(1, (personer?.vuxna || 0) + (personer?.barn || 0))
  const bilar = resa.satt === 'bil' ? Math.max(1, Math.min(antal, bil?.bilar || bilarFor(antal))) : 1
  const ggr = bilar > 1 ? ` × ${bilar} bilar` : ''
  const rader = []
  const ovrigt = []
  // Ungefärliga spann för tåg och buss (lib/resa/kollektivpris.js), för hela
  // sällskapet. De räknas inte in i summan, som bara har säkra belopp.
  const spann = []
  // Hemmet är där resan börjar, eller slutar på vägen hem.
  // Bil- och tågresor bär inte riktningen själva; den kommer då med personer.
  const hemat = resa.hemat ?? !!personer?.hemat
  const hemPunkt = hemat ? resa.etapper?.at(-1)?.till : resa.etapper?.[0]?.fran
  let ofullstandig = false
  const lagg = (namn, p, not) => spann.push({ namn, lag: p.lag * antal, hog: p.hog * antal, not: `${p.text}. Ca ${p.lag === p.hog ? heltal(p.lag) : `${heltal(p.lag)}–${heltal(p.hog)}`} kr per person${not || ''}, vuxenpris`, kalla: p.kalla })
  let krav = []

  if (resa.satt === 'bil') {
    const e = resa.etapper.find((x) => x.typ === 'bil')
    const mil = (resa.km || 0) / 10
    const forbrukning = bil?.forbrukning ?? STANDARD_FORBRUKNING
    const literpris = bil?.literpris ?? STANDARD_LITERPRIS
    rader.push({
      namn: 'Bränsle',
      not: `${String(Math.round(mil * 10) / 10).replace('.', ',')} mil × ${String(forbrukning).replace('.', ',')} l/mil × ${String(literpris).replace('.', ',')} kr/l${ggr}`,
      kr: mil * forbrukning * literpris * bilar,
    })
    krav = kravLangsVagen(e?.path, resa.start).poster
    for (const k of krav) {
      const belopp = kr(k.belopp, kurser)
      if (belopp != null) rader.push({ namn: k.rubrik.replace(/ i .*$/, ''), kr: belopp * bilar, not: bilar > 1 ? `${bilar} bilar` : undefined, kalla: k.kalla, engang: /^Vinjett/.test(k.rubrik) })
      else if (/Färjan|Storebælt/.test(k.rubrik)) ovrigt.push(`${k.rubrik.replace(/^Färjan/, 'färjan')} (pris hos bolaget)`)
    }
    const natter = resa.pauser?.filter((p) => p.natt && !p.egen).length || 0
    if (natter) ovrigt.push(natter === 1 ? 'hotellet för natten på vägen' : `hotellen för ${natter} nätter på vägen`)
    if (personer?.land === 'Norway') ovrigt.push('vägavgifterna i Norge (AutoPASS, fakturan kommer hem i efterhand)')
  }

  if (resa.satt === 'flyg') {
    const f = resa.flyget
    const flyg = resa.etapper.find((x) => x.typ === 'flyg')
    if (!Number.isFinite(f?.pris)) {
      ofullstandig = true
      ovrigt.push('flyget (priset står hos flygbolaget)')
    } else {
      rader.push({ namn: `Flyget, ${antal} ${antal === 1 ? 'person' : 'personer'}`, kr: f.pris * antal, not: `från ${heltal(Math.round(f.pris))} kr per person (vuxenpris, barn kan vara billigare), enkel väg${flyg?.vaska === 'reported_included' ? ', med en incheckad väska' : flyg?.vaska === 'estimated' ? ', med uppskattad väskavgift' : ''}` })
    }
    const bagage = SKIDBAGAGE[flyg?.bolagKod]
    // Priset har redan en incheckad väska per person. Hos bolag där
    // skidväskan räknas som vanligt bagage (eur 0) kostar den inget mer.
    const medVaska = ['reported_included', 'estimated'].includes(flyg?.vaska)
    if (personer?.egnaSkidor === false) {
      // Sällskapet hyr skidor på plats: ingen skidväska.
    } else if (medVaska && bagage && !bagage.eur) {
      ovrigt.push('en resväska till om skidväskan tar er incheckade väska')
    } else if (bagage) {
      const styck = kr({ eur: bagage.eur }, kurser)
      if (styck) rader.push({ namn: `Skidbagage, ${antal} st om alla har egna skidor`, kr: styck * antal, not: bagage.text, kalla: bagage.kalla })
      else ovrigt.push(bagage.kort || `skidbagage: ${bagage.text}`)
    } else {
      ovrigt.push('skidbagage (avgiften står hos flygbolaget)')
    }
    // Vägen mellan hemmet och flygplatsen här hemma kostar också.
    // Parkeringen räknas en gång, på resan dit.
    const iFlyg = resa.etapper.findIndex((x) => x.typ === 'flyg')
    const hemmaSidan = hemat ? resa.etapper.slice(iFlyg + 1) : resa.etapper.slice(0, iFlyg)
    if (hemmaSidan.some((x) => x.typ === 'bil')) {
      ovrigt.push(hemat ? 'parkeringen vid flygplatsen hemma (räknad på resan dit)' : 'parkeringen vid flygplatsen hemma, för hela resan')
    } else if (hemmaSidan.some((x) => ['tag', 'buss', 'annat'].includes(x.typ))) {
      const hemmaKod = hemat ? flyg?.till?.kod : flyg?.fran?.kod
      // Tunnelbana eller spårvagn till en flygbuss är inte tåget till flygplatsen.
      const tagHemma = hemmaSidan.some((x) => x.typ === 'tag' && !x.slag)
      const buss = hemmaKod === 'ARN' && !!flygbussen({ etapper: hemmaSidan })
      const vad = buss ? 'Flygbussen' : 'Tåget'
      if ((tagHemma || buss) && galler(TILL_FLYGPLATSEN[hemmaKod], hemPunkt)) lagg(hemat ? `${vad} hem från flygplatsen` : `${vad} till flygplatsen`, TILL_FLYGPLATSEN[hemmaKod])
      else ovrigt.push(hemat ? 'tåg eller buss hem från flygplatsen' : 'tåg eller buss till flygplatsen hemma')
    }
    // Egen taxi med Kiwitaxis publicerade lägsta pris, en bil per fyra.
    const ortKod = hemat ? flyg?.fran?.kod : flyg?.till?.kod
    // Kiwitaxis pris gäller rutten mellan flygplatsen och orten, åt båda hållen.
    const tp = resa.vidare?.valt !== 'kollektivt' && personer?.slug ? transferPris(personer.slug, ortKod, kurser) : null
    // Räknar läsaren med delad transfer (30 eller 60 minuter extra) och
    // bolaget har ett pris per person för den, gäller det priset.
    const delad = tp?.deladPris && [30, 60].includes(resa.vidare?.taxiExtra)
    if (delad) {
      lagg(`Delad transfer ${hemat ? 'till' : 'från'} flygplatsen`, { ...tp.deladPris, kalla: tp.url })
    } else if (tp?.kr) {
      const taxi = Math.ceil(antal / (tp.platser || 4))
      rader.push({ namn: `Egen taxi ${hemat ? 'till' : 'från'} flygplatsen${taxi > 1 ? `, ${taxi} bilar` : ''}`, kr: tp.kr * taxi, not: `från ${heltal(tp.kr)} kr per bil${tp.platser && tp.platser !== 4 ? ` för upp till ${tp.platser} personer` : ''} hos ${tp.bolag || 'Kiwitaxi'}, deras lägsta pris; ${tp.delad || 'delad transfer är billigare'}`, kalla: tp.url })
    } else if (resa.vidare?.valt === 'kollektivt' && FRAN_FLYGPLATSEN[`${personer?.slug}:${ortKod}`] && prisetGaller(FRAN_FLYGPLATSEN[`${personer.slug}:${ortKod}`], hemat ? resa.etapper.slice(0, iFlyg) : resa.etapper.slice(iFlyg + 1))) {
      const p = FRAN_FLYGPLATSEN[`${personer.slug}:${ortKod}`]
      // Texten är skriven för resan dit; hemåt går tåget till flygplatsen.
      lagg(hemat ? 'Tåg eller buss till flygplatsen' : 'Tåg eller buss från flygplatsen', hemat ? { ...p, text: p.text.replace(/^(Tåg|Buss|Tåg eller buss) från /, '$1 till ') } : p)
    } else {
      ovrigt.push(resa.vidare?.valt === 'kollektivt' ? (hemat ? 'tåg eller buss till flygplatsen' : 'tåg eller buss från flygplatsen') : (hemat ? 'transfer till flygplatsen' : 'transfer från flygplatsen'))
    }
  }

  if (resa.satt === 'tag') {
    const p = TILL_ORTEN[personer?.slug]
    const ak = new Set(resa.etapper.filter((x) => (x.typ === 'tag' || x.typ === 'buss') && !x.slag).map((x) => x.typ))
    const namn = ak.size === 1 ? (ak.has('tag') ? 'Tåget' : 'Bussen') : 'Tåg och buss'
    const b = p?.barn ? Math.min(personer?.barn || 0, antal - 1) : 0
    const u = personer?.unga && p?.unga ? p.unga : null
    if (galler(p, hemPunkt) && (b || u)) {
      // Barn och unga under 26 räknas med bolagens rabatter i stället för vuxenpris.
      const v = antal - b
      const [vl, vh] = u ? [p.lag * u.lag, p.hog * u.hog] : [p.lag, p.hog]
      const delar = [p.text + '.', `Ca ${heltal(Math.round(vl / 10) * 10)}–${heltal(Math.round(vh / 10) * 10)} kr per ${u ? 'person under 26' : 'vuxen'} från ${p.fran}.`, u ? `${u.text}.` : '', b ? `${p.barn.text}.` : '']
      spann.push({ namn, lag: vl * v + p.lag * (b ? p.barn.lag : 0) * b, hog: vh * v + p.hog * (b ? p.barn.hog : 0) * b, not: delar.filter(Boolean).join(' ').replace(/\.$/, ''), kalla: p.kalla })
    } else if (galler(p, hemPunkt)) lagg(namn, p, ` från ${p.fran}`)
    else ovrigt.push('biljetterna (priset står hos tåg- och bussbolagen)')
  }

  const summa = rader.reduce((s, r) => s + (r.kr || 0), 0)
  const spannLag = spann.reduce((s, r) => s + r.lag, 0)
  const spannHog = spann.reduce((s, r) => s + r.hog, 0)
  // Vinjetter köps en gång och gäller hela resan; resten betalas åt båda håll.
  const engang = rader.filter((r) => r.engang).reduce((a, r) => a + r.kr, 0)
  return { rader, summa, perPerson: summa / antal, antal, bilar, ovrigt, krav, spann, spannLag, spannHog, ofullstandig, engang }
}

/**
 * Resan dit och hem för hela sällskapet. `k` är kostnaden åt det håll som
 * visas och `andraK` åt det andra hållet när den är uträknad; annars räknas
 * samma resa en gång till. Bilens vinjett räknas en gång.
 * @returns { lag, hog, andraOk, saknas, gissadHem }
 */
export function ditOchHem(k, andraK, bil) {
  const andraOk = !!andraK && !andraK.ofullstandig && andraK.summa + andraK.spannHog > 0
  const saknas = !!(k.ofullstandig || (andraK && andraK.ofullstandig))
  const bas = k.summa > 0 ? Math.round(k.summa + (bil
    ? (andraOk ? andraK.summa - Math.min(k.engang || 0, andraK.engang || 0) : k.summa - (k.engang || 0))
    : andraOk ? andraK.summa : k.summa)) : 0
  const lag = saknas ? 0 : bas + k.spannLag + (andraOk ? andraK.spannLag : k.spannLag)
  const hog = saknas ? 0 : bas + k.spannHog + (andraOk ? andraK.spannHog : k.spannHog)
  return { lag, hog, andraOk, saknas, gissadHem: !bil && !andraOk }
}
