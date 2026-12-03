import Link from 'next/link'

// Reseplaneraren på startsidan, direkt under hjältebilden. Fabian
// 2026-12-03: planeraren ska gå att hitta direkt på startsidan, inte bara
// via menyn. Bandet säger vad planeraren gör och leder till /resa, där
// Google laddas först när läsaren själv trycker eller skriver.

const GULD = '#D4A574'

const p = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: GULD, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const IKONER = {
  bil: <svg {...p}><path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" /><path d="M7 14h.01" /><path d="M17 14h.01" /><rect width="18" height="8" x="3" y="10" rx="2" /><path d="M5 18v2" /><path d="M19 18v2" /></svg>,
  tag: <svg {...p}><rect x="6" y="3" width="12" height="13" rx="3" /><path d="M6 10h12" /><circle cx="9" cy="13" r=".6" /><circle cx="15" cy="13" r=".6" /><path d="M8 20l2-4M16 20l-2-4" /></svg>,
  flyg: <svg {...p}><path d="M10.5 13.5 3 11l1.5-1.5 7.5 1L16 6.5c1-1 2.5-1.5 3-1s0 2-1 3L14 12.5l1 7.5-1.5 1.5-2.5-7.5L7.5 17l.5 2.5-1 1L5.5 18 3 16.5l1-1 2.5.5z" /></svg>,
}

/** En tunn linje från hemmet till berget, i samma stil som ikonerna. */
function Rutt() {
  return (
    <svg viewBox="0 0 320 120" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M30 92 C 110 92, 120 30, 200 40 S 250 62, 262 62" fill="none" stroke={GULD} strokeWidth="1.6" strokeDasharray="5 6" strokeLinecap="round" opacity="0.8" />
      <circle cx="30" cy="92" r="6" fill="#f0ece4" />
      <text x="30" y="114" textAnchor="middle" fill="rgba(240,236,228,0.6)" style={{ font: '500 13px var(--font-body)', letterSpacing: '0.08em' }}>HEMMA</text>
      <path d="M262 62 L282 30 L302 62 Z" fill="none" stroke={GULD} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M275 41 L282 47 L289 41" fill="none" stroke={GULD} strokeWidth="1.6" strokeLinejoin="round" />
      <text x="314" y="84" textAnchor="end" fill="rgba(240,236,228,0.6)" style={{ font: '500 13px var(--font-body)', letterSpacing: '0.08em' }}>SKIDORTEN</text>
    </svg>
  )
}

// Tre nya bilder att välja mellan (Fabian 2026-12-03 gillade variant 2 men
// ville se fler alternativ på bilden). Samma tunna guldlinje som ikonerna.
const ETIKETT = { fill: 'rgba(240,236,228,0.6)', style: { font: '500 13px var(--font-body)', letterSpacing: '0.08em' } }
const linje = { fill: 'none', stroke: GULD, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

/** En liten ikon från IKONER, flyttad och förminskad, med mörk platta bakom så att linjen bryts. */
function Ikon({ namn, x, y, s = 0.75 }) {
  const ikon = IKONER[namn]
  return (
    <g transform={`translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`}>
      <rect x="-2" y="-2" width="28" height="28" rx="6" fill="#1c1a17" />
      <g {...linje}>{ikon.props.children}</g>
    </g>
  )
}

function Berg({ x, y }) {
  return (
    <>
      <path d={`M${x - 20} ${y} L${x} ${y - 32} L${x + 20} ${y} Z`} {...linje} />
      <path d={`M${x - 7} ${y - 21} L${x} ${y - 15} L${x + 7} ${y - 21}`} {...linje} />
    </>
  )
}

/** B: tre vägar från hemmet till berget, en per färdsätt. */
function TreVagar() {
  return (
    <svg viewBox="0 0 320 120" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M34 90 C 90 100, 200 100, 262 72" {...linje} opacity="0.85" />
      <path d="M34 90 C 100 80, 190 72, 262 66" {...linje} strokeDasharray="2 5" opacity="0.85" />
      <path d="M34 90 C 80 20, 210 8, 262 60" {...linje} strokeDasharray="6 6" opacity="0.85" />
      <Ikon namn="flyg" x={150} y={26} />
      <Ikon namn="tag" x={150} y={78} />
      <Ikon namn="bil" x={150} y={95} s={0.7} />
      <circle cx="30" cy="90" r="6" fill="#f0ece4" />
      <text x="30" y="114" textAnchor="middle" {...ETIKETT}>HEMMA</text>
      <Berg x={282} y={74} />
      <text x="314" y="96" textAnchor="end" {...ETIKETT}>SKIDORTEN</text>
    </svg>
  )
}

/** C: resan som etapper på en rad, som tidslinjen i planeraren. */
function Etapper() {
  const nod = (x) => <circle cx={x} cy="60" r="4" fill="#1c1a17" stroke={GULD} strokeWidth="1.6" />
  return (
    <svg viewBox="0 0 320 120" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M30 60 H100" {...linje} />
      <path d="M100 60 H185" {...linje} strokeDasharray="6 6" />
      <path d="M185 60 H250" {...linje} strokeDasharray="2 5" />
      <Ikon namn="bil" x={65} y={36} />
      <Ikon namn="flyg" x={143} y={36} />
      <Ikon namn="tag" x={218} y={36} />
      <circle cx="30" cy="60" r="6" fill="#f0ece4" />
      {nod(100)}{nod(185)}
      <Berg x={270} y={68} />
      <text x="30" y="88" textAnchor="middle" {...ETIKETT}>HEMMA</text>
      <text x="100" y="88" textAnchor="middle" {...ETIKETT}>BYTE</text>
      <text x="185" y="88" textAnchor="middle" {...ETIKETT}>BYTE</text>
      <text x="314" y="88" textAnchor="end" {...ETIKETT}>SKIDORTEN</text>
    </svg>
  )
}

/** D: en slingrig väg genom fjällen fram till stugan. */
function Fjallvagen() {
  return (
    <svg viewBox="0 0 320 120" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M128 78 L176 22 L206 52 L232 30 L300 82" {...linje} opacity="0.9" />
      <path d="M164 35 L176 39 L188 35" {...linje} opacity="0.9" />
      <path d="M223 39 L232 43 L241 39" {...linje} opacity="0.9" />
      <path d="M30 100 C 80 100, 90 92, 140 96 S 200 104, 232 92" {...linje} strokeDasharray="5 6" opacity="0.85" />
      <path d="M236 92 v-12 l9 -8 l9 8 v12 Z" {...linje} />
      <path d="M242 92 v-6 h6 v6" {...linje} />
      <circle cx="30" cy="100" r="6" fill="#f0ece4" />
      <text x="30" y="118" textAnchor="middle" {...ETIKETT}>HEMMA</text>
      <text x="245" y="112" textAnchor="middle" {...ETIKETT}>SKIDORTEN</text>
    </svg>
  )
}

const BILDER = { rutt: Rutt, vagar: TreVagar, etapper: Etapper, fjall: Fjallvagen }

// Snabbval i variant 2: två fjällorter och två alporter som många söker på.
const SNABBVAL = [['salen', 'Sälen'], ['are', 'Åre'], ['trysil', 'Trysil'], ['st-anton', 'St. Anton']]

// variant (tre förslag till Fabian 2026-12-03, det valda blir kvar):
// 1 kortet som det är, 2 med snabbval av orter, 3 kortet syns på mobilens första skärm.
export default function ResaBand({ antal, variant = '1', bild = 'rutt' }) {
  const Bild = BILDER[bild] || Rutt
  return (
    <section id="reseplanerare" aria-labelledby="resaband-rubrik" style={{ padding: '28px clamp(16px, 4vw, 64px) 0' }}>
      <div className={`resaband resaband-v${variant}`}>
        <div className="resaband-text">
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600, color: GULD, letterSpacing: '0.2em', textTransform: 'uppercase', margin: '0 0 8px' }}>Reseplanerare</p>
          <h2 id="resaband-rubrik" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1, letterSpacing: '0.02em', color: '#f0ece4', margin: '0 0 10px' }}>
            Hur lång är resan från dig?
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.6, color: 'rgba(240,236,228,0.68)', margin: '0 0 16px', maxWidth: 520 }}>
            Skriv var du bor, välj en av våra {antal} skidorter och se resan dit med bil, tåg och flyg.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {/* Bara knappen är länken; ::after sträcker trycket över hela kortet. */}
            <Link href="/resa" className="resaband-knapp resa-strackt">Skriv din adress ›</Link>
            {/* Bilder med egna färdsättsikoner behöver inte raden bredvid knappen. */}
            {bild !== 'etapper' && bild !== 'vagar' && <span className="resaband-ikoner" style={{ display: 'flex', gap: 12 }}>{IKONER.bil}{IKONER.tag}{IKONER.flyg}</span>}
          </div>
          {variant === '2' && (
            <div className="resaband-snabb">
              <span className="resaband-snabb-text" style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(240,236,228,0.6)' }}>Eller börja med</span>
              {SNABBVAL.map(([slug, namn]) => (
                <Link key={slug} href={`/resa?ort=${slug}`} className="resaband-chip" aria-label={`Planera resan till ${namn}`}>{namn}</Link>
              ))}
            </div>
          )}
        </div>
        <div className="resaband-bild"><Bild /></div>
      </div>
      <style>{`
        #reseplanerare { scroll-margin-top: 80px; }
        .resaband { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 24px; max-width: 1320px; margin: 0 auto; padding: 26px clamp(20px, 3vw, 40px); background: #1c1a17; border: 1px solid rgba(212,165,116,0.35); border-radius: 12px; transition: border-color .2s; }
        .resaband:hover { border-color: rgba(212,165,116,0.7); }
        .resa-strackt::after { content: ''; position: absolute; inset: 0; border-radius: 12px; }
        .resa-strackt:focus-visible { outline: 2px solid ${GULD}; outline-offset: 3px; }
        .resaband-knapp { display: inline-block; padding: 13px 26px; border-radius: 3px; background: ${GULD}; color: #121110; font: 600 13px var(--font-body); letter-spacing: .1em; text-transform: uppercase; text-decoration: none; transition: background .2s; }
        .resaband:hover:not(:has(.resaband-chip:hover)) .resaband-knapp { background: #e0b68a; }
        .resaband-bild { max-width: 420px; justify-self: center; width: 100%; }
        .resaband-snabb { position: relative; z-index: 1; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
        .resaband-chip { display: inline-flex; align-items: center; min-height: 44px; box-sizing: border-box; padding: 10px 16px; border-radius: 999px; border: 1px solid rgba(212,165,116,0.45); color: #f0ece4; font: 500 13px var(--font-body); text-decoration: none; background: #1c1a17; }
        .resaband-chip:hover { border-color: ${GULD}; }
        .resaband-chip:focus-visible { outline: 2px solid ${GULD}; outline-offset: 2px; }
        @media (max-width: 700px) {
          .resaband { grid-template-columns: 1fr; gap: 6px; padding: 20px 18px 16px; }
          .resaband-v3 .resaband-bild { display: none; }
          .resaband-v3 { padding-top: 18px; }
          .resaband-bild { justify-self: stretch; max-width: none; height: 84px; margin-top: 10px; }
          .resaband-ikoner { display: none !important; }
          .resaband-snabb-text { flex-basis: 100%; }
          .resaband-knapp { width: 100%; text-align: center; }
        }
      `}</style>
    </section>
  )
}
