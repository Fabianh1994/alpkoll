// Små hjälpare för reseplanerarens formulär och val. Ligger här, utan
// React, så att de går att testa (tests/resa.test.mjs).

/**
 * Ett riktigt datum som YYYY-MM-DD, inte bara rätt form. Året måste vara
 * rimligt: medan man skriver årtalet rapporterar Chrome mellanlägen som
 * 0002-02-20, och de ska inte sparas.
 */
export function giltigtDatum(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return false
  const ar = Number(d.slice(0, 4))
  if (ar < 2020 || ar > 2100) return false
  const t = new Date(`${d}T12:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d
}

/** Ett tal inom gränserna, annars null. Tar både 0,7 och 0.7. */
export function rimligt(text, min, max) {
  const s = String(text ?? '').trim().replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) && n >= min && n <= max ? n : null
}

/**
 * Aviasales-länk för rätt antal vuxna. Sökvägen slutar med antalet, t.ex.
 * /search/ARN2002INN1 eller tur och retur /search/ARN2002INN27021. Bara
 * sökvägen ändras; en frågesträng (Travelpayouts länkar har en) lämnas.
 */
export function medResenarer(url, antal, barn = 0) {
  // Barn (2–11 år) står som en egen siffra efter de vuxna, enligt
  // Travelpayouts beskrivning av söklänken.
  const totalt = Math.min(Math.max(1, Math.floor(Number(antal) || 1)), 9)
  const b = Math.min(Math.max(0, Math.floor(Number(barn) || 0)), totalt - 1)
  const n = `${totalt - b}${b ? b : ''}`
  if (!url || n === '1') return url
  let u
  try { u = new URL(url) } catch { return url }
  const m = u.pathname.match(/^(\/search\/[A-Z]{3}\d{4}[A-Z]{3}(?:\d{4})?)1$/)
  if (!m) return url
  u.pathname = `${m[1]}${n}`
  return u.toString()
}

/**
 * En resa man faktiskt kan ta: inte saknad, inte ett flyg som kräver att
 * man åker före den valda tiden, och inte ett flyg ett annat datum.
 */
export function kanTas(r) {
  return !!r && !r.saknas && !r.tidigare && !r.flyget?.narliggande
}

/** Färdsättet som är framme först, i första hand bland resor man kan ta. */
export function snabbastSatt(resor, satt, { hemat = false } = {}) {
  const forst = (lista) => lista.sort((a, b) => resor[a].slut - resor[b].slut)[0] || null
  // Framme mitt i natten är inte först framme på vägen dit: incheckningen är
  // stängd. Hem går det bra att komma sent.
  const nattlig = (r) => { if (hemat) return false; const t = timme(r.slut); return t >= 0 && t < 5 }
  return forst(satt.filter((s) => kanTas(resor[s]) && !nattlig(resor[s])))
    || forst(satt.filter((s) => kanTas(resor[s])))
    || forst(satt.filter((s) => resor[s] && !resor[s].saknas))
}

const timme = (ms) => Number.isFinite(ms) ? Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(ms))) : -1
