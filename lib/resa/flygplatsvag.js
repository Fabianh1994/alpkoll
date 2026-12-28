import { FLYGPLATS_FORE } from './resvag'
import { TILL_FLYGPLATSEN, galler } from './kollektivpris'

// Tid och pris i planeraren ska gälla samma resa. Totalen räknar med
// Flygbussarna till Arlanda, medan Google oftast väljer Arlanda Express.
// Därför byts tåget mot bussen när resan går via Stockholms central, och
// annars namnges båda, så att ingen köper bussbiljetten och går hemifrån
// med tågets tid.

/** Flygbussarna Cityterminalen–Arlanda, i minuter: 40–42 enligt flygbussarna.se 2026-12-28, med marginal. */
export const FLYGBUSS_MIN = 45

const akbar = (e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag

/** Vad Arlandaåket heter i löptext: "Arlanda Express", "pendeltåget" eller "tåget". */
function akNamn(e) {
  const t = `${e.bolag || ''} ${e.linje || ''} ${e.linjenamn || ''}`
  if (/arlanda express/i.test(t)) return 'Arlanda Express'
  if (e.typ === 'buss') return 'bussen'
  return /pendel|\bSL\b|storstockholms/i.test(t) ? 'pendeltåget' : 'tåget'
}

const CENTRALEN = /stockholm c|stockholms? central|centralstation|t-centralen|stockholm city|cityterminalen/i
const MIN = 60000
/** Gångvägen till Cityterminalen, och väntan på bussen vid Arlanda. */
export const BYTE_MIN = 5
const VANTA_MIN = 10
/** Går bussen så här långt från Googles tåg (natt och tidig morgon) byts inget ut. */
const MAX_FLYTT_MIN = 45
const CITYTERMINALEN = { namn: 'Cityterminalen', lat: 59.3317, lng: 18.0567 }
const ARLANDA = { namn: 'Arlanda', lat: 59.6498, lng: 17.9238 }

/** Etappen med Flygbussarna, eller undefined. */
export const flygbussen = (r) => r?.etapper?.find((e) => e.typ === 'buss' && /flygbuss/i.test(`${e.bolag || ''} ${e.linjenamn || ''}`))

/**
 * Byter tåget mellan Stockholms central och Arlanda mot flygbussen, som
 * totalen räknar med. Då gäller avfärdstiden och priset samma resa. Vägen mellan
 * hemmet och centralen flyttas lika mycket; är det mer än en promenad måste
 * den sökas om (planera.js), eftersom tåg och bussar har tidtabell. Går resan inte via centralen,
 * eller bor läsaren där bussens pris inte gäller, ändras ingenting.
 *
 * @param etapper kollektivtrafiken mellan hemmet och Arlanda
 * @param hem     hemmets punkt
 * @param tid     dit: när man ska vara framme på Arlanda; hem: när bagaget är hämtat
 */
export function medFlygbuss(etapper, { hem, tid, hemat = false }) {
  if (!etapper?.length || !galler(TILL_FLYGPLATSEN.ARN, hem)) return etapper
  const alla = etapper.map((e, i) => [e, i]).filter(([e]) => akbar(e))
  const [ak, i] = (hemat ? alla[0] : alla.at(-1)) || []
  if (ak?.typ !== 'tag' || !CENTRALEN.test((hemat ? ak.till : ak.fran)?.namn || '')) return etapper
  const flytta = (e, ms) => ({ ...e, start: e.start + ms, slut: e.slut + ms })
  const start = hemat ? tid + VANTA_MIN * MIN : tid - FLYGBUSS_MIN * MIN
  const [fran, till] = hemat ? [ARLANDA, CITYTERMINALEN] : [CITYTERMINALEN, ARLANDA]
  const buss = {
    typ: 'buss', slag: null, bolag: 'Flygbussarna', linje: 'Flygbussarna', linjenamn: 'Flygbussarna', lank: 'https://www.flygbussarna.se/',
    fran, till, start, slut: start + FLYGBUSS_MIN * MIN, min: FLYGBUSS_MIN,
    // Bussen går på E4, inte på järnvägen; kartan drar ett rakt streck.
    path: [fran, till].map(({ lat, lng }) => ({ lat, lng })), rakLinje: true, cirka: true,
  }
  if (hemat) {
    if (Math.abs(start - ak.start) > MAX_FLYTT_MIN * MIN) return etapper
    const ms = buss.slut + BYTE_MIN * MIN - ak.slut
    return [buss, ...etapper.slice(i + 1).map((e) => flytta(e, ms))]
  }
  const ms = start - BYTE_MIN * MIN - ak.start
  if (Math.abs(ms) > MAX_FLYTT_MIN * MIN) return etapper
  return [...etapper.slice(0, i).map((e) => flytta(e, ms)), buss]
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
 * Om det kända priset mellan flygplatsen och orten gäller den väg som resan
 * tar. Till Lech är priset en transferbuss, men tar Google tåget hör priset
 * inte dit; då står det hos tågbolaget i stället.
 *
 * @param etapper kollektivtrafiken mellan flygplatsen och orten
 */
export function prisetGaller(p, etapper) {
  return /tåg/i.test(p.text) || !etapper.some((e) => e.typ === 'tag' && !e.slag)
}
