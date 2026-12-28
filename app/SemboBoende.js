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
// Länktexten säger vad läsaren får (Fabian 13 december: personligare,
// inte roliga). "Lediga" skrivs inte här: Sembos sida får inga datum
// från Alpkoll och visar inte vad som är ledigt.
//
// Spårningsnamnen är desamma som Bookingknappens på samma plats
// (resort-stay-, resa-boende-). Klicktabellen skiljer partnerna åt med
// data-partner, och Adtraction visar bara Sembos klick.

import Partnerlank from './Partnerlank'
import Annonsmarkning from './Annonsmarkning'
import { SEMBO, SEMBO_FLYGPLATSER } from '../lib/sembo'

const ACCENT = '#D4A574'

// Länken bär budskapet. Vid paketorterna följer en rad om vad som skiljer
// Sembo från Booking: flyget från Sverige ingår i samma bokning.
function Rad({ s, namn, sid, stil }) {
  return (
    <div style={stil}>
      <Annonsmarkning partner="Sembo" aktiv style={{ marginBottom: 4 }} />
      <Partnerlank partner="sembo" sid={sid} sok={{ url: s.url }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600 }}>
        {s.typ === 'paket' ? `Flyg + hotell till ${namn} ›` : `Boenden i ${namn} hos Sembo ›`}
      </Partnerlank>
      {s.typ === 'paket' && (
        <div style={{ marginTop: 4 }}>Hos Sembo, med avresa från {SEMBO_FLYGPLATSER}. Hotellet går också att boka för sig.</div>
      )}
    </div>
  )
}

/** Under Bookingknappen i "Var du bor" på ortsidan. */
export function SemboVarDuBor({ slug, namn }) {
  const s = SEMBO[slug]
  if (!s) return null
  return <Rad s={s} namn={namn} sid={`resort-stay-${slug}`} stil={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6, margin: '16px 0 0' }} />
}

/** Under Bookingknappen i planerarens boendesteg. */
export function SemboPlanerare({ slug, namn }) {
  const s = SEMBO[slug]
  if (!s) return null
  return <Rad s={s} namn={namn} sid={`resa-boende-${slug}`} stil={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '14px 0 0', lineHeight: 1.5, maxWidth: 380 }} />
}

/** På /var-bo-sidan för en ort utan Bookingknapp (Branäs). */
export function SemboVarBo({ slug, namn }) {
  const s = SEMBO[slug]
  if (!s) return null
  return <Rad s={s} namn={namn} sid={`var-bo-i-${slug}-boende-${slug}`} stil={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6, margin: '16px 0 0' }} />
}
