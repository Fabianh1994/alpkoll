// Säsongen på ortsidan — tre utkast (A, B, C) att välja mellan.
// Datum och länkar kommer ur lib/sasongen.js.

const lank = { fontFamily: 'var(--font-body)', fontWeight: 600, color: '#D4A574', textDecoration: 'none' }
const ext = { target: '_blank', rel: 'noopener noreferrer' }

/** A: en rad i hjältebilden, under sifferrutorna. */
export function SasongenIBilden({ s }) {
  const tumvanlig = { ...lank, display: 'inline-block', padding: '10px 0' }
  return (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#f0ece4', margin: '8px 0 -10px', lineHeight: 1.4, textShadow: '0 1px 6px rgba(0,0,0,0.6)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 18 }}>
      <span>{s.kort}</span>
      {s.snorapport && <a href={s.snorapport} {...ext} style={tumvanlig}>Snörapport ›</a>}
      {s.webbkamera && <a href={s.webbkamera} {...ext} style={tumvanlig}>Webbkamera ›</a>}
    </p>
  )
}

/** B: en vanlig mening överst i innehållet, ingen ruta. */
export function SasongenMening({ s, namn }) {
  return (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'rgba(255,255,255,0.8)', lineHeight: 1.6, margin: '0 0 36px' }}>
      <span style={{ color: '#f0ece4', fontWeight: 600 }}>{s.harOppnat ? `${namn} har öppet` : `${namn} öppnar ${s.spann.split('–')[0]}`}</span>
      {s.harOppnat ? ` till ${s.spann.split('–')[1]}.` : `.`}{' '}
      {s.snorapport && s.webbkamera ? (
        <>Hur snön ser ut i dag visar <a href={s.snorapport} {...ext} style={lank}>snörapporten</a> och <a href={s.webbkamera} {...ext} style={lank}>webbkameran</a>.</>
      ) : s.snorapport ? (
        <>Hur snön ser ut i dag visar <a href={s.snorapport} {...ext} style={lank}>snörapporten</a>.</>
      ) : null}
    </p>
  )
}

/** C: liten ruta med rak text, utan ikoner och finstilt. */
export function SasongenRuta({ s }) {
  return (
    <div style={{ background: '#1c1a17', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '16px 20px', margin: '0 0 36px', display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px 24px' }}>
      <span style={{ fontFamily: 'var(--font-heading)', fontSize: 22, letterSpacing: '0.03em', color: '#f0ece4' }}>{s.kort}</span>
      <span style={{ display: 'flex', gap: 22, fontSize: 14 }}>
        {s.snorapport && <a href={s.snorapport} {...ext} style={lank}>Snörapport ›</a>}
        {s.webbkamera && <a href={s.webbkamera} {...ext} style={lank}>Webbkamera ›</a>}
      </span>
    </div>
  )
}
