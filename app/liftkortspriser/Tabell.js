'use client'

// Prislistans tabell, sorterbar.
//
// Sidan räknar fram allt på servern och skickar hit färdiga rader; här
// sker bara sorteringen. Större kort följer sin ort och räknas aldrig in
// i ordningen — de är ett tillval, inte en egen rad att jämföra.

import { Fragment, useState } from 'react'
import Link from 'next/link'

const ACCENT = '#D4A574'
const kort = { background: '#1c1a17', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10 }
const etikett = {
  fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500,
  color: 'rgba(255,255,255,0.52)', letterSpacing: '0.12em', textTransform: 'uppercase',
}
// Ortnamnet står kvar när tabellen rullas i sidled på mobilen.
const klistrad = { position: 'sticky', left: 0, background: '#1c1a17', zIndex: 1 }
const siffra = {
  fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'rgba(255,255,255,0.55)',
  padding: '14px 12px', textAlign: 'right', whiteSpace: 'nowrap',
}
const underrad = { fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'rgba(255,255,255,0.54)', marginTop: 3 }

// `stigande` är den riktning en kolumn får vid första klicket: priser
// billigast först, kilometer störst först.
const KOLUMNER = [
  { nyckel: 'namn', rubrik: 'Skidort', stigande: true },
  { nyckel: 'dag', rubrik: 'Dagskort', stigande: true, dold: true },
  { nyckel: 'vecka', rubrik: 'Sex dagar', stigande: true },
  { nyckel: 'perDag', rubrik: 'Per dag', stigande: true, dold: true },
  { nyckel: 'barn', rubrik: 'Barn och senior', stigande: true, dold: true },
  { nyckel: 'km', rubrik: 'Km', stigande: false, dold: true },
  { nyckel: 'perKm', rubrik: 'Per km pist', mobil: 'Per km', stigande: true },
]

const SNABBVAL = [
  { etikett: 'Billigast', nyckel: 'vecka', stigande: true },
  { etikett: 'Dyrast', nyckel: 'vecka', stigande: false },
  { etikett: 'Mest pist för pengarna', nyckel: 'perKm', stigande: true },
  { etikett: 'Mest pist', nyckel: 'km', stigande: false },
  { etikett: 'A–Ö', nyckel: 'namn', stigande: true },
]

// `id` jämförs mot radens `omrade`, som sidan sätter från det engelska
// landsfältet. Etiketten styr aldrig urvalet.
const ALLA = 'alla'
const OMRADEN = [
  { id: ALLA, etikett: 'Alla' },
  { id: 'sverige', etikett: 'Sverige' },
  { id: 'norge', etikett: 'Norge' },
  { id: 'finland', etikett: 'Finland' },
  { id: 'alperna', etikett: 'Alperna' },
]

// Per dag och per km kommer som tal; samma tusentalsavgränsning som
// beloppen sidan formaterar på servern ("1 150 kr", inte "1150 kr").
function krTal(n) {
  return `${String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0kr`
}

// Veckans pris i kronor, eller null när vi inte vet.
const veckansTal = (rad, vi) => rad.veckor?.[vi]?.tal ?? null
const perKmFor = (rad, vi) => (rad.kmPris && veckansTal(rad, vi) ? Math.round(veckansTal(rad, vi) / rad.kmPris) : null)
const perDagFor = (rad, vi) => (veckansTal(rad, vi) ? Math.round(veckansTal(rad, vi) / 6 / 10) * 10 : null)

function varde(rad, nyckel, vi) {
  switch (nyckel) {
    case 'namn': return rad.namn
    case 'dag': return rad.dagTal
    case 'vecka':
    case 'perDag': return veckansTal(rad, vi)
    case 'km': return rad.km
    case 'perKm': return perKmFor(rad, vi)
    case 'barn': return rad.barnVeckorTal ? rad.barnVeckorTal[vi] : vi === 3 ? (rad.barnTal ?? null) : null
    default: return null
  }
}

// Barnets pris den valda veckan, eller null. Stort-raderna saknar barnVeckor.
const barnKr = (r, vi) => (r.barnVeckor ? r.barnVeckor[vi] : vi === 3 ? r.barn?.pris?.kr : null)

// På mobilen ryms bara ort, sex dagar och per km. Resten står under namnet.
function detaljer(r, vi = 3) {
  return [
    r.veckor?.[vi]?.forkop && `På nätet i förväg ${r.veckor[vi].forkop}`,
    r.natpris && 'pris på nätet',
    vi === 3 && r.dag && `Dagskort ${r.dag.kr}`,
    r.barn && barnKr(r, vi) && `Barn ${r.barn.alder} ${barnKr(r, vi)}`,
    r.barn && barnKr(r, vi) && r.barn.senior,
    r.barn?.gratis,
    r.kmText,
    r.sasong && r.sasong !== '26/27' && `pris ${r.sasong}`,
  ].filter(Boolean).join(' · ')
}

const CSS = `
  .lk-ort .lk-pil { color: ${ACCENT}; margin-left: 6px; font-weight: 600; display: inline-block; transition: transform 0.15s; }
  .lk-ort:hover { color: ${ACCENT} !important; }
  .lk-ort:hover .lk-pil, .lk-ort:focus-visible .lk-pil { transform: translateX(3px); }
  @media (prefers-reduced-motion: reduce) { .lk-ort .lk-pil { transition: none; } }
  .lk-mobil { display: none; }
  .lk-tabell { min-width: 760px; }
  @media (max-width: 640px) {
    .lk-dold { display: none; }
    .lk-mobil { display: block; }
    .lk-tabell { min-width: 0; }
    .lk-tabell td, .lk-tabell th { padding-left: 7px !important; padding-right: 7px !important; }
    .lk-tabell td:first-child, .lk-tabell th:first-child { padding-left: 10px !important; }
    .lk-chip { padding: 9px 13px !important; font-size: 12.5px !important; }
    .lk-gruppnamn { display: none; }
    .lk-nr { display: none; }
    .lk-tabell td:nth-child(2), .lk-tabell th:nth-child(2) { padding-left: 12px !important; }
    .lk-tabell th button { padding: 14px 7px !important; letter-spacing: 0.06em !important; }
    .lk-lang { display: none; }
    .lk-kort { display: inline !important; }
  }
`

function chip(vald) {
  return {
    fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500,
    padding: '11px 16px', borderRadius: 999, cursor: 'pointer',
    border: `1px solid ${vald ? ACCENT : 'rgba(255,255,255,0.12)'}`,
    background: vald ? 'rgba(212,165,116,0.14)' : 'transparent',
    color: vald ? ACCENT : 'rgba(255,255,255,0.7)',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
  }
}

const grupp = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }
const gruppnamn = { ...etikett, marginRight: 4, minWidth: 54 }

function sortera(rader, nyckel, stigande, vi) {
  return [...rader].sort((a, b) => {
    const x = varde(a, nyckel, vi)
    const y = varde(b, nyckel, vi)
    // Saknade värden hamnar sist åt båda hållen.
    if (x == null && y == null) return 0
    if (x == null) return 1
    if (y == null) return -1
    const skillnad = typeof x === 'string' ? x.localeCompare(y, 'sv') : x - y
    return stigande ? skillnad : -skillnad
  })
}

// Startveckan som visas från början: sportlovsveckan, databasens pris.
const REFERENS = 3

export default function Tabell({ rader, pristyp, veckor = [], valbara = [] }) {
  const [ordning, setOrdning] = useState({ nyckel: 'vecka', stigande: true })
  const [omrade, setOmrade] = useState(ALLA)
  const [vi, setVi] = useState(REFERENS)
  const urval = omrade === ALLA ? rader : rader.filter((r) => r.omrade === omrade)
  const sorterade = sortera(urval, ordning.nyckel, ordning.stigande, vi)
  const vald = veckor[vi]
  const saknade = urval.filter((r) => !r.veckor?.[vi])

  const klickaKolumn = (k) => {
    setOrdning((o) => (o.nyckel === k.nyckel ? { ...o, stigande: !o.stigande } : { nyckel: k.nyckel, stigande: k.stigande }))
  }

  return (
    <>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '0 0 16px' }}>
        <div role="group" aria-label="Sortera tabellen" style={grupp}>
          <span className="lk-gruppnamn" style={gruppnamn} aria-hidden="true">Sortera</span>
          {SNABBVAL.map((v) => {
            const vald = ordning.nyckel === v.nyckel && ordning.stigande === v.stigande
            return (
              <button key={v.etikett} type="button" aria-pressed={vald} className="lk-chip" style={chip(vald)}
                onClick={() => setOrdning({ nyckel: v.nyckel, stigande: v.stigande })}
              >{v.etikett}</button>
            )
          })}
        </div>
        {valbara.length > 1 && (
          <div role="group" aria-label="Vecka" style={grupp}>
            <span className="lk-gruppnamn" style={gruppnamn} aria-hidden="true">Start</span>
            {valbara.map((i) => (
              <button key={veckor[i].datum} type="button" aria-pressed={vi === i} className="lk-chip" style={chip(vi === i)}
                onClick={() => setVi(i)}
              >{veckor[i].namn}{veckor[i].vecka ? ` · v${veckor[i].vecka}` : ''}</button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Visa skidorter i" style={grupp}>
          <span className="lk-gruppnamn" style={gruppnamn} aria-hidden="true">Visa</span>
          {OMRADEN.map((o) => (
            <button key={o.id} type="button" aria-pressed={omrade === o.id} className="lk-chip" style={chip(omrade === o.id)}
              onClick={() => setOmrade(o.id)}
            >{o.etikett}</button>
          ))}
        </div>
      </div>

      {vald && (
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#f0ece4', margin: '4px 0 8px' }}>
          Sex dagar från lördag {vald.namn.replace('jan', 'januari').replace('feb', 'februari')} 2027{vald.lov ? `, ${vald.lov}` : ''}.
          {saknade.length > 0 && (
            <span style={{ display: 'block', fontSize: 12.5, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
              Står sist, utan pris den här veckan: {saknade.map((r) => `${r.namn}${r.saknas ? ` (${r.saknas.replace(/\.$/, '').replace(/^Vi /, 'vi ')})` : ''}`).join(', ')}.
            </span>
          )}
        </p>
      )}
      <p style={{ ...underrad, fontSize: 12.5, lineHeight: 1.6, margin: '0 0 12px' }}>
        {pristyp}{vi !== REFERENS ? ' Dagskortet visas bara för vecka 9.' : ''}{' '}
        Priser med <b style={{ fontWeight: 500, color: 'rgba(255,255,255,0.75)' }}>ca</b> är omräknade till kronor. Streck under Per km: kortet gäller flera områden som man inte kan åka mellan med lift, så ett pris per kilometer blir missvisande.
      </p>

      <div style={{ ...kort, overflowX: 'auto', marginBottom: 18 }}>
        <table className="lk-tabell" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th className="lk-nr" style={{ ...etikett, padding: '16px 6px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)' }} />
              {KOLUMNER.map((k, i) => {
                const aktiv = ordning.nyckel === k.nyckel
                return (
                  <th
                    key={k.nyckel}
                    className={k.dold ? 'lk-dold' : undefined}
                    aria-sort={aktiv ? (ordning.stigande ? 'ascending' : 'descending') : 'none'}
                    style={{
                      padding: 0, textAlign: i === 0 ? 'left' : 'right',
                      borderBottom: '1px solid rgba(255,255,255,0.07)',
                      ...(i === 0 ? klistrad : null),
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => klickaKolumn(k)}
                      style={{
                        ...etikett, color: aktiv ? ACCENT : etikett.color,
                        background: 'none', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                        padding: '16px 12px', width: '100%', textAlign: 'inherit',
                      }}
                    >
                      {k.mobil ? <><span className="lk-lang">{k.rubrik}</span><span className="lk-kort" style={{ display: 'none' }}>{k.mobil}</span></> : k.rubrik}
                      <span aria-hidden="true" style={{ display: 'inline-block', width: 12, marginLeft: 4, opacity: aktiv ? 1 : 0.3 }}>
                        {aktiv ? (ordning.stigande ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                )
              })}
              <th className="lk-dold" style={{ ...etikett, textAlign: 'right', padding: '16px 16px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.07)', whiteSpace: 'nowrap' }}>Säsong</th>
            </tr>
          </thead>
          <tbody>
            {sorterade.map((rad, i) => (
              <Fragment key={rad.slug}>
                <tr style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <td className="lk-nr" style={{ ...siffra, fontSize: 12, color: 'rgba(255,255,255,0.47)', padding: '14px 6px 14px 14px', width: 30 }}>{i + 1}</td>
                  <td style={{ padding: '14px 12px', ...klistrad }}>
                    <Link href={`/resort/${rad.slug}`} className="lk-ort" style={{
                      fontFamily: 'var(--font-body)', fontSize: 14.5, fontWeight: 500,
                      color: '#f0ece4', textDecoration: 'none', transition: 'color 0.15s',
                    }}>{rad.namn}<span className="lk-pil" aria-hidden="true">›</span></Link>
                    <div style={underrad}>{rad.land}{rad.kortnamn ? ` · ${rad.kortnamn}` : ''}</div>
                    <div className="lk-mobil" style={underrad}>{detaljer(rad, vi)}</div>
                  </td>
                  <td className="lk-dold" style={siffra}>{vi === REFERENS && rad.dag ? rad.dag.kr : '—'}</td>
                  <td style={{ ...siffra, color: '#f0ece4' }}>
                    {rad.veckor?.[vi] ? <>
                      <div style={{ fontSize: 15, fontWeight: 600 }}>{rad.veckor[vi].kr}</div>
                      {rad.veckor[vi].ursprung && <div style={underrad}>{rad.veckor[vi].ursprung}</div>}
                      {rad.natpris && <div className="lk-dold" style={underrad}>pris på nätet</div>}
                      {rad.veckor[vi].forkop && <div className="lk-dold" style={{ ...underrad, color: 'rgba(212,165,116,0.85)' }}>på nätet i förväg {rad.veckor[vi].forkop}</div>}
                    </> : <>
                      <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.45)' }}>—</div>
                      {rad.saknas && <div style={{ ...underrad, whiteSpace: 'normal', maxWidth: 150, marginLeft: 'auto' }}>{rad.saknas}</div>}
                    </>}
                  </td>
                  <td className="lk-dold" style={siffra}>{perDagFor(rad, vi) ? krTal(perDagFor(rad, vi)) : '—'}</td>
                  <td className="lk-dold" style={siffra}>
                    {rad.barn && barnKr(rad, vi) ? <>
                      {barnKr(rad, vi)}<div style={underrad}>{rad.barn.alder}</div>
                      {rad.barn.gratis && <div style={underrad}>{rad.barn.gratis}</div>}
                      {rad.barn.senior && <div style={underrad}>{rad.barn.senior}</div>}
                    </> : '—'}
                  </td>
                  <td className="lk-dold" style={siffra}>{rad.kmText || '—'}</td>
                  <td style={{ ...siffra, color: ACCENT, fontWeight: 600 }}>{perKmFor(rad, vi) ? krTal(perKmFor(rad, vi)) : '—'}</td>
                  <td className="lk-dold" style={{ ...siffra, paddingRight: 16 }}>
                    <span style={{
                      fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 500, letterSpacing: '0.04em',
                      padding: '4px 9px', borderRadius: 4,
                      background: rad.sasong === '26/27' ? 'rgba(212,165,116,0.12)' : 'rgba(255,255,255,0.05)',
                      color: rad.sasong === '26/27' ? ACCENT : 'rgba(255,255,255,0.61)',
                    }}>{rad.sasong}</span>
                  </td>
                </tr>
                {rad.stort && vi === REFERENS && (
                  <tr>
                    <td className="lk-nr" />
                    <td style={{ padding: '0 12px 14px 22px', verticalAlign: 'top', ...klistrad }}>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
                        <span aria-hidden="true" style={{ color: ACCENT }}>↳ </span>Större kort: {rad.stort.namn}
                      </div>
                      <div className="lk-dold" style={{ ...underrad, maxWidth: 240 }}>{rad.stort.galler}</div>
                      <div className="lk-mobil" style={underrad}>{detaljer(rad.stort)}</div>
                    </td>
                    <td className="lk-dold" style={{ ...siffra, paddingTop: 0, verticalAlign: 'top' }}>{rad.stort.dag ? rad.stort.dag.kr : '—'}</td>
                    <td style={{ ...siffra, paddingTop: 0, verticalAlign: 'top', color: 'rgba(255,255,255,0.82)' }}>
                      <div>{rad.stort.pris.kr}</div>
                      {rad.stort.pris.ursprung && <div style={underrad}>{rad.stort.pris.ursprung}</div>}
                    </td>
                    <td className="lk-dold" style={{ ...siffra, paddingTop: 0, verticalAlign: 'top' }}>{rad.stort.perDag ? krTal(rad.stort.perDag) : '—'}</td>
                    <td className="lk-dold" />
                    <td className="lk-dold" style={{ ...siffra, paddingTop: 0, verticalAlign: 'top' }}>{rad.stort.kmText || '—'}</td>
                    <td style={{ ...siffra, paddingTop: 0, verticalAlign: 'top', color: 'rgba(212,165,116,0.75)' }}>{rad.stort.perKm ? krTal(rad.stort.perKm) : '—'}</td>
                    <td className="lk-dold" />
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
