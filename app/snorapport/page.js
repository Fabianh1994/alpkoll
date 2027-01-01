import Link from 'next/link'
import SiteHeader from '../SiteHeader'
import SiteFooter from '../SiteFooter'
import { getSnorapport } from '../../lib/snorapport'
import { cmText } from '../../lib/snoprognos'
import { land } from '../../lib/countries'
import { SITE_URL } from '../../lib/lang'

// Var det kommer mest snö de närmaste tre dygnen.
//
// Fabian valde den avskalade versionen 2027-01-01: svaret, fem orter och
// Norden med namn. Träffsäkerhet och förklaringar står i lib/snoprognos.js
// och inte på sidan.

const titel = 'Snörapport: här kommer det mest snö | Alpkoll'
const beskrivning = 'Skidorterna som får mest nysnö de närmaste tre dygnen, i centimeter för Alperna. Och vilka orter i Sverige, Norge och Finland som får snö.'
const url = `${SITE_URL}/snorapport`

export const metadata = {
  title: titel,
  description: beskrivning,
  alternates: { canonical: url },
  openGraph: { title: titel, description: beskrivning, url, siteName: 'Alpkoll', type: 'website', locale: 'sv_SE', images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title: titel, description: beskrivning, images: ['/og-image.png'] },
}

const ACCENT = '#D4A574'
const text = { fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.6 }
const svag = { fontSize: 14, color: 'rgba(255,255,255,0.64)' }

/** "i dag kl. 11.14", eller "i går kl. 23.40" strax efter midnatt. */
function hamtadText(iso) {
  const sthlm = (d, val) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', ...val }).format(d)
  const d = new Date(iso)
  const klocka = sthlm(d, { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
  return `${sthlm(d) === sthlm(new Date()) ? 'i dag' : 'i går'} kl.\u00a0${klocka}`
}

function Rad({ ort, forst }) {
  return (
    <li style={{ borderTop: forst ? 'none' : '1px solid rgba(255,255,255,0.06)' }}>
      <Link href={`/resort/${ort.slug}`} className="sno-rad" style={{ ...text, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 18px', color: '#f0ece4', textDecoration: 'none' }}>
        <span>
          <span style={{ color: ACCENT, fontWeight: 600 }}>{ort.namn} ›</span>{' '}
          <span style={svag}>{land(ort.land)}</span>
          {ort.regn >= 8 && <span style={{ ...svag, display: 'block' }}>Regn längst ner</span>}
        </span>
        <span style={{ color: ACCENT, fontWeight: 600, whiteSpace: 'nowrap' }}>{cmText(ort.spann)}</span>
      </Link>
    </li>
  )
}

const lista = { listStyle: 'none', margin: 0, padding: 0 }

export default async function Snorapport() {
  const r = await getSnorapport()

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />
      <style>{`
        .sno-rad:hover { background: rgba(255,255,255,0.03); }
        .sno-rad:focus-visible, .sno-alla summary:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: -2px; }
        .sno-alla summary { list-style: none; cursor: pointer; }
        .sno-alla summary::-webkit-details-marker { display: none; }
        .sno-alla .farre, .sno-alla[open] .fler { display: none; }
        .sno-alla[open] .farre { display: inline; }
      `}</style>

      <main style={{ padding: '120px clamp(20px, 4vw, 64px) 100px', maxWidth: 820, margin: '0 auto', boxSizing: 'content-box' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(40px, 6vw, 56px)', fontWeight: 400, letterSpacing: '0.03em', lineHeight: 1.05, margin: '0 0 18px' }}>
          Var kommer det mest snö?
        </h1>

        {!r ? (
          <p style={{ ...text, fontSize: 19 }}>Prognosen går inte att hämta just nu. Prova igen om en stund.</p>
        ) : (
          <>
            <p style={{ ...text, fontSize: 'clamp(18px, 2.2vw, 21px)', lineHeight: 1.5, textWrap: 'pretty', margin: '0 0 28px' }}>{r.svar}</p>

            <div style={{ background: '#1c1a17', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, overflow: 'hidden' }}>
              <ul style={lista}>{r.alperna.slice(0, 5).map((o, i) => <Rad key={o.slug} ort={o} forst={i === 0} />)}</ul>
              {r.alperna.length > 5 && (
                <details className="sno-alla">
                  <summary style={{ ...text, color: ACCENT, padding: '12px 18px', borderTop: '1px solid rgba(255,255,255,0.06)' }}><span className="fler">Visa alla {r.alperna.length} orter ›</span><span className="farre">Visa färre</span></summary>
                  <ul style={lista}>{r.alperna.slice(5).map((o) => <Rad key={o.slug} ort={o} />)}</ul>
                </details>
              )}
            </div>

            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 400, letterSpacing: '0.03em', margin: '56px 0 12px' }}>Sverige, Norge och Finland</h2>
            {r.norden.map((g) => (
              <p key={g.niva} style={{ ...text, margin: '0 0 10px' }}>
                <strong style={{ fontWeight: 600 }}>{g.niva[0].toUpperCase() + g.niva.slice(1)} snö:</strong>{' '}
                {g.orter.map((o, i) => (
                  <span key={o.slug}>
                    {i > 0 && (i === g.orter.length - 1 ? ' och ' : ', ')}
                    <Link href={`/resort/${o.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>{o.namn}</Link>
                  </span>
                ))}
              </p>
            ))}

            <p style={{ ...text, ...svag, margin: '36px 0 0' }}>
              Prognos från <a href="https://api.met.no/" style={{ color: 'inherit', textDecoration: 'none' }}>norska vädertjänsten MET</a>, {hamtadText(r.hamtad)}
            </p>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
