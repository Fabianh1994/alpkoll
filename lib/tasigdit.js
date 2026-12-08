/**
 * "Hur tar jag mig hit?" – svaret överst på /resa/<ort>, som vanlig text.
 *
 * Varför: folk googlar vägen till en ort ("buss till sälen" ca 1 000 i
 * månaden, "flyg till sälen" 880, "tåg till sälen" 590, "stockholm sälen"
 * 390), och Google såg bara planerarens tomma formulär. Ingen av sidorna som
 * rankar (SkiStar, bolagen, Omio) ställer bil, buss, tåg och flyg bredvid
 * varandra med restid och pris från en viss stad. Underlag:
 * /mnt/project-files/alpkoll/sokord/reseplaneraren-sokord-2026-12-08.md
 *
 * Talen är handkollade hos bolagen och står med datum. Bilen kommer ur
 * lib/restider.js (samma mätning som ortsidan). Planeraren under räknar
 * det exakta från läsarens egen adress.
 *
 * ── UPPDATERAS VARJE HÖST, när vintertidtabellerna släpps ──────────────
 * Källor och detaljer: /mnt/project-files/alpkoll/resa-svar/fakta-salen-2026-12-08.md
 */

import { bilresa, datumLista, SALEN_VIA_GBG_UT, SALEN_UTAN_STHLM_UT } from './restider'

/** "5 h 54 min" -> "cirka 6 timmar" */
function timmar(min) {
  return `cirka ${Math.round(min / 60)} tim`
}

const salenBil = (stad) => bilresa('salen', stad)

// Lördagarna då Snälltåget till Mora inte stannar i Stockholm, ur samma
// lista som ortsidan och planeraren använder.
const UTAN_STHLM = [...SALEN_VIA_GBG_UT, ...SALEN_UTAN_STHLM_UT]
const ORD = ['', 'En', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta']

export const TA_SIG_DIT = {
  salen: {
    kontrollerat: '8 december 2026',
    sasong: 'vintern 2026/27',
    kallor: 'Tider och priser från SJ, Snälltåget, Sälens flygplats tidtabell, Alpkolls flygsök och Vy (pris via Omio). Fjällexpressens priser har vi inte kunnat läsa.',
    stader: [
      {
        stad: 'Stockholm',
        svar: 'Bilen är enklast, cirka 6 timmar. Utan bil tar du tåget en lördag eller söndag, eller flyget på torsdag och söndag om tiden är viktigast.',
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(salenBil('Stockholm').minuter), detalj: `${salenBil('Stockholm').km} km utan raster. Alla dagar.` },
          { typ: 'tag', rubrik: 'Tåg och buss', tid: 'cirka 6 tim', pris: 'SJ 590 kr vuxen enkel väg', detalj: 'Snälltåget lördagar 10.55, framme i Lindvallen 16.50. SJ söndagar 17 januari–4 april, 590 kr med bussen från Mora.', nackdel: `${ORD[UTAN_STHLM.length]} lördagar stannar Snälltåget inte i Stockholm: ${datumLista(UTAN_STHLM)}. Snälltåget kallar tiderna preliminära.` },
          { typ: 'buss', rubrik: 'Buss', tid: null, detalj: 'Fjällexpressen från Cityterminalen.', nackdel: 'Går bara vissa veckor och stannar i Kläppen, Transtrand och Sälens by, inte i Lindvallen eller Tandådalen.' },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 10 min i luften', pris: 'från 1 035 kr enkel väg i februari', detalj: 'SAS från Arlanda torsdagar och söndagar, 20 december–21 mars. Bussen från flygplatsen tar 10–25 minuter och kostar 190–330 kr.', nackdel: 'Lägg till resan till Arlanda och att vara där i god tid.' },
        ],
      },
      {
        stad: 'Göteborg',
        svar: 'Bil, cirka 7 timmar, eller direktbussen på torsdag, lördag och söndag, som stannar vid backarna.',
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(salenBil('Goteborg').minuter), detalj: `${salenBil('Goteborg').km} km utan raster. Alla dagar.` },
          { typ: 'tag', rubrik: 'Tåg och buss', tid: 'cirka 8 ½ tim', detalj: `Snälltåget går från Mölndal, inte Göteborg C, kl. 08.20 fyra lördagar: ${datumLista(SALEN_VIA_GBG_UT)}.`, nackdel: 'Övriga lördagar går tåget inte via Göteborg.' },
          { typ: 'buss', rubrik: 'Buss', tid: 'cirka 7 tim till Kläppen', pris: 'från ca 500 kr', detalj: 'Vy bus4you från Nils Ericson-terminalen torsdagar, lördagar och söndagar, 10 december–11 april. Kör vidare till Lindvallen, Tandådalen, Hundfjället och Stöten. Fjällexpressen kör också.' },
          { typ: 'flyg', rubrik: 'Flyg', tid: null, detalj: 'Inget direktflyg från Landvetter.' },
        ],
      },
      {
        stad: 'Malmö',
        svar: 'Utan bil är lördagståget smidigast: inget byte förrän bussen i Mora, framme 16.50. Snabbast är flyget från Kastrup.',
        satt: [
          { typ: 'bil', rubrik: 'Bil', tid: timmar(salenBil('Malmo').minuter), detalj: `${salenBil('Malmo').km} km utan raster. En hel dag bakom ratten.` },
          { typ: 'tag', rubrik: 'Tåg och buss', tid: 'cirka 11 tim', detalj: 'Snälltåget lördagar från Malmö C 05.55 (07.15 den 20 februari och 20 mars), framme i Lindvallen 16.50.', nackdel: 'Snälltåget kallar tiderna preliminära.' },
          { typ: 'buss', rubrik: 'Buss', tid: null, detalj: 'Fjällexpressen via Göteborg, hela vägen till backarna.' },
          { typ: 'flyg', rubrik: 'Flyg', tid: '1 tim 20 min i luften', detalj: 'SAS från Kastrup torsdagar, lördagar och söndagar, 17 december–28 mars.', nackdel: 'Inget flyg från Sturup.' },
        ],
      },
    ],
  },
}

export function taSigDit(slug) {
  return TA_SIG_DIT[slug] || null
}
