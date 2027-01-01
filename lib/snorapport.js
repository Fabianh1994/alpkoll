import { connection } from 'next/server'
import { getResorts } from './resorts'
import { rapport, slutmorgon, summera, svar, veckodag } from './snoprognos'

// Hämtar snöprognosen från MET Norway (api.met.no) för alla orter.
//
// Gratis och tillåtet för sajter med annonser under CC BY 4.0, mot att
// källan står på sidan, att anropen säger vem som frågar och att vi håller
// oss under 20 anrop i sekunden. https://api.met.no/doc/TermsOfService
//
// Svaren sparas i två timmar. Perioden skickas med som en rubrik och blir på
// så sätt en del av nyckeln: en ny period hämtar alltid en ny prognos. Nexts
// vanliga revalidate ger den första besökaren det sparade svaret, och på en
// sida med få besök kan det vara från i går. Startsidans rad och /snorapport
// delar svaren och kan därför inte säga olika saker.

const TVA_TIMMAR = 2 * 3600 * 1000
// Lokalt presenterar sig koden utan sajtens namn.
const AVSANDARE = process.env.VERCEL ? 'alpkoll.se/1.0 https://alpkoll.se' : 'snow-forecast-evaluation/0.1'

/** Stängda orter, samma dag som i lib/bokningsveckor.js. */
const OPPNAR = { riksgransen: '2027-02-18' }

// MET tillåter färre än 20 anrop i sekunden.
const GRUPP = 15
const FEM_MINUTER = 5 * 60 * 1000
let felTill = 0

async function hamtaOrt(ort, nu, slut, signal, start) {
  const bas = ort.altitude_base
  const topp = ort.altitude_top
  const lat = Number(ort.latitude)
  const lon = Number(ort.longitude)
  if (ort.latitude == null || ort.longitude == null || !Number.isFinite(bas) || !Number.isFinite(topp)) return null
  // Högst fyra decimaler, annars svarar MET 403.
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&altitude=${Math.round((bas + topp) / 2)}`
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': AVSANDARE, 'X-Period': String(nu / TVA_TIMMAR) },
      next: { revalidate: 7200 },
      signal,
    })
    if (!res.ok) return null
    // Ett sparat svar har kvar tiden då det hämtades.
    const nytt = Date.parse(res.headers.get('date')) > start - 1000
    const { properties } = await res.json()
    // En prognos som MET inte uppdaterat på ett dygn visas inte.
    const uppdaterad = Date.parse(properties.meta.updated_at)
    if (nu - uppdaterad > 24 * 3600 * 1000) return null
    const summa = summera(properties.timeseries, { bas, topp }, nu, slut)
    return summa && { slug: ort.slug, namn: ort.name, land: ort.country, cm: summa.cm, regn: summa.regn, uppdaterad, nytt }
  } catch {
    return null
  }
}

/** { alperna, norden, svar, dag, hamtad }, eller null när prognosen inte går att hämta. */
export async function getSnorapport() {
  // Sidan görs vid varje besök, så att "till måndag" aldrig är från i går.
  await connection()
  // Är MET nere frågar vi inte igen vid varje besök.
  if (Date.now() < felTill) return null
  try {
    const nu = new Date(Math.floor(Date.now() / TVA_TIMMAR) * TVA_TIMMAR)
    const slut = slutmorgon(nu)
    const idag = nu.toISOString().slice(0, 10)
    const orter = (await getResorts()).filter((o) => !(OPPNAR[o.slug] > idag))
    const svaren = []
    const signal = AbortSignal.timeout(9000)
    for (let i = 0; i < orter.length; i += GRUPP) {
      const start = Date.now()
      const grupp = await Promise.all(orter.slice(i, i + GRUPP).map((o) => hamtaOrt(o, nu, slut, signal, start)))
      if (!grupp.some(Boolean)) throw new Error('MET svarar inte')
      svaren.push(...grupp)
      const vanta = 1000 - (Date.now() - start)
      if (vanta > 0 && i + GRUPP < orter.length && grupp.some((g) => !g || g.nytt)) await new Promise((klar) => setTimeout(klar, vanta))
    }
    const rader = svaren.filter(Boolean)
    // Saknas många orter blir "mest snö" fel. Då visas hellre ingenting.
    if (rader.length < orter.length * 0.9) throw new Error(`MET: bara ${rader.length} av ${orter.length} orter svarade`)
    const delar = rapport(rader)
    const dag = veckodag(slut)
    const sekunderKvar = Math.max(1, Math.floor((nu.getTime() + TVA_TIMMAR - Date.now()) / 1000))
    return { ...delar, dag, sekunderKvar, svar: svar(delar, dag), hamtad: new Date(Math.max(...rader.map((r) => r.uppdaterad))).toISOString() }
  } catch (fel) {
    console.error('Snörapporten:', fel.message)
    felTill = Date.now() + FEM_MINUTER
    return null
  }
}
