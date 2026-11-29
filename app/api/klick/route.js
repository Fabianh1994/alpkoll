import { supabase } from '../../../lib/supabase'

// Ett klick på en partnerknapp, skickat av app/Klickraknare.js.
//
// Sparar spårningsnamnet, partnern och sidans sökväg i tabellen klick
// (supabase/migrations/054_klick.sql). Inga personuppgifter: ingen IP,
// ingen kaka och ingen query-sträng, eftersom reseplanerarens länk bär
// läsarens adress.

const SID = /^[a-z0-9-]{1,80}$/
const PARTNER = /^[a-z0-9]{1,20}$/

export async function POST(req) {
  let d
  try { d = JSON.parse(await req.text()) } catch { return new Response(null, { status: 400 }) }
  const sid = String(d?.sid || '')
  const partner = String(d?.partner || '')
  if (!SID.test(sid) || !PARTNER.test(partner)) return new Response(null, { status: 400 })
  const sida = typeof d?.sida === 'string' ? d.sida.split(/[?#]/)[0].slice(0, 120) : null
  const { error } = await supabase.from('klick').insert({ sid, partner, sida })
  // Ett misslyckat klick ska aldrig synas för läsaren, men loggas hos Vercel.
  if (error) console.error('klick: kunde inte spara', error.message)
  return new Response(null, { status: error ? 202 : 204 })
}
