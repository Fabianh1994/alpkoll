import { supabase } from '../../../lib/supabase'

// En anmälan till Skidkortets väntelista, från formuläret på skidkortet.se.
//
// Sparar e-post, vad personen åker och var anmälan kom ifrån i tabellen
// vantelista via funktionen skriv_upp (supabase/migrations/055_vantelista.sql). Ingen IP-adress
// och ingen kaka.

const EPOST = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const TYPER = new Set(['utfor', 'langd', 'bada'])
const KALLA = /^[a-z0-9-]{1,40}$/

// Formuläret på skidkortet.se skickar hit från en annan domän. Bara de
// här adresserna får läsa svaret i webbläsaren.
const TILLATNA = new Set(['https://skidkortet.se', 'https://www.skidkortet.se'])
const cors = (req) => {
  const o = req.headers.get('origin')
  return TILLATNA.has(o)
    ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
    : { Vary: 'Origin' }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req) })
}

export async function POST(req) {
  const svar = (status, fel) => Response.json(fel ? { fel } : { ok: true }, { status, headers: cors(req) })
  let d
  try { d = JSON.parse(await req.text()) } catch { return svar(400, 'trasig') }
  // Fältet är dolt för människor. Fyller någon i det är det ett program,
  // och det får samma svar som en riktig anmälan utan att något sparas.
  if (d?.vl_x) return svar(200)
  const epost = String(d?.epost || '').trim()
  if (epost.length > 254 || !EPOST.test(epost)) return svar(400, 'epost')
  const typ = TYPER.has(d?.typ) ? d.typ : null
  const k = String(d?.kalla || '')
  const kalla = KALLA.test(k) ? k : 'alpkoll'

  // skriv_upp hoppar tyst över en adress som redan står på listan, så att
  // svaret inte avslöjar vilka adresser som finns.
  const { error } = await supabase.rpc('skriv_upp', { p_epost: epost, p_typ: typ, p_kalla: kalla })
  if (error) {
    console.error('vantelista: kunde inte spara', error.message)
    return svar(500, 'server')
  }
  return svar(200)
}
