/**
 * Snälltågets lördagståg Malmö–Mora med transferbuss till Sälen, vintern
 * 2026/27. Google visar inte transferbussen, så planeraren lägger fram
 * tåget själv när resan till Sälen går en lördag då det kör.
 *
 * Hämtat 2026-11-29 från boka.snalltaget.se/en/train-to-salen. Länken för
 * läsaren går till den svenska sidan, som lib/fjalltag.js också använder
 * och som visade samma tåg 2026-11-20. Snälltåget
 * kallar tiderna preliminära. Tåget stannar inte vid samma stationer varje
 * lördag, och hemresan följer inte alltid samma variant som resan dit, så
 * datumen står per variant precis som i källan.
 *
 * ── UPPDATERAS VARJE HÖST ─────────────────────────── se lib/fjalltag.js
 */

import { avstandKm } from './flygplatser'

export const KALLA = 'https://www.snalltaget.se/tag-till-salen'

const ST = {
  malmo: { namn: 'Malmö C', lat: 55.609, lng: 13.0002 },
  lund: { namn: 'Lund C', lat: 55.7056, lng: 13.187 },
  hassleholm: { namn: 'Hässleholm C', lat: 56.159, lng: 13.764 },
  alvesta: { namn: 'Alvesta', lat: 56.899, lng: 14.556 },
  nassjo: { namn: 'Nässjö C', lat: 57.653, lng: 14.696 },
  linkoping: { namn: 'Linköping C', lat: 58.4165, lng: 15.625 },
  stockholm: { namn: 'Stockholm C', lat: 59.33, lng: 18.058 },
  uppsala: { namn: 'Uppsala C', lat: 59.858, lng: 17.646 },
  helsingborg: { namn: 'Helsingborg C', lat: 56.0435, lng: 12.695 },
  halmstad: { namn: 'Halmstad C', lat: 56.669, lng: 12.864 },
  molndal: { namn: 'Mölndal', lat: 57.656, lng: 12.013 },
}

// Dit: avgångstid från varje station, tåget är i Mora 14.05.
export const DIT = {
  1: { vag: 'via Stockholm', dagar: ['2026-12-19', '2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-30', '2027-02-06', '2027-02-27', '2027-03-27', '2027-04-03'],
    tider: [['malmo', '05.55'], ['lund', '06.05'], ['hassleholm', '06.40'], ['alvesta', '07.25'], ['nassjo', '08.05'], ['linkoping', '09.00'], ['stockholm', '10.55'], ['uppsala', '11.25']] },
  2: { vag: 'via Göteborg', dagar: ['2027-01-23', '2027-02-13', '2027-03-06', '2027-03-13'],
    tider: [['malmo', '05.55'], ['lund', '06.05'], ['helsingborg', '06.45'], ['halmstad', '07.20'], ['molndal', '08.20']] },
  3: { vag: 'bara från Skåne och Alvesta', dagar: ['2027-02-20', '2027-03-20'],
    tider: [['malmo', '07.15'], ['lund', '07.25'], ['hassleholm', '08.00'], ['alvesta', '08.40']] },
}

// Hem: ankomsttid till varje station, tåget går från Mora 15.15.
const HEM = {
  1: { vag: 'via Stockholm', dagar: ['2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23', '2027-02-06', '2027-02-13', '2027-03-06', '2027-04-03', '2027-04-10'],
    tider: [['uppsala', '17.50'], ['stockholm', '18.30'], ['linkoping', '20.20'], ['nassjo', '21.15'], ['alvesta', '21.55'], ['hassleholm', '22.35'], ['lund', '23.05'], ['malmo', '23.20']] },
  2: { vag: 'via Göteborg', dagar: ['2027-01-30', '2027-02-20', '2027-03-13', '2027-03-20'],
    tider: [['molndal', '21.00'], ['halmstad', '22.05'], ['helsingborg', '22.40'], ['lund', '23.05'], ['malmo', '23.20']] },
  3: { vag: 'bara till Alvesta och Skåne', dagar: ['2027-02-27', '2027-03-27'],
    tider: [['alvesta', '20.35'], ['hassleholm', '21.20'], ['lund', '21.55'], ['malmo', '22.10']] },
}

// Transferbussen, samma alla lördagar. Koordinaterna är ungefärliga och
// används bara för att välja hållplatsen närmast stugan.
const TORG = {
  experium: { namn: 'Experiumtorget i Lindvallen', lat: 61.1548, lng: 13.2681 },
  salfjall: { namn: 'Sälfjällstorget i Lindvallen', lat: 61.1593, lng: 13.262 },
  hogfjall: { namn: 'Högfjällshotellet', lat: 61.1683, lng: 13.1939 },
  tandadal: { namn: 'Tandådalstorget', lat: 61.1737, lng: 13.001 },
  hundfjall: { namn: 'Hundfjällstorget', lat: 61.16, lng: 12.98 },
  stoten: { namn: 'Stötentorget', lat: 61.269, lng: 12.893 },
}
export const BUSS_DIT = { mora: '14.50', torg: [['experium', '16.50'], ['salfjall', '16.55'], ['hogfjall', '17.05'], ['tandadal', '17.15'], ['hundfjall', '17.25'], ['stoten', '17.50']] }
export const BUSS_HEM = { mora: '14.00', torg: [['stoten', '10.45'], ['hundfjall', '11.15'], ['tandadal', '11.20'], ['hogfjall', '11.30'], ['salfjall', '11.40'], ['experium', '11.45']] }
const torgLista = (buss) => buss.torg.map(([k, tid]) => ({ ...TORG[k], tid }))

// Mora station, där tåget och bussen möts.
export const MORA = { namn: 'Mora station', lat: 61.0046, lng: 14.5372 }

// Tåget i Mora, samma alla lördagar.
export const MORA_FRAMME = '14.05'
export const MORA_AVGANG = '15.15'

export const SKIDOR = '298 kr tur och retur och bokas i förväg'

// Längre än så från närmaste station är tåget inget rimligt förslag.
const MAX_KM = 60
const ORTER = new Set(['salen'])

const variantFor = (tabell, datum) => Object.values(tabell).find((v) => v.dagar.includes(datum))

/**
 * Tåget för en resa, eller null.
 *
 * @param slug   ortens slug
 * @param hem    { lat, lng } där läsaren bor
 * @param mal    { lat, lng } stugan eller orten, för närmaste hållplats
 * @param datum  'YYYY-MM-DD', dagen för resan i den riktningen
 * @param hemat  true för hemresan
 * @param efter  'YYYY-MM-DD'. Närmaste lördag måste ligga efter den dagen:
 *               i dag för resan dit, avresedagen för hemresan.
 * @returns { kor: true, station, tid, buss, torg } när tåget kör den dagen,
 *          { kor: false, station, nasta, annanVag } annars, null när det
 *          inte passar
 */
export function salentaget(slug, hem, mal, datum, { hemat = false, efter = '' } = {}) {
  if (!ORTER.has(slug) || !hem) return null
  const tabell = hemat ? HEM : DIT
  const narmast = (tider) => tider
    .map(([k, tid]) => ({ ...ST[k], tid, km: avstandKm(hem, ST[k]) }))
    .sort((a, b) => a.km - b.km)[0]

  const v = variantFor(tabell, datum)
  const s = v && narmast(v.tider)
  if (s && s.km <= MAX_KM) {
    const buss = hemat ? BUSS_HEM : BUSS_DIT
    const lista = torgLista(buss)
    const torg = mal ? lista.reduce((a, b) => (avstandKm(mal, b) < avstandKm(mal, a) ? b : a)) : lista[0]
    return { kor: true, station: s.namn, tid: s.tid, plats: { lat: s.lat, lng: s.lng }, buss: { mora: buss.mora, torg: lista }, torg }
  }

  // Inte den dagen, eller inte förbi läsaren den dagen: närmaste lördag
  // med tåg från en station nära läsaren, efter dagen i `efter`.
  const kandidater = Object.values(tabell).flatMap((x) => {
    const st = narmast(x.tider)
    return st.km <= MAX_KM ? x.dagar.filter((d) => d !== datum && d > efter).map((d) => ({ d, station: st.namn })) : []
  })
  if (!kandidater.length) return null
  const sist = kandidater.reduce((a, b) => (a.d > b.d ? a : b)).d
  if (datum > sist) return null
  const avstand = (d) => Math.abs(Date.parse(d) - Date.parse(datum))
  // Vid lika avstånd vinner den senare lördagen.
  const nasta = kandidater.sort((a, b) => avstand(a.d) - avstand(b.d) || (a.d < b.d ? 1 : -1))[0]
  // Mer än tre veckor bort hjälper inte den som redan valt vecka.
  if (avstand(nasta.d) > 21 * 86400000) return null
  // Alla lördagar förbi läsarens station, när de är få nog att räkna upp.
  const dagar = kandidater.filter((k) => k.station === nasta.station).map((k) => k.d).sort()
  return { kor: false, station: nasta.station, nasta: nasta.d, annanVag: v ? v.vag : null, dagar: dagar.length <= 6 ? dagar : null }
}
