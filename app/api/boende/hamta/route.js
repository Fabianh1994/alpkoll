import { unstable_cache } from 'next/cache'
import { lasKatalog, allaRader } from '../../../../lib/resa/skistarlive'

// Läser SkiStars söksida för en ankomstsöndag och sju nätter, och svarar
// med pris och bokningsläge per ort och stugstorlek.
//
// Anropas av Supabase (pg_cron + pg_net, supabase/migrations/066_skistar_boende.sql):
// en vecka i taget, var femtonde minut, så att varje vecka läses om var sjätte
// timme och SkiStar bara får en fråga åt gången. Svaret sparas en timme här
// (också ett fel), och bara söndagar i skidsäsongen går att fråga om, så utifrån
// går det att få högst en fråga till SkiStar per vecka och timme.

export const maxDuration = 30

const DATUM = /^\d{4}-\d{2}-\d{2}$/

// Samma fönster som Supabase-jobbet: från sista veckan i november till 30 april.
function iSasongen(ankomst) {
  const nu = new Date()
  const ar = nu.getUTCFullYear() + (nu.getUTCMonth() >= 4 ? 1 : 0)
  return ankomst >= nu.toISOString().slice(0, 10) && ankomst >= `${ar - 1}-11-26` && ankomst <= `${ar}-04-30`
}

const vecka = unstable_cache(
  async (ankomst) => {
    const svar = await fetch(`https://www.skistar.com/sv/boka-online/Catalog2/?ad=${ankomst}&ln=7`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Alpkoll reseplanerare; +https://alpkoll.se)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    }).catch((e) => ({ ok: false, status: e.name }))
    // Fel sparas också en timme, så att SkiStar inte frågas om och om igen.
    if (!svar.ok) return { fel: `SkiStar ${svar.status}` }
    const boenden = lasKatalog(await svar.text().catch(() => ''))
    // Ingen läsbar data betyder att sidan har ändrats; spara då ingenting.
    if (boenden.length < 50) return { fel: 'SkiStars sida gick inte att läsa' }
    return { rader: allaRader(boenden) }
  },
  ['skistar-vecka-v2'],
  { revalidate: 3600 },
)

export async function GET(request) {
  const ankomst = new URL(request.url).searchParams.get('ankomst') || ''
  const t = new Date(`${ankomst}T00:00:00Z`)
  if (!DATUM.test(ankomst) || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== ankomst || t.getUTCDay() !== 0 || !iSasongen(ankomst)) {
    return Response.json({ fel: 'ogiltig fråga' }, { status: 400 })
  }
  const svar = await vecka(ankomst)
  const cache = { 'Cache-Control': 'public, s-maxage=3600' }
  if (svar.fel) {
    console.error('boende/hamta:', svar.fel)
    return Response.json({ ankomst, rader: [] }, { status: 502, headers: cache })
  }
  return Response.json({ ankomst, rader: svar.rader }, { headers: cache })
}
