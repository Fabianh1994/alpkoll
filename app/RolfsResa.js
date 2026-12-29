'use client'

// Rolfs färdiga skidresa, en ruta under Sembo i "Var du bor" på ortsidan.
//
// Rutan hämtas i webbläsaren och ligger inte i den färdigbyggda sidan. En
// ortsida som ingen öppnat på några dagar visas först i sin gamla version,
// och då hade ett gammalt pris följt med. Se lib/rolfs.js.
//
// Tre former prövades 29 december 2026, sedan Fabian tyckt att den första
// "bara var en text": stort pris vid knappen (A), ortens foto (B) och ett
// pris per flygplats (C). Granskaren valde C: varje pris står en gång, och
// läsaren ser sitt eget innan klicket. Bilderna ligger i projektets
// alpkoll/rolfs/v3-varianter/.
//
// Hela rutan är länken. Klasserna rolfs-* i globals.css sköter mobilen.

import { useEffect, useState } from 'react'
import Partnerlank from './Partnerlank'
import Annonsmarkning from './Annonsmarkning'
import { rolfsSida, rolfsRuta } from '../lib/rolfs'

const LJUS = '#f0ece4'
const GRA = 'rgba(255,255,255,0.62)'
const LINJE = '1px solid rgba(255,255,255,0.08)'
const text = { fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.6, color: GRA }
const rubrik = { fontFamily: 'var(--font-heading)', letterSpacing: '0.03em', color: LJUS }

/** Ett datum: en kolumn per flygplats. */
function Priser({ priser }) {
  return (
    <div className="rolfs-priser" style={{ '--antal': priser.length, borderTop: LINJE, borderBottom: LINJE, marginTop: 16 }}>
      {priser.map((p) => (
        <div key={p.stad} className="rolfs-pris">
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: GRA }}>{p.stad}</div>
          <div style={{ ...rubrik, fontSize: 22, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>{p.pris}</div>
        </div>
      ))}
    </div>
  )
}

/** Flera datum: en kort rad per datum, så att rutan inte växer. */
function Datum({ resor }) {
  return (
    <div style={{ borderTop: LINJE, marginTop: 16 }}>
      {resor.map((r) => (
        <div key={r.period} style={{ ...text, borderBottom: LINJE, padding: '10px 0' }}>
          <div style={{ color: LJUS, fontWeight: 600 }}>{r.period}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 16px' }}>
            {r.priser.map((p) => <span key={p.stad} style={{ whiteSpace: 'nowrap' }}>{p.stad} <span style={{ color: LJUS }}>{p.pris}</span></span>)}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function RolfsResa({ slug }) {
  const [resor, setResor] = useState(null)

  useEffect(() => {
    const avbryt = new AbortController()
    fetch(`/api/rolfs?ort=${slug}`, { signal: avbryt.signal })
      .then((s) => (s.ok ? s.json() : null))
      .then((d) => setResor(d?.resor ?? null))
      .catch(() => {})
    return () => avbryt.abort()
  }, [slug])

  const ruta = rolfsRuta(slug, resor)
  if (!ruta) return null
  const en = ruta.resor.length === 1
  return (
    <div style={{ margin: '20px 0 0' }}>
      <Annonsmarkning partner="Rolfs Flyg & Buss" aktiv style={{ marginBottom: 8 }} />
      <Partnerlank partner="rolfs" sid={`resort-paket-${slug}`} sok={{ url: rolfsSida(slug) }} markning={null} style={{ display: 'block', background: '#1c1a17', border: LINJE, borderRadius: 10, padding: '20px 22px', textDecoration: 'none' }}>
        <div style={text}>{en ? 'Skidresa med reseledare' : 'Skidresor med reseledare'}</div>
        <div style={{ ...rubrik, fontSize: 24, lineHeight: 1.15, marginTop: 2 }}>{ruta.mal}{en && ` ${ruta.resor[0].period}`}</div>
        <div style={{ ...text, marginTop: 8 }}>Flyg, transfer, hotell, frukost och middag ingår. Liftkort och skidhyra tillkommer.</div>
        {ruta.hotell && <div style={text}>{ruta.hotell}</div>}
        {en ? <Priser priser={ruta.resor[0].priser} /> : <Datum resor={ruta.resor} />}
        <div className="rolfs-fot">
          <span style={text}>Per person när två delar rum.</span>
          <span style={{ background: '#D4A574', color: '#121110', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, borderRadius: 8, padding: '12px 20px', textAlign: 'center', whiteSpace: 'nowrap' }}>
            {en ? 'Se resan hos Rolfs ›' : 'Se resorna hos Rolfs ›'}
          </span>
        </div>
      </Partnerlank>
    </div>
  )
}
