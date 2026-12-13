import { cache } from 'react'
import { supabase } from './supabase'

/**
 * När varje orts liftkortspris lästes: { slug: 'YYYY-MM-DD' }.
 *
 * Läsarna i granskningen 2026-12-08 ville se när priset kollades, inte
 * bara att det kom från ortens sida. Datumet står redan i
 * lift_pass_prices.captured_on; den senaste raden per ort gäller.
 * Ett fel ger en tom karta, så att sidan visas utan datum i stället för
 * att gå sönder.
 */
export const getPrisLast = cache(async () => {
  const { data, error } = await supabase
    .from('lift_pass_prices')
    .select('resort_slug, captured_on')
  if (error || !data) return {}
  const last = {}
  for (const r of data) {
    if (r.captured_on && (!last[r.resort_slug] || r.captured_on > last[r.resort_slug])) {
      last[r.resort_slug] = r.captured_on
    }
  }
  return last
})
