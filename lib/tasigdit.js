/**
 * "Hur tar jag mig hit?" – guiden /ta-sig-till-<ort>, som vanlig text.
 *
 * Varför: folk googlar vägen till en ort ("buss till sälen" ca 1 000 i
 * månaden, "flyg till sälen" 880, "tåg till sälen" 590, "stockholm sälen"
 * 390), och Google såg bara planerarens tomma formulär. Underlag:
 * /mnt/project-files/alpkoll/sokord/reseplaneraren-sokord-2026-12-08.md
 *
 * Bilen kommer ur lib/restider.js, Snälltågets Sälentider ur lib/resa/salentaget.js
 * och SJ:s och Snälltågets nattåg ur TAGLINJER, så att rutan, ortsidan och planeraren säger samma sak.
 * Övriga tal är handkollade hos bolagen och står med datum.
 *
 * ── UPPDATERAS VARJE HÖST, när vintertidtabellerna släpps ──────────────
 * Källor och detaljer: /mnt/project-files/alpkoll/resa-svar/fakta-salen-2026-12-08.md
 * och fakta-are-2026-12-13.md i samma mapp.
 */

import { bilresa, datumLista, SALEN_VIA_GBG_UT, SALEN_UTAN_STHLM_UT, TAGLINJER } from './restider'
import { DIT, BUSS_DIT, KALLA } from './resa/salentaget'

/** 354 -> "cirka 6 tim" */
function timmar(min) {
  return `cirka ${Math.round(min / 60)} tim`
}

const TAL = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton', 'tjugo']
/** 354 -> "ungefär sex timmar", för löptext */
function ord(min) {
  return `ungefär ${TAL[Math.round(min / 60)]} timmar`
}

/** "10.55", "16.50" -> "5 tim 55 min"; "22.39", "07.59" -> "9 tim 20 min" */
function mellan(fran, till) {
  const m = (t) => { const [h, mm] = t.split('.').map(Number); return h * 60 + mm }
  // Över midnatt för nattågen: 22.39 till 07.59 är 9 tim 20 min.
  const d = (m(till) - m(fran) + 24 * 60) % (24 * 60)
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
/** 1081 -> "1 081 km" */
const km = (n) => `${n.toLocaleString('sv-SE')} km`
const BIL_NACKDEL = 'Tiden räknar inte med raster, köer eller vinterväglag.'

const STHLM_TAG = avgang(1, 'stockholm')
const MOLNDAL_TAG = avgang(2, 'molndal')
const MALMO_TAG = avgang(1, 'malmo')
const MALMO_TAG_SEN = avgang(3, 'malmo')

// ── Åre ──────────────────────────────────────────────────────────────────
const bilAre = (stad) => bilresa('are', stad)
const karta = (fran, till) => ({ id: 'karta', url: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fran)}&destination=${encodeURIComponent(till)}`, text: 'Vägen på kartan' })
const SJ_NATT = TAGLINJER.find((l) => l.id === 'sj-jamtland')
const SNALL_NATT = TAGLINJER.find((l) => l.id === 'fjallen-jamtland')
const SJ_NATT_AVG = SJ_NATT?.fran?.[0]?.avgang
const SJ_NATT_FRAMME = SJ_NATT?.framme?.match(/Åre (\d\d\.\d\d)/)?.[1]
const SNALL_AVG = SNALL_NATT?.fran?.find((f) => f.stad === 'Stockholm')?.avgang
const SNALL_FRAMME = SNALL_NATT?.framme?.match(/Åre (\d\d\.\d\d)/)?.[1]
// Snälltågets tider från Malmö och Mölndal och SJ:s dagtåg står inte i
// TAGLINJER; de är lästa i bolagens tidtabeller 13 december 2026.
// Undantagen för Snälltåget (tåg 3900, 3902 och 3904) är lästa på
// snalltaget.se/tag-till-jamtland-harjedalen-vinter 15 december 2026.
const SNALL_MALMO = '16.35'
// Fredagståget 3904 via Göteborg. Avvikande tider står hos Snälltåget och
// räknas inte upp på kortet: fredagar 19/2, 26/2, 19/3 och 2/4 16.35;
// lördagar 23/1 och 6/3 15.25, 13/2 och 13/3 15.35. Snälltågets lista med
// söndagar i februari utelämnas: datumen är torsdagar 2027.
const SNALL_MALMO_FRE = '15.25'
const SNALL_MOLNDAL = '18.20'
const SNALLTAGET_ARE = 'https://www.snalltaget.se/tag-till-jamtland-harjedalen-vinter'
const SJ_LANK = { id: 'sj', url: 'https://www.sj.se/', text: 'Boka hos SJ' }
const SNALL_LANK = { id: 'snalltaget', url: SNALLTAGET_ARE, text: 'Boka hos Snälltåget' }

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
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Stockholm').minuter), detalj: `${km(bil('Stockholm').km)}.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=Stockholm&destination=S%C3%A4len', text: 'Vägen på kartan' } },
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
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Goteborg').minuter), detalj: `${km(bil('Goteborg').km)}.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=G%C3%B6teborg&destination=S%C3%A4len', text: 'Vägen på kartan' } },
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
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bil('Malmo').minuter), detalj: `${km(bil('Malmo').km)}.`, nackdel: BIL_NACKDEL, lank: { id: 'karta', url: 'https://www.google.com/maps/dir/?api=1&origin=Malm%C3%B6&destination=S%C3%A4len', text: 'Vägen på kartan' } },
          { typ: 'tag', rubrik: 'Snälltåget', tid: mellan(MALMO_TAG, LINDVALLEN), detalj: `Lördagar ${SNALL_PERIOD}, ${MALMO_TAG} från Malmö C (${MALMO_TAG_SEN} den ${DIT[3].dagar.map(dag).join(' och ')}), byte till buss i Mora, framme i Lindvallen ${LINDVALLEN}.`, nackdel: 'Snälltåget kallar tiderna preliminära.', lank: { id: 'snalltaget', url: KALLA, text: 'Boka hos Snälltåget' } },
          { typ: 'buss', rubrik: 'Fjällexpressen', tid: mellan('05.25', '17.20'), pris: '795 kr', detalj: 'Från Malmö C 05.25 via Göteborg, framme i Lindvallen 17.20. Går 17 december–11 april. Priset är läst för 13 februari.', lank: { id: 'fjallexpressen', url: 'https://www.fjallexpressen.se/', text: 'Boka hos Fjällexpressen' } },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 20 min i luften', pris: 'från cirka 2 100 kr i februari', detalj: 'SAS från Kastrup torsdagar, lördagar och söndagar 17 december–28 mars.', nackdel: 'Inget flyg från Sturup. Lägg till resan till Kastrup.', lank: { id: 'sas', url: 'https://www.flysas.com/sv-se/', text: 'Boka hos SAS' } },
        ],
      },
    ],
  },
  are: {
    namn: 'Åre',
    path: '/ta-sig-till-are',
    titel: 'Tåg, nattåg och flyg till Åre från Stockholm, Göteborg, Malmö',
    vagar: 'tåg, nattåg, bil och flyg',
    varBo: '/var-bo-i-are',
    kontrollerat: '15 december 2026',
    sasong: 'vintern 2026/27',
    // Snälltågets sista nattåg till Åre. SJ:s nattåg går längre, men utan
    // Snälltåget stämmer korten inte.
    slut: '2027-04-25',
    klart: Boolean(SJ_NATT_AVG && SJ_NATT_FRAMME && SNALL_AVG && SNALL_FRAMME),
    kallor: 'Tider och priser för vuxen, enkel väg, lästa hos SJ, Snälltåget och Åre Transfer och i Alpkolls flygsök för lördagarna 13 och 20 februari 2027.',
    stader: [
      {
        stad: 'Stockholm',
        id: 'stockholm',
        svar: `Tåget går hela vägen till Åre by. SJ:s dagtåg tar ungefär sju timmar, och nattåget är framme till frukost. Med bil tar det ${ord(bilAre('Stockholm').minuter)}. Flyget tar en timme, och sedan är det en timme till med transfer.`,
        satt: [
          { typ: 'tag', rubrik: 'SJ dagtåg', tid: mellan('07.49', '14.42'), pris: 'cirka 470–610 kr', detalj: 'Utan byte, 07.49 från Stockholm C, framme i Åre 14.42. Ett till går 12.12, framme 19.39.', lank: { ...SJ_LANK, id: 'sj-dag' } },
          { typ: 'tag', rubrik: 'SJ nattåg', tid: mellan(SJ_NATT_AVG, SJ_NATT_FRAMME), pris: 'från cirka 570 kr', detalj: `Varje kväll ${SJ_NATT_AVG} från Stockholm C, framme i Åre ${SJ_NATT_FRAMME}. Priset gäller sittplats. Ligg- och sovplats kostar mer.`, lank: { ...SJ_LANK, id: 'sj-natt' } },
          { typ: 'tag', rubrik: 'Snälltågets nattåg', tid: mellan(SNALL_AVG, SNALL_FRAMME), detalj: `${SNALL_AVG} från Stockholm C, framme i Åre ${SNALL_FRAMME}. Går 16 december–24 april, de flesta veckor på onsdagar, fredagar och lördagar och fler dagar runt jul och påsk. Kontrollera ditt datum hos Snälltåget.`, nackdel: 'Inget tåg onsdagarna 23 och 30 december, fredagarna 5 och 26 mars och fredagar efter 2 april. Priset för Stockholm har vi inte läst.', lank: SNALL_LANK },
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bilAre('Stockholm').minuter), detalj: `${km(bilAre('Stockholm').km)}.`, nackdel: BIL_NACKDEL, lank: karta('Stockholm', 'Åre') },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 5 min i luften', pris: 'från cirka 860 kr i februari', detalj: 'SAS från Arlanda till Åre Östersund flera gånger om dagen. Åre Transfer tar dig vidare till Åre och Duved på ungefär en timme för 438 kr, barn 219 kr.', nackdel: 'Lägg till resan till Arlanda och väntan där. Räkna med ungefär fyra timmar från Stockholm C till Åre.', lank: { id: 'sas', url: 'https://www.flysas.com/sv-se/', text: 'Boka hos SAS' } },
        ],
      },
      {
        stad: 'Göteborg',
        id: 'goteborg',
        svar: `Utan bil går Snälltågets nattåg från Mölndal de flesta fredagar till och med 12 mars, några dagar runt jul och flera dagar i april. Det är framme i Åre på morgonen. Andra dagar byter du i Stockholm. Med bil tar det ${ord(bilAre('Goteborg').minuter)}.`,
        satt: [
          { typ: 'tag', rubrik: 'Snälltågets nattåg', tid: mellan(SNALL_MOLNDAL, SNALL_FRAMME), detalj: `Från Göteborg-Mölndal, inte Göteborg C, ${SNALL_MOLNDAL} på fredagar 18 december–12 februari och 12 mars, framme i Åre ${SNALL_FRAMME}. Det går fler dagar, bland annat runt jul och i april, och 26 mars går tåget från Göteborg C. Kontrollera ditt datum hos Snälltåget.`, nackdel: 'Inget fredagståg från Mölndal 19 februari–5 mars, 19 mars och 2 april. Tur och retur på fredagståget bokas på en gång.', lank: SNALL_LANK },
          { typ: 'tag', rubrik: 'SJ via Stockholm', tid: mellan('08.11', '19.39'), pris: 'från cirka 1 250 kr', detalj: 'Dagtåg 08.11 från Göteborg C med byte i Stockholm, framme i Åre 19.39. På kvällen går 18.11 till Stockholm, och nattåget är framme i Åre 07.59.', lank: SJ_LANK },
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bilAre('Goteborg').minuter), detalj: `${km(bilAre('Goteborg').km)}.`, nackdel: BIL_NACKDEL, lank: karta('Göteborg', 'Åre') },
          { typ: 'flyg', rubrik: 'Flyg', detalj: 'Inget direktflyg från Landvetter. Flyger du, byter du på Arlanda.' },
        ],
      },
      {
        stad: 'Malmö',
        id: 'malmo',
        svar: `Nattåget går hela vägen från Malmö C utan byte, med Snälltåget eller vissa dagar SJ. Med bil är det ${ord(bilAre('Malmo').minuter)}.`,
        satt: [
          { typ: 'tag', rubrik: 'Snälltågets nattåg', tid: mellan(SNALL_MALMO, SNALL_FRAMME), pris: '900–1 600 kr', detalj: `Går 16 december–24 april. Onsdagar och lördagar ${SNALL_MALMO} från Malmö C, i april ${SNALL_MALMO_FRE} via Göteborg. Fredagar ${SNALL_MALMO_FRE} via Göteborg. Framme i Åre ${SNALL_FRAMME}. Vissa dagar går tåget vid en annan tid. Kontrollera ditt datum hos Snälltåget.`, nackdel: 'Inget tåg onsdagarna 23 och 30 december, fredagarna 5 och 26 mars och fredagar efter 2 april. Priset gäller sittplats och var högst på fredagar och lördagar i februari.', lank: SNALL_LANK },
          { typ: 'tag', rubrik: 'SJ via Stockholm', tid: mellan('16.07', SJ_NATT_FRAMME), pris: 'från cirka 600 kr', detalj: `Snabbtåg 16.07 från Malmö C till Stockholm och nattåget ${SJ_NATT_AVG}, framme i Åre ${SJ_NATT_FRAMME}. Vissa dagar går SJ:s nattåg 15.59 från Malmö C utan byte, framme 08.13, från cirka 650 kr.`, lank: SJ_LANK },
          { typ: 'bil', rubrik: 'Bil', tid: timmar(bilAre('Malmo').minuter), detalj: `${km(bilAre('Malmo').km)}.`, nackdel: BIL_NACKDEL, lank: karta('Malmö', 'Åre') },
          { typ: 'flyg', rubrik: 'Flyg', detalj: 'Inget direktflyg från Sturup eller Kastrup. Flyger du, byter du på Arlanda.' },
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
