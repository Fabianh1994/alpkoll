import { kanTas } from './val'
import { langd } from './resvag'

/**
 * Vilket färdsätt planeraren föreslår, och varför, i vanlig svenska.
 *
 * Människor vill ha ett råd, inte tre lika stora kort (granskningen
 * 2026-12-03). Rådet utgår från sällskapet:
 * - Utan bil föreslås aldrig bilen.
 * - En resa som tar mer än dubbelt så lång tid som den snabbaste, och mer
 *   än tolv timmar, är inte ett rimligt val. Den blir en liten rad.
 * - Bland de rimliga väljs den billigaste som inte tar mycket längre tid
 *   än den snabbaste (tre timmar, eller 30 procent på långa resor). Bilen
 *   får ta upp till sex timmar längre om den sparar minst 500 kr i timmen.
 *   Saknas priset väljs den snabbaste.
 * - "Snabbast" och "billigast" skrivs bara när det är sant, och nackdelen
 *   med valet står med.
 *
 * Bilens tid räknas som körtiden med pauser, utan natten på vägen: sex
 * kompisar som turas om att köra räknar inte hotellnatten som restid.
 *
 * @param resor   { bil, tag, flyg } resorna dit
 * @param pris    { bil, tag, flyg } -> { lag, hog } för hela sällskapet, dit
 *                och hem, eller null när priset saknas
 * @param harBil  false när sällskapet inte har bil
 * @param antal   antal resenärer
 * @returns { satt, varfor, orimliga: [{ satt, min }], billigare, snabbare }
 */
export function radet(resor, pris, { harBil = true, antal = 1 } = {}) {
  const SATT = ['bil', 'tag', 'flyg']
  const tid = (s) => {
    const r = resor[s]
    if (s === 'bil') return (r.korMin || r.min) + (r.pausMin && !(r.pauser || []).some((x) => x.natt) ? r.pausMin : Math.round((r.korMin || r.min) * 0.15))
    return r.min
  }
  const mojliga = SATT.filter((s) => kanTas(resor[s]) && (s !== 'bil' || harBil))
  if (!mojliga.length) return null
  const snabbast = Math.min(...mojliga.map(tid))
  const rimlig = (s) => !(tid(s) > snabbast * 2 && tid(s) > 12 * 60)
  const rimliga = mojliga.filter(rimlig)
  const orimliga = mojliga.filter((s) => !rimlig(s)).map((s) => ({ satt: s, min: tid(s), dorr: resor[s].min, natt: s === 'bil' && (resor[s].pauser || []).some((x) => x.natt), byten: resor[s].byten || 0 }))
  const mitt = (s) => (pris[s] ? (pris[s].lag + pris[s].hog) / 2 : null)
  const marginal = Math.max(180, snabbast * 0.3)
  // Har sällskapet bil och sparar minst 500 kr per extra timme (hela sällskapet), och tar
  // bilen högst sex timmar längre, är bilen också ett rimligt val: den som har bil kör
  // hellre än flyger med skidorna (testarna 2026-12-08, Trysil och Hemsedal).
  const bilVard = (s) => s === 'bil' && pris.bil && rimliga.some((x) => x !== 'bil' && pris[x] && tid('bil') - tid(x) <= 360
    && mitt(x) - mitt('bil') >= (500 * Math.max(0, tid('bil') - tid(x))) / 60)
  const nara = rimliga.filter((s) => tid(s) <= snabbast + marginal || bilVard(s))
  const medPris = nara.filter((s) => mitt(s) != null)
  const snabbSatt = rimliga.reduce((a, s) => (tid(s) < tid(a) ? s : a))
  // Den billigaste bland de som är nästan lika snabba; annars den snabbaste.
  const satt = medPris.length ? medPris.reduce((a, s) => (mitt(s) < mitt(a) ? s : a)) : snabbSatt

  // Jämförelsen med de andra rimliga, för en ärlig mening om varför.
  const andra = rimliga.filter((s) => s !== satt)
  // Skillnaden måste synas per person (avrundad till hundratal), annars blir det "ca 0 kr".
  const PER = 100 * antal
  const billigare = andra.filter((s) => mitt(s) != null && mitt(satt) != null && mitt(s) <= mitt(satt) - PER)
    .sort((a, b) => mitt(a) - mitt(b))[0] || null
  const snabbare = andra.filter((s) => tid(s) < tid(satt) - 30).sort((a, b) => tid(a) - tid(b))[0] || null
  // "Snabbast" och "billigast" bara när det är sant mot alla sätt som går, även de orimliga,
  // och med tiden dörr till dörr (bilens natt på vägen räknas här).
  const ovriga = mojliga.filter((s) => s !== satt)
  const arSnabbast = ovriga.length > 0 && ovriga.every((s) => resor[s].min >= resor[satt].min)
  const arBilligast = mitt(satt) != null && ovriga.every((s) => mitt(s) == null || mitt(s) >= mitt(satt)) && ovriga.some((s) => mitt(s) != null)

  const NAMN = { bil: 'Bilen', tag: 'Tåget', flyg: 'Flyget' }
  const perPerson = (x) => Math.round(x / antal / 100) * 100
  const kr = (x) => `${String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} kr`
  let varfor
  if (arSnabbast && arBilligast) varfor = 'Snabbast och billigast.'
  else if (arSnabbast && billigare) varfor = `Snabbast. ${NAMN[billigare]} är billigare, ca ${kr(perPerson(mitt(satt) - mitt(billigare)))} mindre per person${billigare === 'bil' && resor.bil.pauser?.some((p) => p.natt) ? ' före hotellet på vägen' : ''}, men tar ${langd(tid(billigare) - tid(satt))} längre.`
  else if (arSnabbast) varfor = 'Snabbast.'
  else if (arBilligast && snabbare) varfor = `Billigast. ${NAMN[snabbare]} är ${langd(tid(satt) - tid(snabbare))} snabbare${mitt(snabbare) != null && perPerson(mitt(snabbare) - mitt(satt)) > 0 ? ` men kostar ca ${kr(perPerson(mitt(snabbare) - mitt(satt)))} mer per person` : ''}.`
  else if (arBilligast) varfor = 'Billigast.'
  else varfor = ''
  return { satt, varfor, orimliga, billigare, snabbare, tid: tid(satt) }
}
