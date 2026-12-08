import { unstable_cache } from 'next/cache'
import { lasKatalog, allaRader } from '../../../../lib/resa/skistarlive'

// Läser SkiStars söksida för en ankomstsöndag och sju nätter, och svarar
// med pris och bokningsläge per ort och stugstorlek.
//
// Anropas av Supabase (pg_cron + pg_net, supabase/migrations/066_skistar_boende.sql):
// en vecka i taget, var femtonde minut, så att varje vecka läses om var sjätte
// timme och SkiStar bara får en fråga åt gången. Svaret sparas en timme här,
// så att ingen annan kan få oss att fråga SkiStar oftare.

const DATUM = /^\d{4}-\d{2}-\d{2}$/

const vecka = unstable_cache(
  async (ankomst) => {
    const svar = await fetch(`https://www.skistar.com/sv/boka-online/Catalog2/?ad=${ankomst}&ln=7`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Alpkoll reseplanerare; +https://alpkoll.se)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    })
    if (!svar.ok) throw new Error(`SkiStar ${svar.status}`)
    const boenden = lasKatalog(await svar.text())
    // Ingen läsbar data betyder att sidan har ändrats; spara då ingenting.
    if (boenden.length < 50) throw new Error('SkiStars sida gick inte att läsa')
    return allaRader(boenden)
  },
  ['skistar-vecka-v1'],
  { revalidate: 3600 },
)

export async function GET(request) {
  const ankomst = new URL(request.url).searchParams.get('ankomst') || ''
  const t = new Date(`${ankomst}T00:00:00Z`)
  const idag = new Date().toISOString().slice(0, 10)
  const omEttAr = new Date(Date.now() + 366 * 86400000).toISOString().slice(0, 10)
  if (!DATUM.test(ankomst) || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== ankomst || t.getUTCDay() !== 0 || ankomst < idag || ankomst > omEttAr) {
    return Response.json({ fel: 'ogiltig fråga' }, { status: 400 })
  }
  try {
    return Response.json({ ankomst, rader: await vecka(ankomst) })
  } catch (e) {
    console.error('boende/hamta:', e.message)
    return Response.json({ ankomst, rader: [] }, { status: 502 })
  }
}
