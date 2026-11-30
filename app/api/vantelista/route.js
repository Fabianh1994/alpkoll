import { supabase } from '../../../lib/supabase'

// En anmälan till Skidkortets väntelista, från formuläret på /skidkortet.
//
// Sparar e-post, vad personen åker och var anmälan kom ifrån i tabellen
// vantelista (supabase/migrations/055_vantelista.sql). Ingen IP-adress
// och ingen kaka.

const EPOST = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const TYPER = new Set(['utfor', 'langd', 'bada'])
const KALLA = /^[a-z0-9-]{1,40}$/

const svar = (status, fel) => Response.json(fel ? { fel } : { ok: true }, { status })

export async function POST(req) {
  let d
  try { d = JSON.parse(await req.text()) } catch { return svar(400, 'trasig') }
  // Fältet är dolt för människor. Fyller någon i det är det ett program,
  // och det får samma svar som en riktig anmälan utan att något sparas.
  if (d?.webbplats) return svar(200)
  const epost = String(d?.epost || '').trim()
  if (epost.length > 254 || !EPOST.test(epost)) return svar(400, 'epost')
  const typ = TYPER.has(d?.typ) ? d.typ : null
  const kalla = KALLA.test(String(d?.kalla || '')) ? d.kalla : 'alpkoll'

  const { error } = await supabase.from('vantelista').insert({ epost, typ, kalla })
  // 23505: adressen står redan på listan. Det räknas som klart, och svaret
  // är detsamma så att formuläret inte avslöjar vilka adresser som finns.
  if (error && error.code !== '23505') {
    console.error('vantelista: kunde inte spara', error.message)
    return svar(500, 'server')
  }
  return svar(200)
}
