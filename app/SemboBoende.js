// Sembo som andra ställe att söka boende, en textrad under Bookingknappen.
//
// Tre former prövades 13 december 2026: en textrad (A), en egen knapp (B)
// och textraden plus en knapp högst upp på ortsidan (C). Granskaren och
// styrelsen valde A: Booking förblir den enda knappen, och raden följer
// Rolfs-raden i planeraren. Skärmbilderna ligger i projektets
// alpkoll/sembo/v1/.
//
// Märkningen står ovanför hela stycket, så att meningen om Sembo inte
// läses som Alpkolls egen text.
//
// Spårningsnamnen är desamma som Bookingknappens på samma plats
// (resort-stay-, resa-boende-). Klicktabellen skiljer partnerna åt med
// data-partner, och Adtraction visar bara Sembos klick.

import Partnerlank from './Partnerlank'
import Annonsmarkning from './Annonsmarkning'
import { SEMBO, SEMBO_FLYGPLATSER } from '../lib/sembo'

const ACCENT = '#D4A574'

function mening(s, namn) {
  return s.typ === 'paket'
    ? `Sembo säljer flyg och hotell till ${namn} i samma bokning, med avresa från ${SEMBO_FLYGPLATSER}. Det går också att boka bara hotellet.`
    : `Sembo har också boende i ${namn}.`
}

function Rad({ s, namn, sid, stil, lankStil }) {
  return (
    <div style={stil}>
      <Annonsmarkning partner="Sembo" aktiv style={{ marginBottom: 4 }} />
      {mening(s, namn)}{' '}
      <Partnerlank partner="sembo" sid={sid} sok={{ url: s.url }} markning={null} style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap', ...lankStil }}>
        {s.typ === 'paket' ? 'Se resorna hos Sembo ›' : 'Se boendet hos Sembo ›'}
      </Partnerlank>
    </div>
  )
}

/** Under Bookingknappen i "Var du bor" på ortsidan. */
export function SemboVarDuBor({ slug, namn }) {
  const s = SEMBO[slug]
  if (!s) return null
  return <Rad s={s} namn={namn} sid={`resort-stay-${slug}`} lankStil={{ fontWeight: 600 }} stil={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6, margin: '16px 0 0' }} />
}

/** Under "Sök boende på Booking" i planerarens boendesteg. */
export function SemboPlanerare({ slug, namn }) {
  const s = SEMBO[slug]
  if (!s) return null
  return <Rad s={s} namn={namn} sid={`resa-boende-${slug}`} stil={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '14px 0 0', lineHeight: 1.5, maxWidth: 380 }} />
}
