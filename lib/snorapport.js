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

async function hamtaOrt(ort, nu, slut) {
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
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const { properties } = await res.json()
    // En prognos som MET inte uppdaterat på ett dygn visas inte.
    const uppdaterad = Date.parse(properties.meta.updated_at)
    if (nu - uppdaterad > 24 * 3600 * 1000) return null
    const summa = summera(properties.timeseries, { bas, topp }, nu, slut)
    return summa && { slug: ort.slug, namn: ort.name, land: ort.country, cm: summa.cm, regn: summa.regn, uppdaterad }
  } catch {
    return null
  }
}

/** { alperna, norden, svar, dag, hamtad }, eller null när prognosen inte går att hämta. */
export async function getSnorapport() {
  // Sidan görs vid varje besök, så att "till måndag" aldrig är från i går.
  await connection()
  try {
    const nu = new Date(Math.floor(Date.now() / TVA_TIMMAR) * TVA_TIMMAR)
    const slut = slutmorgon(nu)
    const idag = nu.toISOString().slice(0, 10)
    const orter = (await getResorts()).filter((o) => !(OPPNAR[o.slug] > idag))
    const svaren = []
    for (let i = 0; i < orter.length; i += 15) {
      svaren.push(...await Promise.all(orter.slice(i, i + 15).map((o) => hamtaOrt(o, nu, slut))))
    }
    const rader = svaren.filter(Boolean)
    // Saknas många orter blir "mest snö" fel. Då visas hellre ingenting.
    if (rader.length < orter.length * 0.9) throw new Error(`MET: bara ${rader.length} av ${orter.length} orter svarade`)
    const delar = rapport(rader)
    const dag = veckodag(slut)
    return { ...delar, dag, svar: svar(delar, dag), hamtad: new Date(Math.max(...rader.map((r) => r.uppdaterad))).toISOString() }
  } catch (fel) {
    console.error('Snörapporten:', fel.message)
    return null
  }
}
