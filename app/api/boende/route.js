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
  // Ett par kan också hyra en stuga för fyra när de små är slut.
  const enheter = enhet === 'två' ? ['två', 'fyra'] : [enhet]
  // Alla orters senaste läsning för veckan (det senaste dygnet räknas som aktuellt),
  // så att en fullbokad ort kan få ett förslag på en ort i närheten.
  const { data, error } = await supabase
    .from('skistar_boende')
    .select('hamtad, ankomst, ort, enhet, lediga, totalt, lag, hog, avstand')
    .in('enhet', enheter).eq('ankomst', ankomst)
    .gt('hamtad', new Date(Date.now() - 86400000).toISOString())
    .order('hamtad', { ascending: false })
  const senaste = {}
  for (const r of (!error && data) || []) if (!senaste[`${r.ort}|${r.enhet}`]) senaste[`${r.ort}|${r.enhet}`] = r
  const rad = senaste[`${ort}|${enhet}`]
  if (!rad) return Response.json({ pris: null }, { headers: { 'Cache-Control': 'public, s-maxage=600' } })
  // SkiStars sida visar bara stugor som går att boka kring datumet. Ortens alla
  // stugor av storleken är därför det högsta antalet som syns någon vecka.
  const { data: maxar } = await supabase
    .from('skistar_boende').select('ort, enhet, totalt')
    .in('enhet', enheter)
    .gt('hamtad', new Date(Date.now() - 2 * 86400000).toISOString())
    .order('totalt', { ascending: false }).limit(1000)
  const max = (k) => Math.max(senaste[k]?.totalt || 0, ...((maxar || []).filter((m) => `${m.ort}|${m.enhet}` === k).map((m) => m.totalt)))
  const fullt = (k) => { const a = max(k); return a > 0 && senaste[k].lediga / a < 0.4 }
  const k = `${ort}|${enhet}`
  const pris = { hamtad: rad.hamtad, ankomst: rad.ankomst, lediga: rad.lediga, totalt: max(k), lag: rad.lag, hog: rad.hog, avstand: rad.avstand, enhet, fullt: fullt(k) }
  // Fullbokat: en större stuga i samma ort, annars närmaste SkiStar-ort med lediga samma vecka.
  if (pris.fullt || pris.lag == null) {
    const forslag = [[ort, 'fyra'], ...NARMAST[ort].flatMap((o) => enheter.map((e) => [o, e]))]
      .filter(([o, e]) => o !== ort || e !== enhet)
      .filter(([o, e]) => enheter.includes(e))
      .map(([o, e]) => `${o}|${e}`)
      .find((x) => senaste[x] && senaste[x].lag != null && senaste[x].hog != null && !fullt(x))
    if (forslag) {
      const [o, e] = forslag.split('|')
      pris.alternativ = { ort: o, enhet: e, lag: senaste[forslag].lag, hog: senaste[forslag].hog }
    }
  }
  return Response.json({ pris }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } })
}
