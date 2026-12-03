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
      <path d="M30 92 C 110 92, 120 30, 200 40 S 248 66, 256 64" fill="none" stroke={GULD} strokeWidth="1.6" strokeDasharray="5 6" strokeLinecap="round" opacity="0.8" />
      <circle cx="30" cy="92" r="6" fill="#f0ece4" />
      <text x="30" y="114" textAnchor="middle" fill="rgba(240,236,228,0.6)" style={{ font: '500 11px var(--font-body)', letterSpacing: '0.08em' }}>HEMMA</text>
      <path d="M262 62 L282 30 L302 62 Z" fill="none" stroke={GULD} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M275 41 L282 47 L289 41" fill="none" stroke={GULD} strokeWidth="1.6" strokeLinejoin="round" />
      <text x="282" y="82" textAnchor="middle" fill="rgba(240,236,228,0.6)" style={{ font: '500 11px var(--font-body)', letterSpacing: '0.08em' }}>SKIDORTEN</text>
    </svg>
  )
}

export default function ResaBand({ antal }) {
  return (
    <section aria-labelledby="resaband-rubrik" style={{ padding: '28px clamp(16px, 4vw, 64px) 0' }}>
      <div className="resaband">
        <div className="resaband-text">
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600, color: GULD, letterSpacing: '0.2em', textTransform: 'uppercase', margin: '0 0 8px' }}>Reseplanerare</p>
          <h2 id="resaband-rubrik" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1, letterSpacing: '0.02em', color: '#f0ece4', margin: '0 0 10px' }}>
            Hur långt är det dit från dig?
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.6, color: 'rgba(240,236,228,0.68)', margin: '0 0 16px', maxWidth: 520 }}>
            Skriv var du bor och se resan med bil, tåg och flyg till alla {antal} skidorter.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {/* Bara knappen är länken; ::after sträcker trycket över hela kortet. */}
            <Link href="/resa" className="resaband-knapp resa-strackt">Planera resan ›</Link>
            <span style={{ display: 'flex', gap: 12 }}>{IKONER.bil}{IKONER.tag}{IKONER.flyg}</span>
          </div>
        </div>
        <div className="resaband-bild"><Rutt /></div>
      </div>
      <style>{`
        .resaband { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 24px; max-width: 1320px; margin: 0 auto; padding: 26px clamp(20px, 3vw, 40px); background: #1c1a17; border: 1px solid rgba(212,165,116,0.35); border-radius: 12px; transition: border-color .2s; }
        .resaband:hover { border-color: rgba(212,165,116,0.7); }
        .resa-strackt::after { content: ''; position: absolute; inset: 0; border-radius: 12px; }
        .resa-strackt:focus-visible { outline: 2px solid ${GULD}; outline-offset: 3px; }
        .resaband-knapp { display: inline-block; padding: 13px 26px; border-radius: 3px; background: ${GULD}; color: #121110; font: 600 13px var(--font-body); letter-spacing: .1em; text-transform: uppercase; text-decoration: none; transition: background .2s; }
        .resaband:hover .resaband-knapp, .kartingang:hover .resaband-knapp { background: #e0b68a; }
        .resaband-bild { max-width: 420px; justify-self: center; width: 100%; }
        @media (max-width: 700px) {
          .resaband { grid-template-columns: 1fr; gap: 6px; padding: 20px 18px 16px; }
          .resaband-bild { justify-self: stretch; max-width: none; order: -1; height: 84px; }
          .resaband-knapp { width: 100%; text-align: center; }
        }
      `}</style>
    </section>
  )
}

// ── Förslag C: kartan som ingång ──────────────────────────────────────
// Alla orter som prickar på en enkel karta, ritad här utan Google. Ett
// tryck tar läsaren till /resa.
function projicera(lat, lng) {
  // Enkel projektion över Europa: 0–400 i x för longitud -10…32, 0–300 i y för latitud 70…41.
  const x = ((lng + 10) / 42) * 400
  const y = ((70 - lat) / 29) * 300
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
}

export function KartIngang({ orter }) {
  const prickar = orter.filter((o) => Number.isFinite(o.lat) && Number.isFinite(o.lng))
  const [sx, sy] = projicera(59.33, 18.07)
  return (
    <section aria-labelledby="kartingang-rubrik" style={{ padding: '28px clamp(16px, 4vw, 64px) 0' }}>
      <div className="kartingang">
        <div className="kartingang-karta" aria-hidden="true">
          <svg viewBox="0 0 400 300" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
            {prickar.map((o) => { const [x, y] = projicera(o.lat, o.lng); return <circle key={o.slug} cx={x} cy={y} r="4" fill={GULD} opacity="0.9" /> })}
            <circle cx={sx} cy={sy} r="5" fill="#f0ece4" />
            <text x={sx + 9} y={sy + 4} fill="rgba(240,236,228,0.75)" style={{ font: '500 11px var(--font-body)' }}>Stockholm</text>
            <text x={projicera(68.5, 7)[0]} y={projicera(68.5, 7)[1]} fill="rgba(240,236,228,0.55)" style={{ font: '500 12px var(--font-body)', letterSpacing: '0.12em' }}>NORDEN</text>
            <text x={projicera(43.6, 9)[0]} y={projicera(43.6, 9)[1]} fill="rgba(240,236,228,0.55)" style={{ font: '500 12px var(--font-body)', letterSpacing: '0.12em' }}>ALPERNA</text>
          </svg>
        </div>
        <div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600, color: GULD, letterSpacing: '0.2em', textTransform: 'uppercase', margin: '0 0 8px' }}>Reseplanerare</p>
          <h2 id="kartingang-rubrik" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1, letterSpacing: '0.02em', color: '#f0ece4', margin: '0 0 10px' }}>
            Se resan dit från din dörr
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.6, color: 'rgba(240,236,228,0.68)', margin: '0 0 16px', maxWidth: 460 }}>
            Alla {prickar.length} orter på en karta. Skriv var du bor och se hur lång tid resan tar med bil, tåg och flyg.
          </p>
          <Link href="/resa" className="resaband-knapp resa-strackt">Öppna kartan ›</Link>
        </div>
      </div>
      <style>{`
        .kartingang { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); align-items: center; gap: 28px; max-width: 1320px; margin: 0 auto; padding: 22px clamp(20px, 3vw, 40px); background: #1c1a17; border: 1px solid rgba(212,165,116,0.35); border-radius: 12px; transition: border-color .2s; }
        .kartingang:hover { border-color: rgba(212,165,116,0.7); }
        .resa-strackt::after { content: ''; position: absolute; inset: 0; border-radius: 12px; }
        .resa-strackt:focus-visible { outline: 2px solid ${GULD}; outline-offset: 3px; }
        .kartingang-karta { aspect-ratio: 4 / 3; max-height: 260px; background: radial-gradient(ellipse at 40% 50%, rgba(212,165,116,0.08), transparent 70%); border-radius: 8px; }
        .resaband-knapp { display: inline-block; padding: 13px 26px; border-radius: 3px; background: ${GULD}; color: #121110; font: 600 13px var(--font-body); letter-spacing: .1em; text-transform: uppercase; text-decoration: none; transition: background .2s; }
        .kartingang:hover .resaband-knapp { background: #e0b68a; }
        @media (max-width: 700px) {
          .kartingang { grid-template-columns: 1fr; gap: 8px; padding: 16px 18px 18px; }
          .kartingang-karta { height: 130px; aspect-ratio: auto; width: 100%; }
          .resaband-knapp { width: 100%; text-align: center; }
        }
      `}</style>
    </section>
  )
}
