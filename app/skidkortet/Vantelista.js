'use client'

import { useEffect, useRef, useState } from 'react'
import { KONTAKT } from '../../lib/kontakt'

// Formuläret på /skidkortet. Skickar till /api/vantelista.

const ACCENT = '#D4A574'
const VAL = [['utfor', 'Utför'], ['langd', 'Längd'], ['bada', 'Båda']]

const rubrik = {
  fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
  color: '#f0ece4', margin: '0 0 10px', padding: 0,
}

export default function Vantelista({ typ: start, kalla }) {
  const [typ, setTyp] = useState(start)
  const [epost, setEpost] = useState('')
  const [lage, setLage] = useState('fyll') // fyll | skickar | klar | fel | epostfel
  const tack = useRef(null)

  // Formuläret byts mot tackrutan. Fokus flyttas dit, så att den som
  // använder skärmläsare hör att det gick.
  useEffect(() => { if (lage === 'klar') tack.current?.focus() }, [lage])

  async function skicka(e) {
    e.preventDefault()
    if (lage === 'skickar') return
    setLage('skickar')
    try {
      const svar = await fetch('/api/vantelista', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ epost, typ, kalla, vl_x: e.target.vl_x.value }),
      })
      if (svar.ok) return setLage('klar')
      const d = await svar.json().catch(() => ({}))
      setLage(d.fel === 'epost' ? 'epostfel' : 'fel')
    } catch {
      setLage('fel')
    }
  }

  const kort = {
    background: '#1c1a17', border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: 10, padding: 'clamp(20px, 4vw, 30px)',
  }

  if (lage === 'klar') {
    return (
      <div style={kort}>
        <h2 ref={tack} tabIndex={-1} style={{ outline: 'none', fontWeight: 400, fontFamily: 'var(--font-heading)', fontSize: 26, letterSpacing: '0.03em', margin: '0 0 8px' }}>
          Tack, du står på listan
        </h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.7, color: 'rgba(255,255,255,0.62)', margin: 0 }}>
          Vi mejlar {epost.trim()} när det finns något att berätta. Du behöver inte göra något mer.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={skicka} style={kort} noValidate>
      <fieldset style={{ border: 0, margin: '0 0 22px', padding: 0, minWidth: 0 }}>
        <legend style={rubrik}>Vad åker du?</legend>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {VAL.map(([varde, text]) => {
            const vald = typ === varde
            return (
              <label key={varde} className="vl-val" style={{
                position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
                minHeight: 46, borderRadius: 8, cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: vald ? 600 : 400,
                color: vald ? '#121110' : '#f0ece4',
                background: vald ? ACCENT : 'transparent',
                border: `1px solid ${vald ? ACCENT : 'rgba(255,255,255,0.18)'}`,
              }}>
                <input
                  type="radio" name="typ" value={varde} checked={vald}
                  onChange={() => setTyp(varde)}
                  style={{ position: 'absolute', opacity: 0, inset: 0, margin: 0, cursor: 'pointer' }}
                />
                {text}
              </label>
            )
          })}
        </div>
      </fieldset>

      <label htmlFor="vl-epost" style={{ ...rubrik, display: 'block' }}>Din e-post</label>
      <input
        id="vl-epost" type="email" name="epost" autoComplete="email" inputMode="email" required
        value={epost} onChange={(e) => { setEpost(e.target.value); if (lage === 'epostfel') setLage('fyll') }}
        aria-invalid={lage === 'epostfel'} aria-describedby="vl-meddelande"
        placeholder="namn@exempel.se"
        style={{
          width: '100%', boxSizing: 'border-box', minHeight: 48, padding: '0 14px', borderRadius: 8,
          background: '#121110', color: '#f0ece4', fontFamily: 'var(--font-body)', fontSize: 16,
          border: `1px solid ${lage === 'epostfel' ? '#e07a6a' : 'rgba(255,255,255,0.18)'}`,
        }}
      />

      {/* Dolt för människor, se app/api/vantelista/route.js. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, overflow: 'hidden' }}>
        <label>Lämna tomt <input type="text" name="vl_x" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
      </div>

      <p id="vl-meddelande" role="alert" style={{
        fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: '#e9a294',
        margin: lage === 'epostfel' || lage === 'fel' ? '10px 0 0' : 0,
      }}>
        {lage === 'epostfel' && 'Kontrollera e-postadressen, den ser inte ut att stämma.'}
        {lage === 'fel' && `Det gick inte att spara just nu. Försök igen om en stund, eller mejla ${KONTAKT}.`}
      </p>

      <button type="submit" disabled={lage === 'skickar'} className="vl-knapp" style={{
        width: '100%', minHeight: 50, marginTop: 18, borderRadius: 8, border: 0, cursor: 'pointer',
        background: ACCENT, color: '#121110', fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 600,
        opacity: lage === 'skickar' ? 0.6 : 1,
      }}>
        {lage === 'skickar' ? 'Sparar…' : 'Skriv upp mig'}
      </button>

      <p style={{
        fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.65,
        color: 'rgba(255,255,255,0.5)', margin: '14px 0 0',
      }}>
        Vi använder adressen bara för att berätta om Skidkortet, till exempel när det startar och vad det ger.
        Den säljs inte vidare, och du kan när som helst be om att få den borttagen.
      </p>

      <style>{`
        .vl-val:has(input:focus-visible) { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
        .vl-knapp:focus-visible { outline: 2px solid #f0ece4; outline-offset: 3px; }
        .vl-knapp:hover:not(:disabled) { filter: brightness(1.08); }
      `}</style>
    </form>
  )
}
