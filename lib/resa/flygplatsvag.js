import { FLYGPLATS_FORE } from './resvag'
import { TILL_FLYGPLATSEN, FRAN_FLYGPLATSEN, galler } from './kollektivpris'

// Tiderna i planeraren gäller den väg Google valde, men priset gäller ibland
// ett annat färdmedel. Till Arlanda räknar totalen med Flygbussarna, medan
// tiden hemifrån oftast gäller Arlanda Express. Från Innsbruck till Lech
// gäller priset en transferbuss, medan tiden gäller tåget. Då ska båda
// färdmedlen namnges, så att ingen köper bussbiljetten och går hemifrån med
// tågets tid.

/** Flygbussarna Cityterminalen–Arlanda, i minuter: 40–42 enligt flygbussarna.se 2026-12-28, med marginal. */
export const FLYGBUSS_MIN = 45

const akbar = (e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag

/** Vad Arlandaåket heter i löptext: "Arlanda Express", "pendeltåget" eller "tåget". */
function akNamn(e) {
  const t = `${e.bolag || ''} ${e.linje || ''} ${e.linjenamn || ''}`
  if (/arlanda express/i.test(t)) return 'Arlanda Express'
  if (/pendel|\bSL\b|storstockholms/i.test(t)) return 'pendeltåget'
  return e.typ === 'buss' ? 'bussen' : 'tåget'
}

/**
 * Vägen mellan hemmet i Stockholm och Arlanda, när priset räknar med
 * Flygbussarna. null när resan inte går via Arlanda, när priset inte gäller
 * där läsaren bor, eller när Google redan valde Flygbussarna.
 *
 * @returns { medel, senastBuss } senastBuss = sista bussen från
 *          Cityterminalen för att hinna fram 90 minuter före avgång (bara dit)
 */
export function arlandavagen(r) {
  if (r?.satt !== 'flyg' || r.saknas) return null
  const i = r.etapper.findIndex((e) => e.typ === 'flyg')
  const flyg = r.etapper[i]
  if (!flyg) return null
  const hemat = !!r.hemat
  if ((hemat ? flyg.till : flyg.fran)?.kod !== 'ARN') return null
  if (!galler(TILL_FLYGPLATSEN.ARN, hemat ? r.etapper.at(-1)?.till : r.etapper[0]?.fran)) return null
  const sida = (hemat ? r.etapper.slice(i + 1) : r.etapper.slice(0, i)).filter(akbar)
  // Åket som når flygplatsen: det sista dit, det första hem.
  const ak = hemat ? sida[0] : sida.at(-1)
  if (!ak || /flygbuss/i.test(`${ak.bolag || ''} ${ak.linjenamn || ''}`)) return null
  return { medel: akNamn(ak), senastBuss: hemat ? null : flyg.start - (FLYGPLATS_FORE + FLYGBUSS_MIN) * 60000 }
}

/**
 * Vad priset mellan flygplatsen och orten gäller, när det är en buss men
 * tiden gäller en resa med tåg. null när de stämmer överens.
 */
export function annatPris(r, slug) {
  if (r?.satt !== 'flyg' || r.vidare?.valt !== 'kollektivt') return null
  const i = r.etapper.findIndex((e) => e.typ === 'flyg')
  const p = FRAN_FLYGPLATSEN[`${slug}:${r.etapper[i]?.till?.kod}`]
  if (!p || /tåg/i.test(p.text)) return null
  return r.etapper.slice(i + 1).some((e) => e.typ === 'tag' && !e.slag) ? p.text : null
}
