'use client'

// Rolfs färdiga skidresa, en textrad under Sembo i "Var du bor" på ortsidan.
//
// Raden hämtas i webbläsaren och ligger inte i den färdigbyggda sidan. En
// ortsida som ingen öppnat på några dagar visas först i sin gamla version,
// och då hade ett gammalt pris följt med. Se lib/rolfs.js.

import { useEffect, useState } from 'react'
import Partnerlank from './Partnerlank'
import Annonsmarkning from './Annonsmarkning'
import { rolfsSida, rolfsText } from '../lib/rolfs'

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

  const text = rolfsText(slug, resor)
  if (!text) return null
  return (
    <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6, margin: '16px 0 0' }}>
      <Annonsmarkning partner="Rolfs Flyg & Buss" aktiv style={{ marginBottom: 4 }} />
      <Partnerlank partner="rolfs" sid={`resort-paket-${slug}`} sok={{ url: rolfsSida(slug) }} markning={null} style={{ color: '#D4A574', textDecoration: 'none', fontWeight: 600 }}>
        {text.lank}
      </Partnerlank>
      {text.rader.map((rad) => <div key={rad} style={{ marginTop: 4 }}>{rad}</div>)}
    </div>
  )
}
