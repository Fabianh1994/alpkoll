// Rolfs färdiga skidresor på ortsidorna: datum, pris och om det finns platser.
//
// Inget pris skrivs in för hand. app/api/rolfs/route.js läser Rolfs öppna
// kalender (dokumenterad på rolfsbuss.se/info/ai, ingen nyckel) och svaret
// sparas i högst en timme. Går något fel visas ingen rad alls: hellre
// tomt än ett gammalt pris.
//
// TRE SAKER SOM SÅG RÄTT UT MEN VAR FEL (läst 29 december 2026):
//
// - Priset beror på flygplatsen. Lägsta priset kan gälla Oslo, som få
//   svenska läsare flyger från. Bara flygplatserna nedan räknas.
// - `seats_left` räcker inte. Saalbach 13 mars hade tre platser kvar men
//   `bookable: 0`, och Rolfs egen sida skrev "väntelista".
// - Resan till Gasteindalen bor i Bad Hofgastein, inte i Bad Gastein.
//
// Vad som ingår är läst på resornas sidor samma dag. Läs om det varje höst.

import { manad } from './months'

const KALENDER = 'https://www.rolfsbuss.se/rolfsapi/v2/web/sv/calendar?url='

/** @type {Record<string, { resa: string, mal: string, hotell?: string }>} */
export const ROLFS_RESOR = {
  saalbach: { resa: 'flyg/skidorsaalbach', mal: 'Saalbach' },
  'bad-gastein': {
    resa: 'flyg/skidorgastein',
    mal: 'Bad Hofgastein',
    hotell: 'Hotellet ligger i Bad Hofgastein, grannorten till Bad Gastein.',
  },
}

export const rolfsSida = (slug) => `https://www.rolfsbuss.se/${ROLFS_RESOR[slug].resa}`

const FLYGPLATSER = { ARN: 'Arlanda', GOT: 'Göteborg', CPH: 'Köpenhamn' }

const DATUM = /^\d{4}-\d{2}-\d{2}$/

/** Dagens datum i Sverige, "2026-12-29". */
export const idag = (nu = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(nu)

/**
 * Avgångarna som går att boka från en flygplats svenskar använder, en rad
 * per datum med flygplatserna billigast först. Tom lista när inget finns.
 */
export function bokbaraResor(svar, slug, dag = idag()) {
  const lista = Array.isArray(svar?.departures) ? svar.departures : []
  const perDatum = new Map()
  for (const a of lista) {
    const stad = FLYGPLATSER[a?.airport]
    if (!stad || a.triptypeurl !== ROLFS_RESOR[slug]?.resa) continue
    if (a.bookable !== 1 || !(a.seats_left > 0)) continue
    if (!DATUM.test(a.date) || !DATUM.test(a.returndate) || a.date <= dag || a.returndate <= a.date) continue
    // En skidvecka med flyg och halvpension kostar varken 500 eller
    // 100 000 kr. Ett sådant tal är ett fel i svaret.
    if (!Number.isFinite(a.price) || a.price < 5000 || a.price > 60000) continue
    const nyckel = `${a.date}/${a.returndate}`
    if (!perDatum.has(nyckel)) perDatum.set(nyckel, { ut: a.date, hem: a.returndate, priser: [] })
    const { priser } = perDatum.get(nyckel)
    const fanns = priser.find((p) => p.stad === stad)
    if (fanns) fanns.pris = Math.min(fanns.pris, a.price)
    else priser.push({ stad, pris: a.price })
  }
  const resor = [...perDatum.values()].sort((a, b) => (a.ut + a.hem).localeCompare(b.ut + b.hem))
  for (const r of resor) r.priser.sort((a, b) => a.pris - b.pris)
  return resor
}

/** Hämtar resorna för en ort. Kastar när Rolfs inte svarar som väntat. */
export async function hamtaRolfs(slug, hamta = fetch) {
  const svar = await hamta(KALENDER + ROLFS_RESOR[slug].resa, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
  if (!svar.ok) throw new Error(`Rolfs svarade ${svar.status}`)
  const data = await svar.json()
  if (!Array.isArray(data?.departures)) throw new Error('Rolfs svar saknar departures')
  return bokbaraResor(data, slug)
}

// ── Texten ──────────────────────────────────────────────────────────────

const HART = String.fromCharCode(0xa0)
// Tankstreck utan radbrytning efter, så att "13–20 februari" hålls ihop på mobilen.
const STRECK = `–${String.fromCharCode(0x2060)}`

const kr = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, HART)}${HART}kr`

/** "20–27 mars 2027", eller "27 mars–3 april 2027" över ett månadsskifte. */
export function period(ut, hem) {
  const [y1, m1, d1] = ut.split('-').map(Number)
  const [y2, m2, d2] = hem.split('-').map(Number)
  const slut = `${d2}${HART}${manad(m2)}${HART}${y2}`
  if (m1 === m2) return `${d1}${STRECK}${slut}`
  return `${d1}${HART}${manad(m1)}${y1 === y2 ? '' : `${HART}${y1}`}${STRECK}${slut}`
}

const rada = (delar) => (delar.length < 2 ? delar.join('') : `${delar.slice(0, -1).join(', ')} och ${delar.at(-1)}`)

/** Fler avgångar än så räknas inte upp; resten står hos Rolfs. */
const HOGST = 3

/**
 * Länktexten och raderna under, eller null när ingen resa går att boka.
 * Avresedagen prövas här också: svaret kan vara hämtat före midnatt.
 */
export function rolfsText(slug, alla, dag = idag()) {
  const resor = (alla || []).filter((r) => r.ut > dag).slice(0, HOGST)
  if (!ROLFS_RESOR[slug] || !resor.length) return null
  const { mal, hotell } = ROLFS_RESOR[slug]
  const lagst = Math.min(...resor.map((r) => r.priser[0].pris))
  const priser = (r) => rada(r.priser.map((p) => `${p.stad} ${kr(p.pris)}`))
  const en = resor.length === 1
  const villkor = 'per person när två delar rum'
  return {
    lank: en
      ? `Skidresa med reseledare till ${mal} ${period(resor[0].ut, resor[0].hem)}, från ${kr(lagst)} ›`
      : `Skidresor med reseledare till ${mal}, från ${kr(lagst)} ›`,
    rader: [
      ...(en
        ? [`Från ${priser(resor[0])} ${villkor}.`]
        : [...resor.map((r) => `${period(r.ut, r.hem)}: från ${priser(r)}.`), `Priserna gäller ${villkor}.`]),
      'Flyg, transfer, hotell, frukost och middag ingår. Liftkort och skidhyra tillkommer.',
      ...(hotell ? [hotell] : []),
    ],
  }
}
