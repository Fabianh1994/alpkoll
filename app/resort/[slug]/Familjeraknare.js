'use client'

// Liftkort för hela sällskapet, sex dagar sportlovsveckan.
//
// Testläsarna 2026-12-08 ville inte räkna själva, och den fasta raden
// "två vuxna och två barn, 8 och 12 år" passade bara en av tio. Priserna
// kommer färdiga i kronor från ortsidan; här räknas bara summan.

import { useState } from 'react'

const ACCENT = '#D4A574'
const HART = ' '

function format(n, ca) {
  const tal = ca ? Math.round(n / 50) * 50 : Math.round(n)
  return `${ca ? 'ca ' : ''}${String(tal).replace(/\B(?=(\d{3})+(?!\d))/g, HART)}${HART}kr`
}

const knapp = {
  width: 32, height: 32, borderRadius: 8, cursor: 'pointer',
  border: '1px solid rgba(255,255,255,0.14)', background: 'transparent',
  color: '#f0ece4', fontSize: 16, lineHeight: 1,
}
const rad = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '6px 0' }
const namn = { fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'rgba(255,255,255,0.8)' }

function Raknare({ etikett, varde, satt, min = 0, max = 8 }) {
  return (
    <div style={rad}>
      <span style={namn}>{etikett}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button type="button" style={knapp} aria-label={`Färre: ${etikett}`} onClick={() => satt(Math.max(min, varde - 1))}>−</button>
        <span style={{ ...namn, minWidth: 14, textAlign: 'center', color: '#f0ece4' }} aria-live="polite">{varde}</span>
        <button type="button" style={knapp} aria-label={`Fler: ${etikett}`} onClick={() => satt(Math.min(max, varde + 1))}>+</button>
      </span>
    </div>
  )
}

/**
 * vuxen, barn.pris, senior.pris och natet.* är kronor (tal). barn: { fran,
 * till, pris } · gratis: ålder under vilken barn åker gratis · senior:
 * { fran, pris } eller null · natet: { vuxen, barn, senast } eller null.
 */
export default function Familjeraknare({ vuxen: vuxen9, barn: barn9, gratis, senior: senior9, natet: natet9, ca, veckor = [], saknas }) {
  const [vuxna, setVuxna] = useState(2)
  const [seniorer, setSeniorer] = useState(0)
  const [aldrar, setAldrar] = useState([8, 12])
  const [vi, setVi] = useState(3)

  // Den valda veckans priser. Vecka 9 är ortsidans egna tal; andra veckor
  // kommer från lib/liftkortsveckor.js, och barnet bara där vi vet.
  const vecka = veckor[vi]
  const ar9 = !vecka || vi === 3
  const vuxen = ar9 ? vuxen9 : vecka.vuxen
  const barn = ar9 ? barn9 : { ...barn9, pris: vecka.barn }
  const senior = !senior9 ? null : ar9 ? senior9
    : senior9.pris === barn9.pris && vecka.barn != null ? { ...senior9, pris: vecka.barn } : null
  const natet = ar9 ? natet9 : null

  const prisFor = (alder, nat) => {
    const v = nat ? natet.vuxen : vuxen
    const b = nat ? natet.barn : barn.pris
    if (gratis && alder < gratis) return 0
    if (alder >= barn.fran && alder <= barn.till) return b ?? null
    if (alder > barn.till) return v
    return null
  }
  const summa = (nat) => {
    let s = vuxna * (nat ? natet.vuxen : vuxen)
    if (seniorer) {
      const sp = senior ? (nat ? natet.barn : senior.pris) : (nat ? natet.vuxen : vuxen)
      s += seniorer * sp
    }
    for (const a of aldrar) {
      const p = prisFor(a, nat)
      if (p == null) return null
      s += p
    }
    return s
  }
  const totalt = vuxen == null ? null : summa(false)
  // Nätpriset för senior är bara känt där det är samma som barnens.
  const nat = natet && natet.barn && (!seniorer || (senior && senior.pris === barn.pris)) ? summa(true) : null
  const okand = aldrar.find((a) => prisFor(a, false) == null)

  const valjAlder = (i, a) => setAldrar((xs) => xs.map((x, j) => (j === i ? a : x)))

  return (
    <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#f0ece4', marginBottom: 4 }}>Räkna på ert sällskap</div>
      {veckor.length > 0 && (
        <div style={rad}>
          <label style={namn} htmlFor="raknare-vecka">Start lördag</label>
          <select id="raknare-vecka" value={vi} onChange={(e) => setVi(Number(e.target.value))} style={{
            ...knapp, width: 'auto', maxWidth: 160, padding: '0 8px', background: '#1c1a17', fontSize: 14,
          }}>
            {veckor.map((v, i) => <option key={v.namn} value={i}>{v.namn}{v.vecka ? `, v${v.vecka}` : ''}</option>)}
          </select>
        </div>
      )}
      {vecka?.lov ? <div style={{ ...namn, fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: -2 }}>Vecka {vecka.vecka}: {vecka.lov}.</div> : null}
      <Raknare etikett="Vuxna" varde={vuxna} satt={setVuxna} />
      {senior ? <Raknare etikett={`Senior, från ${senior.fran} år`} varde={seniorer} satt={setSeniorer} /> : null}
      {aldrar.map((a, i) => (
        <div key={i} style={rad}>
          <label style={namn} htmlFor={`barn-${i}`}>Barn {i + 1}, ålder</label>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <select id={`barn-${i}`} value={a} onChange={(e) => valjAlder(i, Number(e.target.value))} style={{
              ...knapp, width: 'auto', padding: '0 8px', background: '#1c1a17', fontSize: 14,
            }}>
              {Array.from({ length: 18 }, (_, n) => <option key={n} value={n}>{n} år</option>)}
            </select>
            <button type="button" style={knapp} aria-label={`Ta bort barn ${i + 1}`} onClick={() => setAldrar((xs) => xs.filter((_, j) => j !== i))}>×</button>
          </span>
        </div>
      ))}
      {aldrar.length < 6 ? (
        <button type="button" onClick={() => setAldrar((xs) => [...xs, 10])} style={{
          background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer',
          fontFamily: 'var(--font-body)', fontSize: 13, color: ACCENT,
        }}>+ Lägg till barn</button>
      ) : null}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 6, paddingTop: 8, fontFamily: 'var(--font-body)', fontSize: 14, color: '#f0ece4' }}>
        {totalt != null ? (
          <>
            Sex dagar för er: <b style={{ fontWeight: 600 }}>{format(totalt, ca)}</b>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>
              {[vuxna && `${vuxna} ${vuxna === 1 ? 'vuxen' : 'vuxna'}`, seniorer && `${seniorer} ${seniorer === 1 ? 'senior' : 'seniorer'}`, aldrar.length && `barn ${aldrar.join(', ').replace(/, ([^,]*)$/, ' och $1')} år`].filter(Boolean).join(', ')}, start {vecka ? `${vecka.namn}, vecka ${vecka.vecka}` : '27 feb'}.
            </div>
            {nat != null && nat < totalt ? (
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
                {format(nat, ca)} om ni köper på nätet senast {natet.senast}.
              </div>
            ) : null}
          </>
        ) : vuxen == null ? (
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
            Den veckan vet vi inte vad kortet kostar.{saknas ? ` ${saknas}` : ''}
          </span>
        ) : (
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
            {ar9 ? `Vi vet inte vad kortet kostar för barn som är ${okand} år. Se ortens egen prissida.`
              : `Barnpriset den veckan vet vi inte. Välj vecka 9 eller se ortens egen prissida.`}
          </span>
        )}
      </div>
    </div>
  )
}
