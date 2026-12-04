/**
 * Boendets nätter i reseplaneraren. Priset kommer från typpris() i
 * lib/resa/boendepris.js.
 */

/** Dagen boendet börjar och antalet nätter, efter när resan dit är framme. */
export function boendeDagar(dit, datum, hemDatum, ortZon = 'Europe/Stockholm') {
  if (!datum || !hemDatum) return null
  let checkin = datum
  if (dit?.slut) {
    const framDag = new Intl.DateTimeFormat('sv-SE', { timeZone: ortZon, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(dit.slut))
    // Landar man efter midnatt behövs ändå en säng natten innan, och checkin får aldrig nå hemresan.
    const framTimme = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: ortZon, hour: 'numeric', hourCycle: 'h23' }).format(new Date(dit.slut)))
    if (framDag > datum && framTimme >= 5 && framDag < hemDatum) checkin = framDag
  }
  const natter = Math.round((Date.parse(hemDatum) - Date.parse(checkin)) / 86400000)
  return natter >= 1 ? { checkin, natter } : null
}
