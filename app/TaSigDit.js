// Guiden /ta-sig-till-<ort>: hur man tar sig dit från Stockholm, Göteborg
// och Malmö. Allt renderas på servern, så Google läser samma svar som
// läsaren ser. Data: lib/tasigdit.js.
//
// Flödet (Fabian 2026-12-09): välj stad, läs ditt kort, boka hos bolaget
// eller räkna exakt från din adress i planeraren, och sedan boende och
// liftkort. Planeraren länkar inte tillbaka hit.

import Link from 'next/link'
import Partnerlank from './Partnerlank'
import { Ikon } from './resa/Ikon'

const TEXT = '#f0ece4'
const MATT = 'rgba(240,236,228,0.62)'
const SVAG = 'rgba(240,236,228,0.45)'
const ACCENT = '#D4A574'
const KORT = '#1c1a17'
const LINJE = 'rgba(240,236,228,0.1)'

const rubrik = { fontFamily: 'var(--font-heading)', fontWeight: 400, letterSpacing: '0.03em', color: TEXT, margin: 0 }
const brod = { fontFamily: 'var(--font-body)', color: MATT, lineHeight: 1.6, margin: 0 }
const lankStil = { color: ACCENT, textDecoration: 'none', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14.5, display: 'inline-block', padding: '8px 0' }

function Rad({ s, slug, stad }) {
  return (
    <li style={{ display: 'grid', gridTemplateColumns: '22px 1fr', gap: '0 12px', padding: '10px 0 4px', borderTop: `1px solid ${LINJE}` }}>
      <span style={{ paddingTop: 2 }}><Ikon satt={s.typ} farg={ACCENT} storlek={18} /></span>
      <div>
        <p style={{ ...brod, color: TEXT, fontSize: 15.5 }}>
          <strong style={{ fontWeight: 600 }}>{s.rubrik}</strong>
          {s.tid && <span>{` · ${s.tid}`}</span>}
          {s.pris && <span style={{ color: MATT }}>{` · ${s.pris}`}</span>}
        </p>
        <p style={{ ...brod, fontSize: 14.5 }}>{s.detalj}</p>
        {s.nackdel && <p style={{ ...brod, fontSize: 14.5, color: SVAG }}>{s.nackdel}</p>}
        {s.lank && (
          <Partnerlank partner="direkt" sid={`tasigdit-${stad}-${s.lank.id || s.typ}-${slug}`} sok={{ url: s.lank.url }} markning={null} style={lankStil}>
            {s.lank.text} ›
          </Partnerlank>
        )}
      </div>
    </li>
  )
}

/** "Var åker du ifrån?" Länkar till varje stads kort; alla kort syns ändå, så Google läser allt. */
function Stadsval({ stader }) {
  const chip = { display: 'inline-block', padding: '10px 18px', borderRadius: 999, border: `1px solid ${ACCENT}`, color: TEXT, textDecoration: 'none', fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 500 }
  return (
    <nav aria-label="Välj stad" style={{ margin: '0 0 22px' }}>
      <p style={{ ...brod, color: TEXT, fontSize: 17, marginBottom: 10 }}>Var åker du ifrån?</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {stader.map((st) => <a key={st.id} href={`#fran-${st.id}`} style={chip}>{st.stad}</a>)}
      </div>
    </nav>
  )
}

function Nasta({ namn, slug, varBo }) {
  const kort = { background: KORT, borderRadius: 14, padding: '18px 18px', textDecoration: 'none', display: 'block' }
  const rader = [
    { href: `/resa/${slug}`, rubrik: 'Räkna från din adress', text: `Skriv var du bor, så räknar planeraren resan dörr till dörr med bil, tåg och flyg.` },
    varBo && { href: varBo, rubrik: 'Var ska ni bo?', text: `Områdena i ${namn} och vilka som hyr ut där.` },
    { href: `/resort/${slug}`, rubrik: 'Vad kostar liftkortet?', text: `Liftkort, backar och säsong i ${namn}.` },
  ].filter(Boolean)
  return (
    <section aria-label="Nästa steg" style={{ marginTop: 40 }}>
      <h2 style={{ ...rubrik, fontSize: 30, marginBottom: 14 }}>Nästa steg</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        {rader.map((r) => (
          <Link key={r.href} href={r.href} style={kort}>
            <span style={{ ...rubrik, fontSize: 24, display: 'block', marginBottom: 4 }}>{r.rubrik} <span style={{ color: ACCENT }}>›</span></span>
            <span style={{ ...brod, fontSize: 14.5, display: 'block' }}>{r.text}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default function TaSigDit({ data, namn, slug, varBo }) {
  return (
    <>
      <Stadsval stader={data.stader} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {data.stader.map((st) => (
          <article key={st.id} id={`fran-${st.id}`} style={{ scrollMarginTop: 90, background: KORT, borderRadius: 14, padding: '18px 18px 8px' }}>
            <h2 style={{ ...rubrik, fontSize: 26, marginBottom: 6 }}>Från {st.stad} till {namn}</h2>
            <p style={{ ...brod, color: TEXT, fontSize: 15.5, marginBottom: 10 }}>{st.svar}</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {st.satt.map((s) => <Rad key={s.rubrik} s={s} slug={slug} stad={st.id} />)}
            </ul>
          </article>
        ))}
      </div>
      <p style={{ ...brod, fontSize: 13.5, color: SVAG, marginTop: 14 }}>
        {data.kallor} Kontrollerat {data.kontrollerat}. Bilen är räknad från stadens centrum.
      </p>
      <Nasta namn={namn} slug={slug} varBo={varBo} />
    </>
  )
}
