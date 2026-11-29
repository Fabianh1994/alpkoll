'use client'

import { useEffect } from 'react'

// Räknar klick på partnerknapparna. Partnerlank.js märker varje länk med
// data-klick (spårningsnamnet) och data-partner; här lyssnar en enda
// lyssnare på hela sidan och skickar klicket till /api/klick med
// sendBeacon, som hinner fram även när länken öppnar en ny flik.

export default function Klickraknare() {
  useEffect(() => {
    const vidKlick = (ev) => {
      // auxclick gäller även högerklick; bara mittenknappen öppnar länken.
      if (ev.type === 'auxclick' && ev.button !== 1) return
      const a = ev.target?.closest?.('a[data-klick]')
      if (!a) return
      const data = JSON.stringify({ sid: a.dataset.klick, partner: a.dataset.partner, sida: window.location.pathname })
      try {
        if (navigator.sendBeacon?.('/api/klick', new Blob([data], { type: 'text/plain' }))) return
        fetch('/api/klick', { method: 'POST', body: data, keepalive: true }).catch(() => {})
      } catch { /* räkningen får aldrig störa länken */ }
    }
    // auxclick fångar mittenklick, som också öppnar partnern.
    document.addEventListener('click', vidKlick, true)
    document.addEventListener('auxclick', vidKlick, true)
    return () => {
      document.removeEventListener('click', vidKlick, true)
      document.removeEventListener('auxclick', vidKlick, true)
    }
  }, [])
  return null
}
