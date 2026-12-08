import { supabase } from '../../../lib/supabase'
import { SKISTAR_ORTER, NARMAST, sondag } from '../../../lib/resa/skistarlive'

// Senaste priset och bokningsläget hos SkiStar för en ort, vecka och
// stugstorlek, ur tabellen skistar_boende (fylls var sjätte timme, se
// supabase/migrations/066_skistar_boende.sql). Svarar { pris: null } när
// veckan inte är läst ännu; då visar planeraren de sparade priserna.

const DATUM = /^\d{4}-\d{2}-\d{2}$/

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
  const ankomst = sondag(checkin)
  // Alla orters senaste läsning för veckan och storleken (det senaste dygnet räknas som aktuellt),
  // så att en fullbokad ort kan få ett förslag på en ort i närheten.
  const { data, error } = await supabase
    .from('skistar_boende')
    .select('hamtad, ankomst, ort, lediga, totalt, lag, hog, avstand')
    .eq('enhet', enhet).eq('ankomst', ankomst)
    .gt('hamtad', new Date(Date.now() - 86400000).toISOString())
    .order('hamtad', { ascending: false })
  const senaste = {}
  for (const r of (!error && data) || []) if (!senaste[r.ort]) senaste[r.ort] = r
  const rad = senaste[ort]
  if (!rad) return Response.json({ pris: null }, { headers: { 'Cache-Control': 'public, s-maxage=600' } })
  // SkiStars sida visar bara stugor som går att boka kring datumet. Ortens alla
  // stugor av storleken är därför det högsta antalet som syns någon vecka.
  const { data: maxar } = await supabase
    .from('skistar_boende').select('ort, totalt')
    .eq('enhet', enhet)
    .gt('hamtad', new Date(Date.now() - 2 * 86400000).toISOString())
    .order('totalt', { ascending: false }).limit(500)
  const max = (o) => Math.max(senaste[o]?.totalt || 0, ...((maxar || []).filter((m) => m.ort === o).map((m) => m.totalt)))
  const fullt = (o) => { const a = max(o); return a > 0 && senaste[o].lediga / a < 0.4 }
  const { ort: _o, ...utanOrt } = rad
  const pris = { ...utanOrt, totalt: max(ort), enhet, fullt: fullt(ort) }
  // Fullbokat: närmaste SkiStar-ort med lediga och pris samma vecka.
  if (pris.fullt || pris.lag == null) {
    const annan = NARMAST[ort].find((o) => senaste[o] && senaste[o].lag != null && senaste[o].hog != null && !fullt(o))
    if (annan) pris.alternativ = { ort: annan, lag: senaste[annan].lag, hog: senaste[annan].hog }
  }
  return Response.json({ pris }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } })
}
