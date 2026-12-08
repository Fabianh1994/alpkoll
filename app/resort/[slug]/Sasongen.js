// Säsongen på ortsidan: en rad i hjältebilden, under sifferrutorna.
// "Öppet till 11 april · Snörapport › · Webbkamera ›". Datum och länkar
// kommer ur lib/sasongen.js.
//
// Fabian valde 8 december 2026 en rad i bilden framför en egen ruta. Den
// första versionen var en ruta med versalrubrik, "Planerad sista dag" och
// finstilt om att länkarna går till ortens sajt, och den kändes skriven av
// en maskin. Raden syns utan att man scrollar på mobilen.

const lank = { fontFamily: 'var(--font-body)', fontWeight: 600, color: '#D4A574', textDecoration: 'none' }
const ext = { target: '_blank', rel: 'noopener noreferrer' }

export default function Sasongen({ s }) {
  const knapp = { ...lank, display: 'inline-block', padding: '10px 0' }
  return (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#f0ece4', margin: '8px 0 -10px', lineHeight: 1.4, textShadow: '0 1px 6px rgba(0,0,0,0.6)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 18 }}>
      <span>{s.kort}</span>
      {s.snorapport && <a href={s.snorapport} {...ext} style={knapp}>Snörapport <span aria-hidden="true">›</span></a>}
      {s.webbkamera && <a href={s.webbkamera} {...ext} style={knapp}>Webbkamera <span aria-hidden="true">›</span></a>}
    </p>
  )
}
