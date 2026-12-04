import { getResort } from '../../../lib/resorts'
import { prisSpann, kmMellan } from '../../../lib/resa/boende'

// Vad boendet brukar kosta per natt vid en ort, för läsarens datum och
// sällskap. Priserna är Google Hotels, hämtade via DataForSEO
// (DATAFORSEO_LOGIN + DATAFORSEO_LOSEN, ca 0,004 dollar per sökning).
// Två sökningar per fråga: hotell och stugor/lägenheter, eftersom
// familjer och gäng oftast hyr det senare.
//
// Svaret är ett spann per natt för hela sällskapet (lib/resa/boende.js),
// inte ett enskilt boende; bokningen går fortfarande via Booking.
// Saknas nycklarna, eller hittar Google för få boenden, svarar routen
// perNatt: null och planeraren visar boendet utan pris som förut.
//
// Svaret cachas sex timmar per ort, datum och sällskap, i serverns minne
// och hos Vercel, så att samma sökning från många läsare blir ett anrop.

const API = 'https://api.dataforseo.com/v3/business_data/google/hotel_searches/live'
const DATUM = /^\d{4}-\d{2}-\d{2}$/
const SLUG = /^[a-z0-9-]{2,40}$/
// Google Hotels söker för högst sex personer; större sällskap räknas som
// flera sådana grupper.
const MAX_PER_SOK = 6
// Boenden längre bort än så räknas inte som "vid orten".
const MAX_KM = 12
const CACHE_S = 6 * 3600

const minne = new Map()

// Skydd för kontot: en läsare som byter datum och sällskap gör några
// tiotal frågor; den som frågar mer får inget pris. Per serverinstans.
const GRANS = 40
const FONSTER = 10 * 60000
const fragor = new Map()
function forMycket(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'okand'
  const nu = Date.now()
  const lista = (fragor.get(ip) || []).filter((t) => nu - t < FONSTER)
  lista.push(nu)
  fragor.set(ip, lista)
  if (fragor.size > 5000) for (const [k, v] of fragor) if (nu - v.at(-1) >= FONSTER) fragor.delete(k)
  return lista.length > GRANS
}

const tomt = (extra = {}) => Response.json({ perNatt: null, ...extra })

export async function GET(request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('ort') || ''
  const checkin = url.searchParams.get('checkin') || ''
  const checkout = url.searchParams.get('checkout') || ''
  const vuxna = Number(url.searchParams.get('vuxna') || 0)
  const barnText = url.searchParams.get('barn') || ''
  const barn = barnText ? barnText.split(',').map(Number) : []

  const riktigt = (d) => { if (!DATUM.test(d)) return false; const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d }
  if (!SLUG.test(slug) || !riktigt(checkin) || !riktigt(checkout)
    || !Number.isInteger(vuxna) || vuxna < 1 || vuxna > 20
    || barn.length > 12 || barn.some((a) => !Number.isInteger(a) || a < 0 || a > 17)) {
    return Response.json({ fel: 'ogiltig fråga' }, { status: 400 })
  }
  const natter = (Date.parse(checkout) - Date.parse(checkin)) / 86400000
  const idag = new Date().toISOString().slice(0, 10)
  const omEttAr = new Date(Date.now() + 366 * 86400000).toISOString().slice(0, 10)
  if (!(natter >= 1 && natter <= 30) || checkin < idag || checkout > omEttAr) return tomt()

  const login = process.env.DATAFORSEO_LOGIN
  const losen = process.env.DATAFORSEO_LOSEN
  if (!login || !losen) return tomt()

  const nyckel = `${slug}|${checkin}|${checkout}|${vuxna}|${barn.join(',')}`
  const sparad = minne.get(nyckel)
  if (sparad && Date.now() - sparad.t < CACHE_S * 1000) return svara(sparad.svar)
  if (forMycket(request)) return tomt()

  const r = await getResort(slug)
  if (!r || r.latitude == null || r.longitude == null) return tomt()
  const ort = { lat: Number(r.latitude), lng: Number(r.longitude) }

  // Sällskapet i grupper om högst sex; priset för en grupp gånger antalet.
  // Barnen först i sökningen, så att familjerum och stugor kommer med.
  const antal = vuxna + barn.length
  const grupper = Math.ceil(antal / MAX_PER_SOK)
  const per = Math.ceil(antal / grupper)
  const sokBarn = barn.slice(0, Math.max(0, per - 1))
  const sokVuxna = Math.max(1, per - sokBarn.length)

  const fraga = (hyra) => ({
    location_coordinate: `${ort.lat.toFixed(5)},${ort.lng.toFixed(5)}`,
    language_code: 'sv',
    currency: 'SEK',
    check_in: checkin,
    check_out: checkout,
    adults: sokVuxna,
    ...(sokBarn.length ? { children: sokBarn } : {}),
    is_vacation_rentals: hyra,
    depth: 18,
  })
  const auth = `Basic ${Buffer.from(`${login}:${losen}`).toString('base64')}`
  const sok = async (hyra) => {
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: JSON.stringify([fraga(hyra)]),
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      })
      if (!res.ok) return []
      const d = await res.json()
      return d?.tasks?.[0]?.result?.[0]?.items || []
    } catch { return [] }
  }
  const [hotell, stugor] = await Promise.all([sok(false), sok(true)])

  const priser = [...hotell, ...stugor]
    .filter((x) => x && !x.is_paid && x.prices?.price > 0)
    .filter((x) => !x.location || kmMellan(ort, { lat: x.location.latitude, lng: x.location.longitude }) <= MAX_KM)
    .map((x) => x.prices.price)
  const spann = prisSpann(priser)
  const svar = spann
    ? { perNatt: { lag: spann.lag * grupper, hog: spann.hog * grupper }, antal: spann.antal, grupper, kalla: 'google' }
    : { perNatt: null }
  minne.set(nyckel, { t: Date.now(), svar })
  if (minne.size > 2000) minne.delete(minne.keys().next().value)
  return svara(svar)
}

function svara(svar) {
  return Response.json(svar, { headers: { 'Cache-Control': `public, s-maxage=${CACHE_S}, stale-while-revalidate=3600` } })
}
