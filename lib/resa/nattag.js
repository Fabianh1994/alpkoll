/**
 * Nattågen till fjällen, för planerarens eget kort. Google visar inte
 * nattågen: en student i Uppsala som valde avresa efter 20.00 fick dagtåget
 * nästa morgon, fast SJ:s nattåg går varje kväll.
 *
 * Hämtat 2026-12-03 från:
 *   sj.se/allt-om-resan/sj-nattag/valkommen-ombord (tåg 70 från Stockholm C
 *     22.39, tåg 71 tillbaka, i Stockholm 05.05). Den 1 januari 2027 skrev
 *     sidan 22.40, med tider som gäller 13 december till 10 januari, men
 *     Trafikverkets avgångstavla hade 22.39 samma dag. Det stämmer med SJ:s
 *     bokning för 15 januari och 16 februari, se lib/restider.js.
 *   trafikverket.se/trafikinformation/tag (tåg 70 går via Uppsala och Gävle
 *     och vidare från Åre mot Duved 08.36 den 2 december 2026)
 *   snalltaget.se/tag-till-jamtland-harjedalen-vinter (tåg 3900/3904 från
 *     Stockholm C 22.55 och Uppsala C 23.35, Åre 07.35; hem tåg 3901/3903/
 *     3905 från Åre 16.40, Uppsala C 22.55–23.15; säsong 16 dec–25 apr)
 *
 * Bara tider som står i källorna skrivs ut. Ankomsttiden för SJ:s tåg står
 * som "på morgonen" eftersom vintertidtabellen kan flytta den.
 *
 * ── UPPDATERAS VARJE HÖST ─────────────────────────── se lib/fjalltag.js
 */

import { avstandKm } from './flygplatser'

export const HAMTAD = '2026-12-03'

const SJ = {
  bolag: 'SJ',
  namn: 'SJ Nattåg',
  dagar: null, // varje kväll
  dit: { fran: 'Stockholm C', tid: '22.39', via: 'Uppsala och Gävle', framme: 'på morgonen' },
  hem: { text: 'Tåg 71 går tillbaka på kvällen och är i Stockholm 05.05; du får ligga kvar till 06.45.' },
  kalla: 'https://www.sj.se/allt-om-resan/sj-nattag',
}

const SNALLTAGET = {
  bolag: 'Snälltåget',
  namn: 'Snälltågets nattåg',
  dagar: [3, 5, 6], // onsdag, fredag, lördag (getUTCDay)
  sasong: ['12-16', '04-25'],
  period: '16 december–25 april',
  dit: { fran: 'Stockholm C', tid: '22.55', framme: '07.35', franMalmo: '16.35', franUppsala: '23.35' },
  hem: { text: 'Hemresan går från Åre 16.40 på torsdagar, lördagar och söndagar och är i Uppsala kring 23 och i Stockholm strax före midnatt, i Malmö på morgonen.' },
  kalla: 'https://www.snalltaget.se/tag-till-are-vinter',
}

/** Orter där nattåget stannar i byn, med stationen. */
const ORTER = {
  are: { station: 'Åre', tag: [SJ, SNALLTAGET] },
}

const STOCKHOLM = { lat: 59.33, lng: 18.058 }
const MALMO = { lat: 55.609, lng: 13.0002 }
const UPPSALA = { lat: 59.858, lng: 17.646 }
const franUppsalaSJ = (hem) => avstandKm(hem, UPPSALA) < avstandKm(hem, STOCKHOLM)
const VECKODAG = ['söndagar', 'måndagar', 'tisdagar', 'onsdagar', 'torsdagar', 'fredagar', 'lördagar']

/**
 * Nattågen till en ort för en resa, eller null.
 *
 * @param slug   ortens slug
 * @param hem    { lat, lng } där läsaren bor
 * @param datum  'YYYY-MM-DD', kvällen tåget går
 * @returns { station, tag: [{ bolag, namn, kor, text, kalla }] }
 */
export function nattag(slug, hem, datum) {
  const ort = ORTER[slug]
  if (!ort || !hem) return null
  // Längre än så från Stockholm eller Malmö är nattåget inget rimligt förslag.
  const nara = avstandKm(hem, STOCKHOLM) <= 250 || avstandKm(hem, MALMO) <= 80
  if (!nara) return null
  const veckodag = new Date(`${datum}T12:00:00Z`).getUTCDay()
  const franMalmo = avstandKm(hem, MALMO) <= 80
  const tag = ort.tag
    .filter((t) => !franMalmo || t.dit.franMalmo)
    .map((t) => {
      const md = datum.slice(5)
      const iSasong = !t.sasong || md >= t.sasong[0] || md <= t.sasong[1]
      const kor = iSasong && (!t.dagar || t.dagar.includes(veckodag))
      const franUppsala = t.dit.franUppsala && avstandKm(hem, UPPSALA) < avstandKm(hem, STOCKHOLM)
      const avgang = franMalmo ? `från Malmö C ${t.dit.franMalmo}`
        : franUppsala ? `från Uppsala C ${t.dit.franUppsala} (Stockholm C ${t.dit.tid})`
          : `från ${t.dit.fran} ${t.dit.tid}${t.dit.via ? ` (stannar i ${t.dit.via})` : ''}`
      const framme = /^\d/.test(t.dit.framme) ? `i ${ort.station} ${t.dit.framme} nästa morgon` : `i ${ort.station} ${t.dit.framme}`
      const nar = (t.dagar ? `Går ${t.dagar.map((d) => VECKODAG[d]).join(', ').replace(/, ([^,]*)$/, ' och $1')}` : 'Går varje kväll') + (t.period ? ` ${t.period}` : '')
      return {
        bolag: t.bolag,
        namn: t.namn,
        kor,
        utanforSasong: !iSasong,
        text: `${nar}, ${avgang}, och är ${framme}.`,
        // Kvarliggningen gäller Stockholm; i Uppsala är tåget ute mitt i natten.
        hem: t.bolag === 'SJ' && !franMalmo && franUppsalaSJ(hem) ? `${t.hem.text} I Uppsala stannar det före Stockholm, alltså mitt i natten.` : t.hem.text,
        // SJ:s sökning tar avgångsstation och datum ur adressen (prövat
        // 2026-12-03); slutstationen väljer läsaren själv.
        kalla: t.bolag === 'SJ' && !franMalmo
          ? `https://www.sj.se/sok-resa/sok/${encodeURIComponent(franUppsalaSJ(hem) ? 'Uppsala Central' : 'Stockholm Central')}/till-station/${datum}`
          : t.kalla,
        kallaText: t.bolag === 'SJ' && !franMalmo ? 'Sök biljett hos SJ (välj Åre som slutstation)' : null,
        // Hemresan söks från Åre, som SJ:s adress inte tar; då bolagets sida.
        kallaHem: t.kalla,
      }
    })
  return tag.length ? { station: ort.station, tag } : null
}
