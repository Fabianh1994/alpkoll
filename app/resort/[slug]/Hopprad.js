// Raden under säsongsraden i hjältebilden: "Liftkort · Pistkarta ·
// Vanliga frågor", som hoppar ner till avsnitten på samma sida.
// Besökarna på mobilen scrollar 41–47 % av sidan (Clarity december 2026),
// och svaren de söker efter låg längre ner än så.

const lank = { fontFamily: 'var(--font-body)', fontWeight: 600, color: '#D4A574', textDecoration: 'none', display: 'inline-block', padding: '12px 0' }

export default function Hopprad({ lankar }) {
  return (
    <nav aria-label="På sidan" style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: 'rgba(255,255,255,0.5)', margin: '6px 0 -12px', lineHeight: 1.4, textShadow: '0 1px 6px rgba(0,0,0,0.6)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 }}>
      {lankar.map((l, i) => (
        <span key={l.href} style={{ display: 'inline-flex', alignItems: 'center', columnGap: 10 }}>
          {i > 0 ? <span aria-hidden="true">·</span> : null}
          <a href={l.href} style={lank}>{l.text}</a>
        </span>
      ))}
    </nav>
  )
}
