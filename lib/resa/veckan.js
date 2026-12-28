import { kostnad, ditOchHem } from './kostnad'
import { ALDERSLIFTKORT, barnensLiftkort } from './aldersliftkort'
import { SKIDHYRA } from './skidhyra'
import { kronorTal } from '../pris'
import { heltal, dagarSenare } from './resvag'

/**
 * Hela veckan för sällskapet, räknad på ett ställe: resan dit och hem,
 * liftkorten och skidhyran. Svaret överst, bokningslistan och rutan Vad
 * kostar resan läser alla härifrån, så att samma belopp står överallt
 * (styrelsen 2026-12-03: "en lista med kostnader styr allt").
 *
 * Delarna följer resans ordning och blir stegen i bokningslistan:
 * hemma (vägen till flygplatsen), flyg, vidare (flygplatsen till orten),
 * bil, tag, liftkort, hyra. Varje del har lag/hog för hela sällskapet,
 * dit och hem tillsammans, och de saker som saknar pris (`saknas`).
 *
 * @param resa      resan åt det håll som räknas (oftast dit)
 * @param andra     resan åt andra hållet när den är uträknad, annars null
 * @param hemat     true när `resa` är hemresan
 * @param personer  { vuxna, barn, alder, seniorer, unga, egnaSkidor }
 * @param ort       { slug, land, liftkort: { kr, sasong }, alder? } (alder = aldersRegler)
 * @param natter    nätter på orten (liftkortets dagar, högst sex)
 * @param bil       { forbrukning, literpris, bilar }
 * @param turRetur  { pris, fran, till } per vuxen, eller null
 * @param boende    typpris() för hela vistelsen (lib/resa/boendepris.js), eller null
 */
export function veckan({ resa, andra = null, hemat = false, personer, ort, natter = 7, bil = {}, kurser, turRetur = null, boende = null }) {
  const { vuxna = 1, barn = 0, alder = null, seniorer = 0, unga = false, egnaSkidor = true } = personer || {}
  const antal = Math.max(1, vuxna + barn)
  const slug = ort?.slug
  const p = { vuxna, barn, land: ort?.land, slug, egnaSkidor, unga }
  const k = kostnad(resa, { ...p, hemat }, bil, kurser)
  const andraK = andra && !andra.saknas ? kostnad(andra, { ...p, hemat: !hemat }, bil, kurser) : null
  const t = ditOchHem(k, andraK, resa.satt === 'bil')
  const arBil = resa.satt === 'bil'

  // Varje rad och varje spann hamnar i en del. Utan resan hem räknas
  // resan dit två gånger, som ditOchHem gör; bilens vinjett en gång.
  const delar = {}
  const del = (id) => (delar[id] ||= { id, lag: 0, hog: 0, saknas: [], uppskattad: false })
  const lagg = (kk, ggr) => {
    for (const r of kk.rader) {
      const d = del(kategori(r.namn, resa.satt))
      const kr = r.engang && arBil ? r.kr : r.kr * ggr
      d.lag += kr; d.hog += kr
    }
    for (const s of kk.spann) {
      const d = del(kategori(s.namn, resa.satt))
      d.lag += s.lag * ggr; d.hog += s.hog * ggr; d.uppskattad = true
    }
    for (const o of kk.ovrigt) {
      const d = del(kategoriOvrigt(o, resa.satt))
      const text = o.replace(/\s*\(.*?\)\s*$/, '')
      if (!d.saknas.includes(text)) d.saknas.push(text)
    }
  }
  const andraOk = t.andraOk
  lagg(k, andraOk ? 1 : 2)
  if (andraOk) {
    // Vinjetten är redan räknad en gång från resan dit.
    lagg({ ...andraK, rader: andraK.rader.filter((r) => !(r.engang && arBil && k.rader.some((x) => x.engang && x.namn === r.namn))) }, 1)
  }

  // En biljett tur och retur ersätter två enkelbiljetter när den är billigare.
  let medTr = null
  if (resa.satt === 'flyg' && turRetur && Number.isFinite(turRetur.pris) && delar.flyg) {
    const enkla = [k, andraOk ? andraK : k].reduce((s, x) => s + x.rader.filter((r) => /^Flyget/.test(r.namn)).reduce((a, r) => a + r.kr, 0), 0)
    const tr = turRetur.pris * antal
    if (enkla > 0 && tr < enkla) {
      delar.flyg.lag += tr - enkla
      delar.flyg.hog += tr - enkla
      medTr = { pris: turRetur.pris, fran: turRetur.fran, till: turRetur.till, lank: turRetur.lank }
    }
  }

  // Liftkort för resans skiddagar, högst sex.
  const dagar = Math.max(1, Math.min(6, natter || 6, skiddagar(hemat ? andra : resa, hemat ? resa : andra)))
  const regler = ort?.alder || ALDERSLIFTKORT[slug]
  let lift = null
  if (ort?.liftkort) {
    const seniorKr = regler?.senior?.pris ? kronorTal(regler.senior.pris, regler.valuta, kurser) : null
    // Formuläret frågar efter 65 år och äldre; orter med en högre gräns räknas utan seniorpris.
    const sen = seniorKr && (regler.senior.fran || 65) <= 65 ? Math.min(seniorer, vuxna) : 0
    const vuxenKort = Math.round(((ort.liftkort.kr * (vuxna - sen) + (seniorKr || 0) * sen) * dagar) / 6)
    const bk = barn && alder ? barnensLiftkort(slug, alder, (b, v) => kronorTal(b, v, kurser), regler) : null
    const barnKort = bk ? Math.round((bk.kr * dagar) / 6) : null
    const okanda = bk?.okanda?.length ? bk.okanda : null
    const gratisAr = regler?.gratis && alder ? alder.filter((x) => x < regler.gratis) : []
    const d = del('liftkort')
    d.lag = d.hog = vuxenKort + (barnKort || 0)
    if (barn && barnKort == null) d.saknas.push(alder ? 'barnens liftkort (pris hos orten)' : 'barnens liftkort (välj barnens ålder)')
    else if (okanda) d.saknas.push(`liftkort för ${okanda.length === 1 ? 'barnet' : 'barnen'} som är ${okanda.join(' och ')} år (pris hos orten)`)
    lift = { dagar, vuxenKort, barnKort, okanda, gratisAr, sen, seniorKr, regler, sasong: ort.liftkort.sasong }
  }
  const hyr = !egnaSkidor && SKIDHYRA[slug] ? SKIDHYRA[slug] : null
  if (hyr) {
    const d = del('hyra')
    d.lag = d.hog = Math.round((hyr.kr * vuxna * dagar) / 6)
    d.uppskattad = true
  }

  // Boendet är alltid ett ungefärligt pris: vad en vanlig stuga eller
  // lägenhet brukar kosta den veckan, inte ett visst boende.
  if (boende && boende.hog > 0) {
    const d = del('boende')
    d.lag = boende.lag; d.hog = boende.hog; d.uppskattad = true
    d.natter = boende.natter; d.checkin = boende.checkin; d.info = boende
  }

  const ORDNING = ['hemma', 'flyg', 'vidare', 'bil', 'tag', 'boende', 'liftkort', 'hyra']
  const lista = ORDNING.filter((id) => delar[id]).map((id) => delar[id])
  const resaDelar = lista.filter((d) => !['boende', 'liftkort', 'hyra'].includes(d.id))
  const resaLag = resaDelar.reduce((s, d) => s + d.lag, 0)
  const resaHog = resaDelar.reduce((s, d) => s + d.hog, 0)
  const lag = lista.reduce((s, d) => s + d.lag, 0)
  const hog = lista.reduce((s, d) => s + d.hog, 0)
  return {
    antal, vuxna, barn, delar: lista, lag, hog,
    resa: { lag: t.saknas ? 0 : resaLag, hog: t.saknas ? 0 : resaHog, saknas: t.saknas, gissadHem: t.gissadHem, andraOk },
    medTr, lift, hyr, k, andraK,
    saknas: lista.flatMap((d) => d.saknas),
  }
}

/**
 * Dagarna man hinner åka: hela dagar på orten, ankomstdagen om man är framme
 * före 12 och hemresedagen om man åker efter 15. Infinity när hemresan inte
 * är uträknad, så att nätterna avgör.
 */
export function skiddagar(dit, hem) {
  if (!dit?.slut || !hem?.start || hem.saknas) return Infinity
  const timme = (ms) => Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(ms)))
  return dagarSenare(dit.slut, hem.start) - 1 + (timme(dit.slut) < 12 ? 1 : 0) + (timme(hem.start) >= 15 ? 1 : 0)
}

/** Delen en kostnadsrad hör till, efter radens namn i kostnad(). */
export function kategori(namn, satt) {
  if (satt === 'bil') return 'bil'
  if (satt === 'tag') return 'tag'
  if (/^(Flyget|Skidbagage)/.test(namn)) return 'flyg'
  if (/^(Tåget|Flygbussen) (till|hem från) flygplatsen/.test(namn)) return 'hemma'
  return 'vidare'
}

/** Delen en sak utan pris hör till. */
export function kategoriOvrigt(text, satt) {
  if (satt === 'bil') return 'bil'
  if (satt === 'tag') return 'tag'
  if (/^parkeringen|flygplatsen hemma|hem från flygplatsen/.test(text)) return 'hemma'
  if (/^(flyget|skidbagage|incheckat bagage|en resväska)/.test(text)) return 'flyg'
  return 'vidare'
}

const tio = (x) => heltal(Math.round(x / 10) * 10)

/** Ett belopp eller ett spann: "ca 11 700" eller "11 400–12 100". */
export function ca(lag, hog, del = 1) {
  return Math.round(lag / del / 10) === Math.round(hog / del / 10) ? `ca ${tio(lag / del)}` : `${tio(lag / del)}–${tio(hog / del)}`
}

/** Ett belopp utan "ca", för ett säkert pris. */
export function exakt(kr, del = 1) {
  return heltal(Math.round(kr / del))
}
