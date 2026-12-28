import { ROLFS_RESOR, hamtaRolfs } from '../../../lib/rolfs'

// Rolfs bokningsbara skidresor för en ort, till raden på ortsidan
// (app/RolfsResa.js). Vercels cache håller svaret i sex timmar och lämnar
// aldrig ut ett äldre, därför ingen stale-while-revalidate. Ett fel hos
// Rolfs ger en tom lista, som prövas igen efter tio minuter.

export async function GET(req) {
  const slug = new URL(req.url).searchParams.get('ort') || ''
  if (!Object.hasOwn(ROLFS_RESOR, slug)) return Response.json({ resor: [] }, { status: 404 })
  try {
    const resor = await hamtaRolfs(slug)
    return Response.json({ resor }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=21600' } })
  } catch (fel) {
    console.error('rolfs: kunde inte hämta', slug, fel?.message)
    return Response.json({ resor: [] }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=600' } })
  }
}
