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

// SkiStars områden (SubAreas "a") och byn de ligger i, utlästa ur områdenas namn 2026-12-08.
// Ett område som inte står här får ingen by.
const BYAR = {
  1052: 'Lindvallen', 1130: 'Tandådalen', 1023: 'Hundfjället', 1002: 'Högfjället',
  1162: 'Åre by', 1239: 'Åre Björnen', 1316: 'Tegefjäll', 1282: 'Duved',
  1373: 'Vemdalsskalet', 1328: 'Björnrike', 1362: 'Storhogna', 1347: 'Klövsjö',
  1567: 'Turistsenteret', 1592: 'Fageråsen', 1609: 'Trysil sentrum',
  1405: 'Hemsedal skisenter',
}

/**
 * Sidans boenden i kort form:
 * [ort, bäddar, pris eller null, meter till lift eller backe, by, sovrum].
 */
export function lasKatalog(html) {
  const boenden = new Map()
  const omraden = new Map()
  for (const m of html.matchAll(/\{"i":(\d+),"n":"(?:[^"\\]|\\.)*","d":"(?:[^"\\]|\\.)*","a":(\d+)/g)) omraden.set(m[1], BYAR[m[2]] || null)
  for (const m of html.matchAll(/\{"Id":(\d+),"SubAreaId":(\d+),(.*?)"cb":(?:true|false)\}/g)) {
    const by = omraden.get(m[2]) || null
    const f = m[3]
    const tb = /"tb":(\d+)/.exec(f)
    const lat = /"lat":([\d.]+)/.exec(f)
    const lon = /"lon":([\d.]+)/.exec(f)
    // Ställplatser för husbil (typ 8) har "bäddar" men är inget boende.
    if (/"at":8\b/.test(f) || /"n":"(Ställplats|Camping)/i.test(f)) continue
    const ort = lat && lon ? narmast(Number(lat[1]), Number(lon[1])) : null
    // "l" är SkiStars avstånd till lift eller backe i meter (sidans filter "Avstånd till lift eller backe").
    const l = /"l":(\d+)/.exec(f)
    // "br" är antalet sovrum, när SkiStar anger det.
    const br = /"br":(\d+)/.exec(f)
    if (tb && ort) boenden.set(m[1], [ort, Number(tb[1]), null, l ? Number(l[1]) : null, by, br ? Number(br[1]) : null])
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
  const iBand = boenden.filter(([o, tb]) => o === slug && tb >= fran && tb <= till)
  if (iBand.length < 5) return null
  // Fyra vill ha två sovrum och sex tre, så länge minst fem sådana är lediga;
  // annars räknas alla i bandet och texten säger hur många sovrum de har.
  const rumMin = antal <= 2 ? 0 : antal <= 4 ? 2 : 3
  const medRum = iBand.filter((b) => b[5] != null && b[5] >= rumMin)
  const rumFyllt = rumMin > 0 && medRum.filter((b) => b[2] != null).length >= 5
  const alla = rumFyllt ? medRum : iBand
  const priser = alla.map((b) => b[2]).filter((p) => p != null)
  const andel = iBand.filter((b) => b[2] != null).length / iBand.length
  // Hälften av de lediga ligger högst så här långt från lift eller backe.
  const meter = alla.filter((b) => b[2] != null && b[3] != null).map((b) => b[3])
  const mitt = meter.length >= 5 ? kvartil(meter, 0.5) : null
  const runda = (m) => (m <= 100 ? Math.max(10, Math.round(m / 10) * 10) : Math.round(m / 50) * 50)
  const avstand = mitt == null ? null : runda(mitt)
  const lediga = alla.filter((b) => b[2] != null)
  // Byn där flest av de lediga ligger, om det är minst hälften av dem.
  const byar = {}
  for (const b of lediga) if (b[4]) byar[b[4]] = (byar[b[4]] || 0) + 1
  const [by, antalBy] = Object.entries(byar).sort((a, b) => b[1] - a[1])[0] || [null, 0]
  // Vanligaste antalet sovrum bland de lediga, om minst fem anger det.
  const rum = lediga.map((b) => b[5]).filter((x) => x != null)
  const sovrum = rum.length >= 5 ? Math.round(kvartil(rum, 0.5)) : null
  return {
    billigast: priser.length ? Math.min(...priser) : null,
    // Hur långt det billigaste ligger från lift eller backe, när bara några få är kvar.
    billigastM: (() => { const b = lediga.slice().sort((x, y) => x[2] - y[2])[0]; return b?.[3] == null ? null : runda(b[3]) })(),
    by: antalBy && antalBy >= lediga.length / 2 ? by : null,
    sovrum,
    rumMin: rumFyllt ? rumMin : null,
    // Att bo nära backen: mitten av de lediga inom 300 m från lift eller backe.
    naraPris: (() => { const p = lediga.filter((b) => b[3] != null && b[3] <= 300).map((b) => b[2]); return p.length >= 3 ? kvartil(p, 0.5) : null })(),
    // Hos SkiStar har nästan alla för fyra ett sovrum. Vad två sovrum kostar
    // (fyra till åtta bäddar), så att en familj ser vad det skulle kosta.
    tvaRum: (() => {
      if (antal <= 2 || antal > 4 || rumFyllt) return null
      const p = boenden.filter(([o, tb, pr, , , br]) => o === slug && tb >= 4 && tb <= 8 && pr != null && br != null && br >= 2).map((b) => b[2])
      return p.length >= 5 ? kvartil(p, 0.5) : null
    })(),
    mitt: priser.length >= 5 ? kvartil(priser, 0.5) : null,
    lag: priser.length >= 5 ? kvartil(priser, 0.25) : null,
    hog: priser.length >= 5 ? kvartil(priser, 0.75) : null,
    lediga: iBand.filter((b) => b[2] != null).length,
    totalt: iBand.length,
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
      if (r) rader.push({ ort, enhet: r.enhet, lediga: r.lediga, totalt: r.totalt, lag: r.lag == null ? null : Math.round(r.lag), mitt: r.mitt == null ? null : Math.round(r.mitt), rum_min: r.rumMin, billigast_m: r.billigastM, tva_rum: r.tvaRum == null ? null : Math.round(r.tvaRum), nara_pris: r.naraPris == null ? null : Math.round(r.naraPris), hog: r.hog == null ? null : Math.round(r.hog), avstand: r.avstand, billigast: r.billigast == null ? null : Math.round(r.billigast), by: r.by, sovrum: r.sovrum })
    }
  }
  return rader
}
