import { getSnorapport } from '../../../lib/snorapport'
import { cmText } from '../../../lib/snoprognos'

// Raden på startsidan (app/Snorad.js). Startsidan sparas en timme och visas
// sedan en gång till medan den görs om, så prognosen hämtas för sig.

export async function GET() {
  const r = await getSnorapport()
  const etta = r?.alperna[0]
  // Raden syns bara när det väntas snö att tala om.
  const rad = etta && etta.spann[0] >= 5 ? { ort: etta.namn, cm: cmText(etta.spann), dag: r.dag } : null
  return Response.json({ rad }, {
    headers: { 'Cache-Control': r ? 'public, s-maxage=1800' : 'no-store' },
  })
}
