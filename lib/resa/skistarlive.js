/**
 * Lediga stugor hos SkiStar just nu, för reseplaneraren.
 *
 * SkiStars söksida (skistar.com/sv/boka-online/Catalog2/?ad=<ankomst>&ln=<nätter>)
 * innehåller som JSON varje boende med antal bäddar och läge, och ett pris
 * för varje boende som är ledigt de nätterna. Sidan är öppen och robots.txt
 * stänger inte ute den. Den hämtas av app/api/boende/hamta, som Supabase anropar var sjätte timme per
 * vecka (supabase/migrations/066_skistar_boende.sql); resultatet sparas med tid
 * i tabellen skistar_boende och läses av app/api/boende.
 *
 * Här finns bara läsningen och räkningen, utan nätverk, så att den går att testa.
 */

// Orternas mitt; ett boende hör till den ort som ligger närmast, om den ligger
// nära nog (SkiStar har också boenden i Alperna, som inte ska räknas hit).
const ORTER = {
  salen: [61.16, 13.27],
  are: [63.4, 13.08],
  vemdalen: [62.47, 13.87],
  trysil: [61.31, 12.26],
  hemsedal: [60.86, 8.55],
}
export const SKISTAR_ORTER = Object.keys(ORTER)
export const ORTNAMN = { salen: 'Sälen', are: 'Åre', vemdalen: 'Vemdalen', trysil: 'Trysil', hemsedal: 'Hemsedal' }
/** De andra SkiStar-orterna, närmast först, för ett förslag när en ort är fullbokad. */
export const NARMAST = {
  salen: ['trysil', 'vemdalen', 'are', 'hemsedal'],
  trysil: ['salen', 'hemsedal', 'vemdalen', 'are'],
  are: ['vemdalen', 'salen', 'trysil', 'hemsedal'],
  vemdalen: ['are', 'salen', 'trysil', 'hemsedal'],
  hemsedal: ['trysil', 'salen', 'vemdalen', 'are'],
}

/** Närmaste söndag, högst tre dagar bort: SkiStars veckor börjar på söndag. */
export function sondag(datum) {
  const t = new Date(`${datum}T00:00:00Z`)
  if (Number.isNaN(t.getTime())) return null
  const d = t.getUTCDay()
  const steg = d <= 3 ? -d : 7 - d
  return new Date(t.getTime() + steg * 86400000).toISOString().slice(0, 10)
}

const narmast = (lat, lon) => SKISTAR_ORTER.reduce((b, o) => {
  const [a, c] = ORTER[o]
  const d = (a - lat) ** 2 + ((c - lon) * 0.5) ** 2
  return d < b.d ? { o, d } : b
}, { o: null, d: 0.5 }).o

/** Sidans boenden i kort form: [ort, bäddar, pris eller null, meter till lift eller backe]. */
export function lasKatalog(html) {
  const boenden = new Map()
  for (const m of html.matchAll(/\{"Id":(\d+),"SubAreaId":\d+,(.*?)"cb":(?:true|false)\}/g)) {
    const tb = /"tb":(\d+)/.exec(m[2])
    const lat = /"lat":([\d.]+)/.exec(m[2])
    const lon = /"lon":([\d.]+)/.exec(m[2])
    // Ställplatser för husbil (typ 8) har "bäddar" men är inget boende.
    if (/"at":8\b/.test(m[2]) || /"n":"(Ställplats|Camping)/i.test(m[2])) continue
    const ort = lat && lon ? narmast(Number(lat[1]), Number(lon[1])) : null
    // "l" är SkiStars avstånd till lift eller backe i meter (sidans filter "Avstånd till lift eller backe").
    const l = /"l":(\d+)/.exec(m[2])
    if (tb && ort) boenden.set(m[1], [ort, Number(tb[1]), null, l ? Number(l[1]) : null])
  }
  // Bara boendepriset (S), inte paket med liftkort; lägsta priset per boende.
  for (const m of html.matchAll(/"i":"\d+_\d+_\d+_\d+_S_\d+","a":(\d+),"p":([\d.]+)/g)) {
    const b = boenden.get(m[1])
    const p = Number(m[2])
    if (b && p > 1000 && (b[2] == null || p < b[2])) b[2] = p
  }
  return [...boenden.values()]
}

const kvartil = (lista, x) => {
  const s = [...lista].sort((a, b) => a - b)
  const i = (s.length - 1) * x
  const a = Math.floor(i)
  const b = Math.min(a + 1, s.length - 1)
  return s[a] + (s[b] - s[a]) * (i - a)
}

/**
 * Pris och bokningsläge för ett sällskap i en ort: stugor med plats för
 * sällskapet men inte mycket mer (två–tre bäddar för ett par, fyra–sex för
 * tre–fyra, fem–åtta för fem–sex). Sju eller fler: null, dela upp i flera stugor.
 */
export function livePris(boenden, slug, antal) {
  if (!ORTER[slug] || !(antal >= 1) || antal > 6) return null
  // Fem och sex delar band, eftersom bara 'sex' sparas (allaRader).
  const [fran, till] = antal <= 2 ? [2, 3] : antal <= 4 ? [4, 6] : [6, 8]
  const alla = boenden.filter(([o, tb]) => o === slug && tb >= fran && tb <= till)
  const priser = alla.map((b) => b[2]).filter((p) => p != null)
  if (alla.length < 5) return null
  const andel = priser.length / alla.length
  // Hälften av de lediga ligger högst så här långt från lift eller backe.
  const meter = alla.filter((b) => b[2] != null && b[3] != null).map((b) => b[3])
  const mitt = meter.length >= 5 ? kvartil(meter, 0.5) : null
  const avstand = mitt == null ? null : mitt <= 100 ? Math.max(10, Math.round(mitt / 10) * 10) : Math.round(mitt / 50) * 50
  return {
    lag: priser.length >= 5 ? kvartil(priser, 0.25) : null,
    hog: priser.length >= 5 ? kvartil(priser, 0.75) : null,
    lediga: priser.length,
    totalt: alla.length,
    fullt: andel < 0.4,
    avstand,
    enhet: antal <= 2 ? 'två' : antal <= 4 ? 'fyra' : 'sex',
  }
}

/** Alla rader för en ankomstvecka: varje ort och storlek (två, fyra, sex). */
export function allaRader(boenden) {
  const rader = []
  for (const ort of SKISTAR_ORTER) {
    for (const antal of [2, 4, 6]) {
      const r = livePris(boenden, ort, antal)
      if (r) rader.push({ ort, enhet: r.enhet, lediga: r.lediga, totalt: r.totalt, lag: r.lag == null ? null : Math.round(r.lag), hog: r.hog == null ? null : Math.round(r.hog), avstand: r.avstand })
    }
  }
  return rader
}
