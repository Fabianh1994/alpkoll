/**
 * Boendet i reseplanerarens totalpris.
 *
 * Priset per natt kommer från /api/boende: det som Google Hotels visar för
 * läsarens datum och sällskap, för boenden nära orten. Vi tar inte det
 * billigaste enskilda boendet (ofta ett rum för få eller långt bort) utan
 * spannet mellan den billigaste fjärdedelen och mitten av de boenden som
 * finns kvar. Det är "ett vanligt, enkelt boende" och står alltid som "ca".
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

/** Boendet för hela vistelsen, ur priset per natt. */
export function boendeKostnad(pris, dagar) {
  if (!pris?.perNatt || !dagar?.natter) return null
  const { lag, hog } = pris.perNatt
  if (!(lag > 0 && hog >= lag)) return null
  return { lag: lag * dagar.natter, hog: hog * dagar.natter, natter: dagar.natter, checkin: dagar.checkin, antal: pris.antal || null }
}

/**
 * Spannet ur en lista med pris per natt: från den billigaste fjärdedelen
 * till mitten. Färre än fyra boenden ger inget pris; då är urvalet för
 * litet för att säga något om vad det brukar kosta.
 */
export function prisSpann(priser) {
  const p = priser.filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b)
  if (p.length < 4) return null
  const vid = (q) => {
    const i = (p.length - 1) * q
    const a = Math.floor(i)
    return p[a] + (p[Math.min(a + 1, p.length - 1)] - p[a]) * (i - a)
  }
  return { lag: Math.round(vid(0.25)), hog: Math.round(vid(0.5)), antal: p.length }
}

/** Avståndet i km mellan två punkter. */
export function kmMellan(a, b) {
  const r = (x) => (x * Math.PI) / 180
  const dLat = r(b.lat - a.lat)
  const dLng = r(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}
