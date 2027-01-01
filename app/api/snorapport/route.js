import { getSnorapport } from '../../../lib/snorapport'
import { cmText } from '../../../lib/snoprognos'

// Raden på startsidan (app/Snorad.js). Startsidan sparas en timme och visas
// sedan en gång till medan den görs om, så prognosen hämtas för sig.

export async function GET() {
  const r = await getSnorapport()
  const etta = r?.alperna.find((o) => o.land !== 'Andorra')
  // Raden syns bara när det väntas snö att tala om.
  const rad = etta && etta.spann[0] >= 5 ? { ort: etta.namn, cm: cmText(etta.spann), dag: r.dag } : null
  return Response.json({ rad }, {
    // Aldrig längre än prognosen på sidan gäller, så att de säger samma sak.
    headers: { 'Cache-Control': `public, s-maxage=${r ? Math.min(1800, r.sekunderKvar) : 300}` },
  })
}
