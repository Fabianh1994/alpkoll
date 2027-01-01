'use client'

// Prisrutan på ortsidan, med ett veckoval överst. Testläsarna 2026-12-09
// valde vecka 7 eller mars i räknaren men såg fortfarande vecka 9 i de
// stora rutorna och i raden om nätpriset. Nu styr ett val allt i rutan.
// Alla belopp kommer färdiga i kronor från servern (page.js).

import { useState } from 'react'
import Familjeraknare from './Familjeraknare'

const ruta = { background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 14px' }
const etikett = {
  fontFamily: 'var(--font-body)', fontSize: 10, letterSpacing: '0.08em',
  textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: 5,
}
const varde = { fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 500, color: '#f0ece4' }

/**
 * veckor: [{ namn, vecka, lov, datum, sexDagar, dagskort, natet, natetBarn,
 * senast, barnRad, vuxenTal, barnTal }] där strängarna är färdiga
 * ("3 439 kr", "ca 4 300 kr (385 €)") och null betyder att vi inte vet.
 * valbara: index för veckorna som går att välja; de som passerat är borta.
 * start: veckan som visas först. typ: "Ordinarie pris, ...".
 */
export default function Liftkortsruta({ veckor, valbara, start, utanVecka = false, typ, veckorRad, paketRad, lastRad, raknare, children }) {
  const [vi, setVi] = useState(start)
  const v = veckor[vi]

  return (
    <>
      {utanVecka ? null : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
        <label htmlFor="lk-vecka" style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'rgba(255,255,255,0.8)' }}>Startvecka, lördag</label>
        <select id="lk-vecka" value={vi} onChange={(e) => setVi(Number(e.target.value))} style={{
          height: 34, borderRadius: 8, border: '1px solid rgba(255,255,255,0.14)', background: '#1c1a17',
          color: '#f0ece4', fontSize: 14, padding: '0 8px', maxWidth: 170,
        }}>
          {valbara.map((i) => <option key={veckor[i].namn} value={i}>{veckor[i].namn}, v{veckor[i].vecka}</option>)}
        </select>
      </div>}
      <div style={{ display: 'grid', gridTemplateColumns: v.dagskort ? '1fr 1fr' : '1fr', gap: 10, marginBottom: 16 }}>
        {v.dagskort ? (
          <div style={ruta}><div style={etikett}>Dagskort</div><div style={varde}>{v.dagskort}</div></div>
        ) : null}
        <div style={ruta}>
          <div style={etikett}>Sex dagar, vuxen</div>
          <div style={varde}>{v.sexDagar || 'Vet vi inte än'}</div>
          {v.natet ? (
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: '#D4A574', marginTop: 3 }}>
              {v.natet} på nätet{v.senast ? `, köp senast ${v.senast}` : ' i förväg'}
            </div>
          ) : null}
        </div>
      </div>
      <div style={{ background: 'rgba(212,165,116,0.05)', border: '1px solid rgba(212,165,116,0.1)', borderRadius: 8, padding: '12px 16px' }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}>
          {/* Fabian 2026-12-09: "lite för mycket info direkt". Synligt är
              bara barnpriset; resten fälls ut. */}
          {v.sexDagar ? v.barnRad : (v.saknas || veckorRad)}
          {raknare ? (
            <details style={{ marginTop: 8 }}>
              <summary style={{ cursor: 'pointer', color: '#D4A574' }}>Räkna på ert sällskap</summary>
              <Familjeraknare {...raknare} vi={vi} utanRubrik />
            </details>
          ) : null}
          <details style={{ marginTop: 6 }}>
            <summary style={{ cursor: 'pointer', color: 'rgba(255,255,255,0.7)' }}>Mer om priset</summary>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.57)', marginTop: 6 }}>
              {utanVecka ? 'Vuxen, sex dagar, priset som gäller nu.' : `Start lördag ${v.datum}, vecka ${v.vecka}${v.lov ? ` (${v.lov})` : ''}.`} {typ}
              {veckorRad && v.sexDagar ? <><br />{veckorRad}</> : null}
              {paketRad ? <><br />{paketRad}</> : null}
              {lastRad ? <><br />{lastRad}</> : null}
            </div>
          </details>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.57)' }}>{children}</div>
        </div>
      </div>
    </>
  )
}
