// Svaret överst på /resa/<ort>: hur man tar sig dit från Stockholm,
// Göteborg och Malmö, som vanlig text innan planeraren. Allt renderas på
// servern, så Google läser samma svar som läsaren ser. Data: lib/tasigdit.js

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

function Fot({ data }) {
  return (
    <p style={{ ...brod, fontSize: 13.5, color: SVAG, marginTop: 14 }}>
      {data.kallor} Kontrollerat {data.kontrollerat}. Bilen är räknad från stadens centrum.{' '}
      <a href="#planera" style={{ color: ACCENT, textDecoration: 'none' }}>Räkna från din egen adress ›</a>
    </p>
  )
}

/** Ett kort per stad, svaret som första mening. Allt syns, så Google läser samma svar som läsaren. */
function Korten({ data, namn }) {
  return (
    <>
      <p style={{ ...brod, fontSize: 15, marginBottom: 14 }}>
        Från{' '}
        {data.stader.map((st, i) => (
          <span key={st.stad}>
            {i > 0 && (i === data.stader.length - 1 ? ' eller ' : ', ')}
            <a href={`#fran-${st.stad.toLowerCase()}`} style={{ color: ACCENT, textDecoration: 'none' }}>{st.stad}</a>
          </span>
        ))}
      </p>
      <div className="tasig-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {data.stader.map((st) => (
          <article key={st.stad} id={`fran-${st.stad.toLowerCase()}`} style={{ scrollMarginTop: 90, background: KORT, borderRadius: 14, padding: '18px 18px 8px' }}>
            <h2 style={{ ...rubrik, fontSize: 26, marginBottom: 6 }}>Från {st.stad} till {namn}</h2>
            <p style={{ ...brod, color: TEXT, fontSize: 15.5, marginBottom: 10 }}>{st.svar}</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {st.satt.map((s) => <Rad key={s.rubrik} s={s} kompakt />)}
            </ul>
          </article>
        ))}
      </div>
      <Fot data={data} />
    </>
  )
}

export default function TaSigDit({ data, namn }) {
  return (
    <section aria-label={`Så tar du dig till ${namn}`} style={{ margin: '8px 0 40px' }}>
      <Korten data={data} namn={namn} />
    </section>
  )
}
