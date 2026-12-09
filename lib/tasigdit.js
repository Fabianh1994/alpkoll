/**
 * "Hur tar jag mig hit?" – guiden /ta-sig-till-<ort>, som vanlig text.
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
import { DIT, BUSS_DIT, KALLA } from './resa/salentaget'

/** 354 -> "cirka 6 tim" */
function timmar(min) {
  return `cirka ${Math.round(min / 60)} tim`
}

const TAL = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton']
/** 354 -> "ungefär sex timmar", för löptext */
function ord(min) {
  return `ungefär ${TAL[Math.round(min / 60)]} timmar`
}

/** "10.55", "16.50" -> "5 tim 55 min" */
function mellan(fran, till) {
  const m = (t) => { const [h, mm] = t.split('.').map(Number); return h * 60 + mm }
  const d = m(till) - m(fran)
  const min = d % 60
  return `${Math.floor(d / 60)} tim${min ? ` ${min} min` : ''}`
}

// Vakt: saknas en tid i tidtabellsdatan ska bara rutan försvinna, inte
// hela /resa-sidan (modulen laddas för alla orter).
const hitta = (lista, nyckel) => (lista?.find(([k]) => k === nyckel) || [])[1]
const avgang = (variant, station) => hitta(DIT[variant]?.tider, station)
const LINDVALLEN = hitta(BUSS_DIT.torg, 'experium')
const SJ = TAGLINJER.find((l) => l.id === 'sj-salen')
const SJ_MORA = SJ?.framme?.match(/Mora (\d\d\.\d\d)/)?.[1]
const MANAD = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
/** '2027-02-20' -> "20 februari" */
const dag = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MANAD[m - 1]}` }
// Snälltågets lördagar till Sälen, första och sista ur tidtabellen.
const LORDAGAR = Object.values(DIT).flatMap((v) => v.dagar).sort()
const SNALL_PERIOD = `${dag(LORDAGAR[0])}–${dag(LORDAGAR.at(-1))}`
const UTAN_STHLM = [...SALEN_VIA_GBG_UT, ...SALEN_UTAN_STHLM_UT]
const ORD = ['', 'En', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta']
const bil = (stad) => bilresa('salen', stad)
const BIL_NACKDEL = 'Tiden räknar inte med raster, köer eller vinterväglag.'

const STHLM_TAG = avgang(1, 'stockholm')
const MOLNDAL_TAG = avgang(2, 'molndal')
const MALMO_TAG = avgang(1, 'malmo')
const MALMO_TAG_SEN = avgang(3, 'malmo')

export const TA_SIG_DIT = {
  salen: {
    namn: 'Sälen',
    path: '/ta-sig-till-salen',
    varBo: '/var-bo-i-salen',
    kontrollerat: '9 december 2026',
    sasong: 'vintern 2026/27',
    // Sista dagen något i rutan trafikerar. Därefter visas den inte.
    slut: '2027-04-11',
    klart: Boolean(LINDVALLEN && STHLM_TAG && MOLNDAL_TAG && MALMO_TAG && MALMO_TAG_SEN && SJ && SJ_MORA),
    kallor: 'Tider och priser för vuxen, enkel väg, lästa hos SJ, Snälltåget, Fjällexpressen, Sälens flygplats och i Alpkolls flygsök (februari 2027). Vy:s pris via Omio 3 december.',
    stader: [
      {
        stad: 'Stockholm',
        id: 'stockholm',
        svar: `Med bil tar det ${ord(bil('Stockholm').minuter)}, och du åker när du vill. Utan bil går Snälltåget på lördagar och SJ på söndagar, båda med buss sista biten. Flyget torsdag och söndag går fortast men kostar mest.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Stockholm').minuter), detalj: `${bil('Stockholm').km} km.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=Stockholm&destination=S%C3%A4len', text: 'Vägen på kartan' } },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(STHLM_TAG, LINDVALLEN), detalj: `Lördagar ${SNALL_PERIOD}, ${STHLM_TAG} från Stockholm C, byte till buss i Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: `${ORD[UTAN_STHLM.length]} lördagar stannar tåget inte i Stockholm: ${datumLista(UTAN_STHLM)}. Snälltåget kallar tiderna preliminära.`, lank: { id: 'snalltaget', url: KALLA, text: 'Boka hos Snälltåget' } },
          { typ: 'tag', rubrik: 'SJ', pris: '590 kr', detalj: `${SJ?.period?.[0]?.toUpperCase()}${SJ?.period?.slice(1)}, ${SJ?.fran?.[0]?.avgang} från Stockholm C, i Mora ${SJ_MORA} och buss vidare till backarna. Priset gäller tåg och buss.`, lank: { id: 'sj', url: 'https://www.sj.se/', text: 'Boka hos SJ' } },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: mellan('09.45', '17.10'), pris: '425 kr', detalj: 'Från Cityterminalen 09.45, framme i Sälens by 17.10.', nackdel: 'Stannar bara i Kläppen, Transtrand och Sälens by, inte i Lindvallen eller Tandådalen. Går 17 december–10 januari, 20 februari–7 mars och 20 mars–11 april.', lank: { id: 'fjallexpressen', url: 'https://www.fjallexpressen.se/', text: 'Boka hos Fjällexpressen' } },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 10 min i luften', pris: 'från cirka 1 000 kr i februari', detalj: 'SAS från Arlanda torsdagar och söndagar 20 december–21 mars, plus fredagarna 26 februari och 5 mars. Bussen från flygplatsen tar 10–25 minuter och kostar 190–330 kr.', nackdel: 'Lägg till resan till Arlanda och att vara där i god tid.', lank: { id: 'sas', url: 'https://www.flysas.com/sv-se/', text: 'Boka hos SAS' } },
        ],
      },
      {
        stad: 'Göteborg',
        id: 'goteborg',
        svar: `Med bil tar det ${ord(bil('Goteborg').minuter)}. Utan bil går Fjällexpressen hela vägen till Lindvallen, och Vy kör torsdag, lördag och söndag. Snälltåget från Mölndal går ${ORD[SALEN_VIA_GBG_UT.length].toLowerCase()} lördagar, bland dem ${dag(SALEN_VIA_GBG_UT.find((d) => d.slice(5, 7) === '02'))} inför sportlovet.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Goteborg').minuter), detalj: `${bil('Goteborg').km} km.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=G%C3%B6teborg&destination=S%C3%A4len', text: 'Vägen på kartan' } },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: mellan('10.00', '17.20'), pris: '435 kr', detalj: 'Från Nils Ericson-terminalen 10.00, framme i Lindvallen 17.20. Går 17 december–11 april. Priset är läst för 13 februari.', lank: { id: 'fjallexpressen', url: 'https://www.fjallexpressen.se/', text: 'Boka hos Fjällexpressen' } },
          { typ: 'buss', rubrik: 'Vy bus4you', tid: 'cirka 7 tim till Kläppen', pris: '500–1 500 kr', detalj: 'Torsdagar, lördagar och söndagar 10 december–11 april. Kör vidare till Lindvallen, Tandådalen, Hundfjället och Stöten.', lank: { id: 'vy', url: 'https://www.bus4you.se/destinationer/salen', text: 'Boka hos Vy' } },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(MOLNDAL_TAG, LINDVALLEN), detalj: `Från Mölndal, inte Göteborg C, ${MOLNDAL_TAG} ${ORD[SALEN_VIA_GBG_UT.length].toLowerCase()} lördagar: ${datumLista(SALEN_VIA_GBG_UT)}. Buss från Mora, framme i Lindvallen ${LINDVALLEN}.`, lank: { id: 'snalltaget', url: KALLA, text: 'Boka hos Snälltåget' } },
          { typ: 'flyg', rubrik: 'Flyg', detalj: 'Inget direktflyg från Landvetter.' },
        ],
      },
      {
        stad: 'Malmö',
        id: 'malmo',
        svar: `Med bil är det en hel dag, ${ord(bil('Malmo').minuter)}. Lördagståget går hela vägen till Mora utan byte. Flyget från Kastrup går fortast men kostar mest.`,
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Malmo').minuter), detalj: `${bil('Malmo').km} km.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=Malm%C3%B6&destination=S%C3%A4len', text: 'Vägen på kartan' } },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(MALMO_TAG, LINDVALLEN), detalj: `Lördagar ${SNALL_PERIOD}, ${MALMO_TAG} från Malmö C (${MALMO_TAG_SEN} den ${DIT[3].dagar.map(dag).join(' och ')}), byte till buss i Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: 'Snälltåget kallar tiderna preliminära.', lank: { id: 'snalltaget', url: KALLA, text: 'Boka hos Snälltåget' } },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: mellan('05.25', '17.20'), pris: '795 kr', detalj: 'Från Malmö C 05.25 via Göteborg, framme i Lindvallen 17.20. Går 17 december–11 april. Priset är läst för 13 februari.', lank: { id: 'fjallexpressen', url: 'https://www.fjallexpressen.se/', text: 'Boka hos Fjällexpressen' } },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 20 min i luften', pris: 'från cirka 2 100 kr i februari', detalj: 'SAS från Kastrup torsdagar, lördagar och söndagar 17 december–28 mars.', nackdel: 'Inget flyg från Sturup. Lägg till resan till Kastrup.', lank: { id: 'sas', url: 'https://www.flysas.com/sv-se/', text: 'Boka hos SAS' } },
        ],
      },
    ],
  },
}

/** Rutan för en ort, eller null om den saknas, är ofullständig eller säsongen är slut. */
export function taSigDit(slug, idag = new Date()) {
  const d = TA_SIG_DIT[slug]
  if (!d || !d.klart) return null
  if (idag > new Date(`${d.slut}T23:59:59+02:00`)) return null
  return d
}
