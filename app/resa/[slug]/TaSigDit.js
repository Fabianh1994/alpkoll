'use client'

// Svaret överst på /resa/<ort>: hur man tar sig dit från Stockholm,
// Göteborg och Malmö, som vanlig text innan planeraren. Allt renderas på
// servern, så Google läser samma svar som läsaren ser. Data: lib/tasigdit.js

import { useState } from 'react'
import { Ikon } from '../Reseplanerare'

const TEXT = '#f0ece4'
const MATT = 'rgba(240,236,228,0.62)'
const SVAG = 'rgba(240,236,228,0.45)'
const ACCENT = '#D4A574'
const KORT = '#1c1a17'
const LINJE = 'rgba(240,236,228,0.1)'

const rubrik = { fontFamily: 'var(--font-heading)', fontWeight: 400, letterSpacing: '0.03em', color: TEXT, margin: 0 }
const brod = { fontFamily: 'var(--font-body)', color: MATT, lineHeight: 1.6, margin: 0 }

function Rad({ s, kompakt }) {
  return (
    <li style={{ display: 'grid', gridTemplateColumns: '22px 1fr', gap: '0 12px', padding: kompakt ? '10px 0' : '12px 0', borderTop: `1px solid ${LINJE}` }}>
      <span style={{ paddingTop: 2 }}><Ikon satt={s.typ} farg={ACCENT} storlek={18} /></span>
      <div>
        <p style={{ ...brod, color: TEXT, fontSize: 15.5 }}>
          <strong style={{ fontWeight: 600 }}>{s.rubrik}</strong>
          {s.tid && <span>{` · ${s.tid}`}</span>}
          {s.pris && <span style={{ color: MATT }}>{` · ${s.pris}`}</span>}
        </p>
        <p style={{ ...brod, fontSize: 14.5 }}>{s.detalj}</p>
        {s.nackdel && <p style={{ ...brod, fontSize: 14.5, color: SVAG }}>{s.nackdel}</p>}
      </div>
    </li>
  )
}

function Fot({ data, namn }) {
  return (
    <p style={{ ...brod, fontSize: 13.5, color: SVAG, marginTop: 14 }}>
      {data.kallor} Kontrollerat {data.kontrollerat}. Bilen är räknad från stadens centrum.{' '}
      <a href="#planera" style={{ color: ACCENT, textDecoration: 'none' }}>Räkna från din egen adress ›</a>
    </p>
  )
}

/** A: ett kort per stad, svaret som första mening. */
function VariantA({ data, namn }) {
  return (
    <>
      <p style={{ ...brod, fontSize: 15, marginBottom: 14 }}><a href="#planera" style={{ color: ACCENT, textDecoration: 'none' }}>Räkna från din egen adress ↓</a></p>
      <div className="tasig-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {data.stader.map((st) => (
          <article key={st.stad} style={{ background: KORT, borderRadius: 14, padding: '18px 18px 8px' }}>
            <h2 style={{ ...rubrik, fontSize: 26, marginBottom: 6 }}>Från {st.stad} till {namn}</h2>
            <p style={{ ...brod, color: TEXT, fontSize: 15.5, marginBottom: 10 }}>{st.svar}</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {st.satt.map((s) => <Rad key={s.typ} s={s} kompakt />)}
            </ul>
          </article>
        ))}
      </div>
      <Fot data={data} namn={namn} />
    </>
  )
}

/** B: en jämförelse, sätt mot stad, restid i rutorna. */
function VariantB({ data, namn }) {
  const typer = [['bil', 'Bil'], ['tag', 'Tåg och buss'], ['buss', 'Buss'], ['flyg', 'Flyg']]
  const cell = (st, typ) => st.satt.find((s) => s.typ === typ)
  return (
    <>
      <ul style={{ listStyle: 'none', margin: '0 0 16px', padding: 0, display: 'grid', gap: 8 }}>
        {data.stader.map((st) => (
          <li key={st.stad} style={{ ...brod, color: TEXT, fontSize: 15.5 }}>
            <strong style={{ color: ACCENT, fontWeight: 600 }}>{st.stad}:</strong> {st.svar}
          </li>
        ))}
      </ul>
      <div style={{ overflowX: 'auto', background: KORT, borderRadius: 14 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560, fontFamily: 'var(--font-body)' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '14px 16px', color: SVAG, fontWeight: 400, fontSize: 13 }} scope="col">Sätt</th>
              {data.stader.map((st) => <th key={st.stad} scope="col" style={{ textAlign: 'left', padding: '14px 16px', color: TEXT, fontWeight: 600, fontSize: 15 }}>Från {st.stad}</th>)}
            </tr>
          </thead>
          <tbody>
            {typer.map(([typ, namnTyp]) => (
              <tr key={typ} style={{ borderTop: `1px solid ${LINJE}` }}>
                <th scope="row" style={{ textAlign: 'left', padding: '14px 16px', verticalAlign: 'top', color: TEXT, fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap' }}>
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Ikon satt={typ} farg={ACCENT} storlek={17} />{namnTyp}</span>
                </th>
                {data.stader.map((st) => {
                  const s = cell(st, typ)
                  return (
                    <td key={st.stad} style={{ padding: '14px 16px', verticalAlign: 'top', fontSize: 14, color: MATT, lineHeight: 1.55 }}>
                      {s ? (
                        <>
                          <span style={{ color: TEXT, fontSize: 15 }}>{s.tid || '–'}</span>
                          {s.pris && <span>{` · ${s.pris}`}</span>}
                          <br />{s.detalj}
                          {s.nackdel && <><br /><span style={{ color: SVAG }}>{s.nackdel}</span></>}
                        </>
                      ) : '–'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Fot data={data} namn={namn} />
    </>
  )
}

/** C: välj stad, svaret och sätten för den staden. Alla städer finns i sidan. */
function VariantC({ data, namn }) {
  const [vald, setVald] = useState(0)
  return (
    <>
      <ul style={{ listStyle: 'none', margin: '0 0 16px', padding: 0, display: 'grid', gap: 8, maxWidth: 760 }}>
        {data.stader.map((st) => (
          <li key={st.stad} style={{ ...brod, color: TEXT, fontSize: 15.5 }}>
            <strong style={{ color: ACCENT, fontWeight: 600 }}>{st.stad}:</strong> {st.svar}
          </li>
        ))}
      </ul>
      <div role="tablist" aria-label="Var reser du ifrån?" style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {data.stader.map((st, i) => (
          <button key={st.stad} type="button" role="tab" aria-selected={vald === i} id={`tasig-${i}`} aria-controls={`tasig-panel-${i}`} onClick={() => setVald(i)}
            style={{ minHeight: 44, padding: '0 18px', borderRadius: 999, border: `1px solid ${vald === i ? ACCENT : 'rgba(240,236,228,0.2)'}`, background: vald === i ? 'rgba(212,165,116,0.14)' : 'transparent', color: vald === i ? ACCENT : TEXT, fontFamily: 'var(--font-body)', fontSize: 15, cursor: 'pointer' }}>
            Från {st.stad}
          </button>
        ))}
      </div>
      {data.stader.map((st, i) => (
        <section key={st.stad} role="tabpanel" id={`tasig-panel-${i}`} aria-labelledby={`tasig-${i}`} hidden={vald !== i} style={{ background: KORT, borderRadius: 14, padding: '18px 20px 8px', maxWidth: 760 }}>
          <h2 style={{ ...rubrik, fontSize: 24, marginBottom: 6 }}>Från {st.stad} till {namn}</h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {st.satt.map((s) => <Rad key={s.typ} s={s} />)}
          </ul>
        </section>
      ))}
      <Fot data={data} namn={namn} />
    </>
  )
}

export default function TaSigDit({ data, namn, variant = 'A' }) {
  const V = variant === 'B' ? VariantB : variant === 'C' ? VariantC : VariantA
  return (
    <section aria-label={`Så tar du dig till ${namn}`} style={{ margin: '8px 0 40px' }}>
      <V data={data} namn={namn} />
    </section>
  )
}
