import { supabase } from '../../../lib/supabase'
import { SKISTAR_ORTER } from '../../../lib/resa/skistarlive'

// Senaste priset och bokningsläget hos SkiStar för en ort, vecka och
// stugstorlek, ur tabellen skistar_boende (fylls var sjätte timme, se
// supabase/migrations/066_skistar_boende.sql). Svarar { pris: null } när
// veckan inte är läst ännu; då visar planeraren de sparade priserna.

const DATUM = /^\d{4}-\d{2}-\d{2}$/

/** Närmaste söndag, högst tre dagar bort: SkiStars veckor börjar på söndag. */
function sondag(datum) {
  const t = new Date(`${datum}T00:00:00Z`)
  const d = t.getUTCDay()
  const steg = d <= 3 ? -d : 7 - d
  return new Date(t.getTime() + steg * 86400000).toISOString().slice(0, 10)
}

export async function GET(request) {
  const url = new URL(request.url)
  const ort = url.searchParams.get('ort') || ''
  const checkin = url.searchParams.get('checkin') || ''
  const antal = Number(url.searchParams.get('antal'))
  const t = new Date(`${checkin}T00:00:00Z`)
  if (!SKISTAR_ORTER.includes(ort) || !DATUM.test(checkin) || Number.isNaN(t.getTime()) || !Number.isInteger(antal) || antal < 1 || antal > 6) {
    return Response.json({ fel: 'ogiltig fråga' }, { status: 400 })
  }
  const enhet = antal <= 2 ? 'två' : antal <= 4 ? 'fyra' : 'sex'
  const { data, error } = await supabase
    .from('skistar_boende')
    .select('hamtad, ankomst, lediga, totalt, lag, hog')
    .eq('ort', ort).eq('enhet', enhet).eq('ankomst', sondag(checkin))
    // Bara läsningar från det senaste dygnet räknas som aktuella.
    .gt('hamtad', new Date(Date.now() - 86400000).toISOString())
    .order('hamtad', { ascending: false })
    .limit(1)
  const rad = !error && data?.[0]
  if (!rad) return Response.json({ pris: null }, { headers: { 'Cache-Control': 'public, s-maxage=600' } })
  // SkiStars sida visar bara stugor som går att boka kring datumet. Ortens alla
  // stugor av storleken är därför det högsta antalet som syns någon vecka.
  const { data: max } = await supabase
    .from('skistar_boende').select('totalt')
    .eq('ort', ort).eq('enhet', enhet)
    .gt('hamtad', new Date(Date.now() - 2 * 86400000).toISOString())
    .order('totalt', { ascending: false }).limit(1)
  const alla = Math.max(rad.totalt, max?.[0]?.totalt || 0)
  const svar = { pris: { ...rad, totalt: alla, enhet, fullt: alla > 0 && rad.lediga / alla < 0.4 } }
  return Response.json(svar, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } })
}
