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

// Orternas mitt; ett boende hör till den ort som ligger närmast.
const ORTER = {
  salen: [61.16, 13.27],
  are: [63.4, 13.08],
  vemdalen: [62.47, 13.87],
  trysil: [61.31, 12.26],
  hemsedal: [60.86, 8.55],
}
export const SKISTAR_ORTER = Object.keys(ORTER)

const narmast = (lat, lon) => SKISTAR_ORTER.reduce((b, o) => {
  const [a, c] = ORTER[o]
  const d = (a - lat) ** 2 + ((c - lon) * 0.5) ** 2
  return d < b.d ? { o, d } : b
}, { o: null, d: Infinity }).o

/** Sidans boenden i kort form: [ort, bäddar, pris eller null]. */
export function lasKatalog(html) {
  const boenden = new Map()
  for (const m of html.matchAll(/\{"Id":(\d+),"SubAreaId":\d+,(.*?)"cb":(?:true|false)\}/g)) {
    const tb = /"tb":(\d+)/.exec(m[2])
    const lat = /"lat":([\d.]+)/.exec(m[2])
    const lon = /"lon":([\d.]+)/.exec(m[2])
    // Ställplatser för husbil (typ 8) har "bäddar" men är inget boende.
    if (/"at":8\b/.test(m[2]) || /"n":"(Ställplats|Camping)/i.test(m[2])) continue
    if (tb && lat && lon) boenden.set(m[1], [narmast(Number(lat[1]), Number(lon[1])), Number(tb[1]), null])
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
  const [fran, till] = antal <= 2 ? [2, 3] : antal <= 4 ? [4, 6] : [antal, antal + 2]
  const alla = boenden.filter(([o, tb]) => o === slug && tb >= fran && tb <= till)
  const priser = alla.map((b) => b[2]).filter((p) => p != null)
  if (alla.length < 5) return null
  const andel = priser.length / alla.length
  return {
    lag: priser.length >= 5 ? kvartil(priser, 0.25) : null,
    hog: priser.length >= 5 ? kvartil(priser, 0.75) : null,
    lediga: priser.length,
    totalt: alla.length,
    fullt: andel < 0.4,
    enhet: antal <= 2 ? 'två' : antal <= 4 ? 'fyra' : 'sex',
  }
}

/** Alla rader för en ankomstvecka: varje ort och storlek (två, fyra, sex). */
export function allaRader(boenden) {
  const rader = []
  for (const ort of SKISTAR_ORTER) {
    for (const antal of [2, 4, 6]) {
      const r = livePris(boenden, ort, antal)
      if (r) rader.push({ ort, enhet: r.enhet, lediga: r.lediga, totalt: r.totalt, lag: r.lag == null ? null : Math.round(r.lag), hog: r.hog == null ? null : Math.round(r.hog) })
    }
  }
  return rader
}
