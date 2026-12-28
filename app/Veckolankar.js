import Partnerlank from './Partnerlank'
import { bokningsveckor, kortSpann } from '../lib/bokningsveckor'

// Sportlovets veckor och påsk som egna länkar under en Bookingknapp.
// Märkningen "Annons" står redan ovanför knappen de hör till.

/** @param sid spårningsnamnets början, t.ex. "jamfor-boende"; veckan och orten läggs till. */
export default function Veckolankar({ slug, namn, destination, sid }) {
  const veckor = bokningsveckor(slug)
  if (!veckor.length) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 8, marginTop: 8 }}>
      {veckor.map((v) => (
        <Partnerlank
          key={v.id}
          sid={`${sid}-${v.id}-${slug}`}
          sok={{ destination, checkin: v.start, checkout: v.slut }}
          markning={null}
          style={{ display: 'block', minHeight: 44, boxSizing: 'border-box', padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.16)', textDecoration: 'none', fontFamily: 'var(--font-body)' }}
        >
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Boende i {namn} på Booking.com, </span>
          <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#f0ece4' }}>{v.namn}</span>
          <span style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 1, whiteSpace: 'nowrap' }}>{kortSpann(v)}</span>
        </Partnerlank>
      ))}
    </div>
  )
}
