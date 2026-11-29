/**
 * Snälltågets lördagståg Malmö–Mora med transferbuss till Sälen, vintern
 * 2026/27. Google visar inte transferbussen, så planeraren lägger fram
 * tåget själv när resan till Sälen går en lördag då det kör.
 *
 * Hämtat 2026-11-29 från boka.snalltaget.se/en/train-to-salen. Snälltåget
 * kallar tiderna preliminära. Tåget stannar inte vid samma stationer varje
 * lördag, och hemresan följer inte alltid samma variant som resan dit, så
 * datumen står per variant precis som i källan.
 *
 * ── UPPDATERAS VARJE HÖST ─────────────────────────── se lib/fjalltag.js
 */

import { avstandKm } from './flygplatser'

export const KALLA = 'https://www.snalltaget.se/tag-till-salen'
export const HAMTAD = '2026-11-29'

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
  molndal: { namn: 'Göteborg–Mölndal', lat: 57.656, lng: 12.013 },
}

// Dit: avgångstid från varje station, tåget är i Mora 14.05.
const DIT = {
  1: { dagar: ['2026-12-19', '2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-30', '2027-02-06', '2027-02-27', '2027-03-27', '2027-04-03'],
    tider: [['malmo', '05.55'], ['lund', '06.05'], ['hassleholm', '06.40'], ['alvesta', '07.25'], ['nassjo', '08.05'], ['linkoping', '09.00'], ['stockholm', '10.55'], ['uppsala', '11.25']] },
  2: { dagar: ['2027-01-23', '2027-02-13', '2027-03-06', '2027-03-13'],
    tider: [['malmo', '05.55'], ['lund', '06.05'], ['helsingborg', '06.45'], ['halmstad', '07.20'], ['molndal', '08.20']] },
  3: { dagar: ['2027-02-20', '2027-03-20'],
    tider: [['malmo', '07.15'], ['lund', '07.25'], ['hassleholm', '08.00'], ['alvesta', '08.40']] },
}

// Hem: ankomsttid till varje station, tåget går från Mora 15.15.
const HEM = {
  1: { dagar: ['2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23', '2027-02-06', '2027-02-13', '2027-03-06', '2027-04-03', '2027-04-10'],
    tider: [['uppsala', '17.50'], ['stockholm', '18.30'], ['linkoping', '20.20'], ['nassjo', '21.15'], ['alvesta', '21.55'], ['hassleholm', '22.35'], ['lund', '23.05'], ['malmo', '23.20']] },
  2: { dagar: ['2027-01-30', '2027-02-20', '2027-03-13', '2027-03-20'],
    tider: [['molndal', '21.00'], ['halmstad', '22.05'], ['helsingborg', '22.40'], ['lund', '23.05'], ['malmo', '23.20']] },
  3: { dagar: ['2027-02-27', '2027-03-27'],
    tider: [['alvesta', '20.35'], ['hassleholm', '21.20'], ['lund', '21.55'], ['malmo', '22.10']] },
}

// Transferbussen, samma alla lördagar.
export const BUSS_DIT = { mora: '14.50', torg: [['Lindvallen, Experiumtorget', '16.50'], ['Lindvallen, Sälfjällstorget', '16.55'], ['Högfjällshotellet', '17.05'], ['Tandådalstorget', '17.15'], ['Hundfjällstorget', '17.25'], ['Stötentorget', '17.50']] }
export const BUSS_HEM = { mora: '14.00', torg: [['Stötentorget', '10.45'], ['Hundfjällstorget', '11.15'], ['Tandådalstorget', '11.20'], ['Högfjällshotellet', '11.30'], ['Lindvallen, Sälfjällstorget', '11.40'], ['Lindvallen, Experiumtorget', '11.45']] }

export const SKIDOR = '298 kr tur och retur, förbokas'

// Längre än så från närmaste station är tåget inget rimligt förslag.
const MAX_KM = 60
const ORTER = new Set(['salen'])

const variantFor = (tabell, datum) => Object.values(tabell).find((v) => v.dagar.includes(datum))

/**
 * Tåget för en resa, eller null.
 *
 * @param slug   ortens slug
 * @param hem    { lat, lng } där läsaren bor
 * @param datum  'YYYY-MM-DD', dagen för resan i den riktningen
 * @param hemat  true för hemresan
 * @returns { kor: true, station, tid, buss } när tåget kör den dagen,
 *          { kor: false, station, nasta } när det kör en annan lördag,
 *          null när det inte passar
 */
export function salentaget(slug, hem, datum, hemat = false) {
  if (!ORTER.has(slug) || !hem) return null
  const tabell = hemat ? HEM : DIT
  const narmast = (tider) => tider
    .map(([k, tid]) => ({ ...ST[k], tid, km: avstandKm(hem, ST[k]) }))
    .sort((a, b) => a.km - b.km)[0]

  const v = variantFor(tabell, datum)
  const s = v && narmast(v.tider)
  if (s && s.km <= MAX_KM) {
    return { kor: true, station: s.namn, tid: s.tid, km: Math.round(s.km), buss: hemat ? BUSS_HEM : BUSS_DIT }
  }

  // Inte den dagen, eller inte förbi läsaren den dagen: närmaste lördag
  // med tåg från en station nära läsaren.
  const kandidater = Object.values(tabell).flatMap((x) => {
    const s = narmast(x.tider)
    return s.km <= MAX_KM ? x.dagar.map((d) => ({ d, station: s.namn })) : []
  })
  if (!kandidater.length) return null
  const sist = kandidater.reduce((a, b) => (a.d > b.d ? a : b)).d
  if (datum > sist) return null
  const avstand = (d) => Math.abs(Date.parse(d) - Date.parse(datum))
  const nasta = kandidater.filter((k) => k.d !== datum).sort((a, b) => avstand(a.d) - avstand(b.d) || (a.d < b.d ? -1 : 1))[0]
  // Mer än tre veckor bort hjälper inte den som redan valt vecka.
  if (avstand(nasta.d) > 21 * 86400000) return null
  return { kor: false, station: nasta.station, nasta: nasta.d }
}
