/**
 * "Hur tar jag mig hit?" – svaret överst på /resa/<ort>, som vanlig text.
 *
 * Varför: folk googlar vägen till en ort ("buss till sälen" ca 1 000 i
 * månaden, "flyg till sälen" 880, "tåg till sälen" 590, "stockholm sälen"
 * 390), och Google såg bara planerarens tomma formulär. Underlag:
 * /mnt/project-files/alpkoll/sokord/reseplaneraren-sokord-2026-12-08.md
 *
 * Bilen kommer ur lib/restider.js, Snälltågets tider ur lib/resa/salentaget.js
 * och SJ ur TAGLINJER, så att rutan, ortsidan och planeraren säger samma sak.
 * Övriga tal är handkollade hos bolagen och står med datum.
 *
 * ── UPPDATERAS VARJE HÖST, när vintertidtabellerna släpps ──────────────
 * Källor och detaljer: /mnt/project-files/alpkoll/resa-svar/fakta-salen-2026-12-08.md
 */

import { bilresa, datumLista, SALEN_VIA_GBG_UT, SALEN_UTAN_STHLM_UT, TAGLINJER } from './restider'
import { DIT, BUSS_DIT } from './resa/salentaget'

/** 354 -> "cirka 6 tim" */
function timmar(min) {
  return `cirka ${Math.round(min / 60)} tim`
}

/** "10.55", "16.50" -> "5 tim 55 min" */
function mellan(fran, till) {
  const m = (t) => { const [h, mm] = t.split('.').map(Number); return h * 60 + mm }
  const d = m(till) - m(fran)
  const min = d % 60
  return `${Math.floor(d / 60)} tim${min ? ` ${min} min` : ''}`
}

const avgang = (variant, station) => DIT[variant].tider.find(([s]) => s === station)[1]
const LINDVALLEN = BUSS_DIT.torg.find(([t]) => t === 'experium')[1]
const SJ = TAGLINJER.find((l) => l.id === 'sj-salen')
const UTAN_STHLM = [...SALEN_VIA_GBG_UT, ...SALEN_UTAN_STHLM_UT]
const ORD = ['', 'En', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta']
const bil = (stad) => bilresa('salen', stad)

const STHLM_TAG = avgang(1, 'stockholm')
const MOLNDAL_TAG = avgang(2, 'molndal')
const MALMO_TAG = avgang(1, 'malmo')
const MALMO_TAG_SEN = avgang(3, 'malmo')

export const TA_SIG_DIT = {
  salen: {
    kontrollerat: '9 december 2026',
    sasong: 'vintern 2026/27',
    kallor: 'Tider och priser för vuxen, enkel väg, lästa hos SJ, Snälltåget, Fjällexpressen, Sälens flygplats och i Alpkolls flygsök (februari 2027). Vy:s pris via Omio 3 december.',
    stader: [
      {
        stad: 'Stockholm',
        svar: `Med bil tar det ${timmar(bil('Stockholm').minuter)}, och du åker när du vill. Utan bil går Snälltåget på lördagar och SJ på söndagar, båda med buss sista biten. Flyget torsdag och söndag går fortast men kostar mest.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Stockholm').minuter), detalj: `${bil('Stockholm').km} km utan raster.` },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(STHLM_TAG, LINDVALLEN), detalj: `Lördagar ${STHLM_TAG} från Stockholm C, byte till buss i Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: `${ORD[UTAN_STHLM.length]} lördagar stannar tåget inte i Stockholm: ${datumLista(UTAN_STHLM)}. Snälltåget kallar tiderna preliminära.` },
          { typ: 'tag', rubrik: 'SJ', pris: '590 kr', detalj: `${SJ.period[0].toUpperCase()}${SJ.period.slice(1)}, ${SJ.fran[0].avgang} från Stockholm C, i Mora 13.31 och buss vidare till backarna. Priset gäller tåg och buss.` },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: '7 tim 25 min', pris: '425 kr', detalj: 'Från Cityterminalen 09.45, framme i Sälens by 17.10.', nackdel: 'Stannar bara i Kläppen, Transtrand och Sälens by, inte i Lindvallen eller Tandådalen. Går 17 december–10 januari, 20 februari–7 mars och 20 mars–11 april.' },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 10 min i luften', pris: '1 035–1 255 kr', detalj: 'SAS från Arlanda torsdagar och söndagar 20 december–21 mars, plus fredagarna 26 februari och 5 mars. Bussen från flygplatsen tar 10–25 minuter och kostar 190–330 kr.', nackdel: 'Lägg till resan till Arlanda och att vara där i god tid.' },
        ],
      },
      {
        stad: 'Göteborg',
        svar: `Med bil tar det ${timmar(bil('Goteborg').minuter)}. Utan bil går Fjällexpressen hela vägen till Lindvallen, och Vy kör torsdag, lördag och söndag.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Goteborg').minuter), detalj: `${bil('Goteborg').km} km utan raster.` },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: '7 tim 20 min', pris: '435 kr', detalj: 'Från Nils Ericson-terminalen 10.00, framme i Lindvallen 17.20.' },
          { typ: 'buss', rubrik: 'Vy bus4you', tid: 'cirka 7 tim till Kläppen', pris: '500–1 500 kr', detalj: 'Torsdagar, lördagar och söndagar 10 december–11 april. Kör vidare till Lindvallen, Tandådalen, Hundfjället och Stöten.' },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(MOLNDAL_TAG, LINDVALLEN), detalj: `Från Mölndal, inte Göteborg C, ${MOLNDAL_TAG} fyra lördagar: ${datumLista(SALEN_VIA_GBG_UT)}. Buss från Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: 'Övriga lördagar går tåget inte via Göteborg.' },
          { typ: 'flyg', rubrik: 'Flyg', detalj: 'Inget direktflyg från Landvetter.' },
        ],
      },
      {
        stad: 'Malmö',
        svar: `Med bil är det en hel dag, ${timmar(bil('Malmo').minuter)}. Lördagståget går hela vägen till Mora utan byte. Flyget från Kastrup går fortast men kostar mest.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Malmo').minuter), detalj: `${bil('Malmo').km} km utan raster.` },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(MALMO_TAG, LINDVALLEN), detalj: `Lördagar ${MALMO_TAG} från Malmö C (${MALMO_TAG_SEN} den ${datumLista(DIT[3].dagar)}), byte till buss i Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: 'Snälltåget kallar tiderna preliminära.' },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: '11 tim 55 min', pris: '795 kr', detalj: 'Från Malmö C 05.25 via Göteborg, framme i Lindvallen 17.20.' },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 20 min i luften', pris: '2 100–2 900 kr', detalj: 'SAS från Kastrup torsdagar, lördagar och söndagar 17 december–28 mars.', nackdel: 'Inget flyg från Sturup. Lägg till resan till Kastrup.' },
        ],
      },
    ],
  },
}

export function taSigDit(slug) {
  return TA_SIG_DIT[slug] || null
}
