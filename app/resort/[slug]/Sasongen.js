// Säsongen på ortsidan: en rad i hjältebilden, under sifferrutorna.
// "Öppet till 11 april · Snörapport › · Webbkamera ›". Datum och länkar
// kommer ur lib/sasongen.js.
// En rad och ingen egen ruta, så att svaret syns utan att man scrollar på
// mobilen (vald 8 december 2026, se PR #127).

const lank = { fontFamily: 'var(--font-body)', fontWeight: 600, color: '#D4A574', textDecoration: 'none' }
const ext = { target: '_blank', rel: 'noopener noreferrer' }

export default function Sasongen({ s }) {
  const knapp = { ...lank, display: 'inline-block', padding: '12px 0' }
  return (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#f0ece4', margin: '6px 0 -12px', lineHeight: 1.4, textShadow: '0 1px 6px rgba(0,0,0,0.6)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 18 }}>
      {s.kort && <span>{s.kort}</span>}
      {s.snorapport && <a href={s.snorapport} {...ext} style={knapp}>Snörapport <span aria-hidden="true">›</span></a>}
      {s.webbkamera && <a href={s.webbkamera} {...ext} style={knapp}>Webbkamera <span aria-hidden="true">›</span></a>}
    </p>
  )
}
