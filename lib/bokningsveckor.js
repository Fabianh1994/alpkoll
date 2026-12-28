import { PASKDAGEN } from './pasklov'
import { SASONGEN } from './sasongen'
import { VECKOR, skidveckan } from './sportlov'

// Veckorna som går att välja direkt vid Bookingknapparna på /jamfor och
// /var-bo: sportlovets fyra veckor och påsk, lördag till lördag.
//
// Bookings sökning utan datum visar kvällens natt (lib/booking.js), så
// den som letar sportlov fick först fylla i datumen själv.

const plus = (iso, dagar) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dagar)
  return d.toISOString().slice(0, 10)
}

/** Påskveckan börjar lördagen före påskdagen, när de flesta kommuner har lov. */
const PASK = { id: 'pask', namn: 'Påsk', start: plus(PASKDAGEN, -1), slut: plus(PASKDAGEN, 6) }

const ALLA = [
  ...VECKOR.map((v) => ({ id: `v${v.nr}`, namn: `Vecka ${v.nr}`, ...skidveckan(v.nr) })),
  PASK,
]

/** Orter som öppnar först under sportlovet, samma dag som i VECKA_SAKNAS (lib/liftkortsveckor.js). */
const OPPNAR = { riksgransen: '2027-02-18' }

/**
 * Veckorna som inte har börjat än och då orten har öppet, eller en tom
 * lista. { id, namn, start, slut } med datum som "2027-02-27".
 */
export function bokningsveckor(slug, idag = new Date()) {
  const dag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(idag)
  const stanger = SASONGEN[slug]?.stanger
  return ALLA.filter((v) => v.start > dag && v.start >= (OPPNAR[slug] || '') && (!stanger || stanger >= plus(v.slut, -1)))
}

const MANAD = ['jan', 'feb', 'mars', 'apr', 'maj']

/** "13–20 feb", "27 feb–6 mars". */
export function kortSpann({ start, slut }) {
  const [, m1, d1] = start.split('-').map(Number)
  const [, m2, d2] = slut.split('-').map(Number)
  return m1 === m2 ? `${d1}–${d2} ${MANAD[m1 - 1]}` : `${d1} ${MANAD[m1 - 1]}–${d2} ${MANAD[m2 - 1]}`
}
