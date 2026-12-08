import { skrivDatum } from './valuta'

/**
 * Säsongen 2026/27 på ortsidan: när orten öppnar och stänger, och var
 * ortens egen snörapport och webbkamera finns.
 *
 * Vi skriver inga egna snösiffror. Snödjup och öppna nedfarter ändras
 * flera gånger om dagen, och ett tal vi inte mäter själva blir fel inom
 * några timmar. Därför länkar sidan till ortens egen rapport, och det
 * enda den själv säger är datum som orten har publicerat.
 *
 * Styrelsemötet 7 december 2026, förslag 2: /resort/hafjell hade 2 366
 * visningar i Google 8 nov–5 dec, plats 20 och 0 klick, varav ca 270 på
 * frågor om öppettider och snö. Sidan sade bara "November–april".
 *
 * Datumen ligger här och inte i databasen därför att de gäller en säsong
 * och ska bytas ut varje höst, som VERIFIERADE i lib/liftkortspriser.js.
 * season_start_month och season_end_month i databasen är fortfarande det
 * som jämförs mellan orterna.
 *
 * Fälten:
 *   oppnar      första dag med öppna liftar för allmänheten (ÅÅÅÅ-MM-DD),
 *               smygöppning och helgöppning medräknade, som
 *               season_start_month i databasen
 *   stanger     sista dag någon lift har öppet för allmänheten enligt orten,
 *               eller null när orten inte har publicerat den. Utan
 *               slutdatum visas efter öppningen bara länkarna.
 *   svar        valfri egen text till frågan "När öppnar …?", där ett
 *               enda datum skulle säga fel (Funäsfjällen)
 *   oppnade     true när öppningen är bekräftad i efterhand (pressmeddelande
 *               eller snörapport med öppna liftar). Utan den visas efter
 *               datumet bara länkarna, så att en uppskjuten öppning inte
 *               blir "Öppet till". Sätts för hand när öppningen
 *               har skett; varje höst börjar en ort utan den.
 *   snorapport  ortens egen sida med snödjup och öppna nedfarter, på
 *               svenska där orten har det
 *   webbkamera  ortens egen webbkamerasida
 *   kalla       var datumen är hämtade och när
 */
export const SASONGEN = {
  // Alpinco driver Hafjell. Öppettidssidan: "Hafjell Alpine resort are open
  // from 27. November - 11. April 2026/2027" (alpinco.com/en/hafjell/
  // opening-hours-winter, läst 7 december 2026). Öppningen bekräftad i
  // Alpincos pressmeddelande 25 november 2026 (NTB): "Hafjell åpner fredag
  // 27. november kl. 09.00", och snörapporten 7 december visade 6 av 18
  // liftar öppna. Snörapporten finns på svenska; webbkamerasidan likaså.
  hafjell: {
    oppnar: '2026-11-27',
    stanger: '2027-04-11',
    oppnade: true,
    snorapport: 'https://www.alpinco.com/sv/hafjell/rapport-om-sno',
    webbkamera: 'https://www.alpinco.com/sv/hafjell/webkamera',
    kalla: 'alpinco.com, öppettider vinter, läst 2026-12-07',
  },

  // SkiStar-orterna: datumen står på respektive orts sida om säsongsstart
  // och öppettider på skistar.com, lästa 8 december 2026. Snörapport och
  // webbkameror ligger under "Väder och backar" på svenska.
  // Sälen: smygöppning 27–29 november, dagligen från 4 december.
  // Lindvallen har öppet till 18 april, övriga områden till 11 april.
  salen: {
    oppnar: '2026-11-27',
    stanger: '2027-04-18',
    oppnade: true,
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/salen/vinter-i-salen/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/salen/vinter-i-salen/vader-och-backar/webbkameror-salen/',
    kalla: 'skistar.com, säsongsstart och öppettider Sälen, läst 2026-12-08',
  },
  // Trysil: smygöppning 27–29 november vid Turistsenteret, dagligen från
  // 4 december, sista dag 18 april.
  trysil: {
    oppnar: '2026-11-27',
    stanger: '2027-04-18',
    oppnade: true,
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/trysil/vinter-i-trysil/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/trysil/vinter-i-trysil/vader-och-backar/webbkameror-trysil/',
    kalla: 'skistar.com, säsongsstart och öppettider Trysil, läst 2026-12-08',
  },
  // Hemsedal: Hemsedal Skisenter har öppet 4 december–2 maj (officiell
  // invigning 12 december).
  hemsedal: {
    oppnar: '2026-12-04',
    stanger: '2027-05-02',
    oppnade: true,
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/hemsedal/vinter-i-hemsedal/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/hemsedal/vinter-i-hemsedal/vader-och-backar/webbkameror-hemsedal/',
    kalla: 'skistar.com, säsongsstart och öppettider Hemsedal, läst 2026-12-08',
  },
  // Åre: smygpremiär 4–6 december, dagligen från 10 december (invigning
  // 11 december). Åre by har öppet till 2 maj.
  are: {
    oppnar: '2026-12-04',
    stanger: '2027-05-02',
    oppnade: true,
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/vader-och-backar/webbkameror-are/',
    kalla: 'skistar.com, säsongsstart och öppettider Åre, läst 2026-12-08',
  },

  // Idre Fjäll: startsidan "SMYGÖPPNING DEN 11 DECEMBER". Snöröjet är
  // "säsongens finalvecka" med sista tävling fredag 2 april, och
  // öppettidssidan anger säsongen "19 december – 4 april".
  'idre-fjall': {
    oppnar: '2026-12-11',
    stanger: '2027-04-04',
    oppnade: false,
    snorapport: 'https://www.idrefjall.se/om-oss/information/vader/',
    webbkamera: 'https://www.idrefjall.se/om-oss/information/webbkameror/',
    kalla: 'idrefjall.se, startsidan, öppettider och Snöröjet, läst 2026-12-08',
  },
  // Kläppen: "Nu på fredag, den 11 december, öppnar vi för alpin
  // skidåkning" (Kläppen idag, 7 december). Liftarnas öppettider: fullt
  // till 4 april, sedan Örnen och Gladan fredag–söndag 7–25 april.
  klappen: {
    oppnar: '2026-12-11',
    stanger: '2027-04-25',
    oppnade: false,
    snorapport: 'https://www.klappen.se/klappen-idag/',
    webbkamera: 'https://www.klappen.se/klappen-idag/#webcam-section',
    kalla: 'klappen.se, Kläppen idag och liftarnas öppettider, läst 2026-12-08',
  },
  // Branäs: "11 DECEMBER ÖPPNAR VI BACKARNA", premiärhelg 11–13 december.
  // Sista dagen är inte publicerad.
  branas: {
    oppnar: '2026-12-11',
    stanger: null,
    oppnade: false,
    snorapport: 'https://www.branas.se/skidakning-i-branas/backar-och-vader/',
    webbkamera: 'https://www.branas.se/skidakning-i-branas/webbkameror/',
    kalla: 'branas.se, startsidan och liftkort, läst 2026-12-08',
  },
  // Hemavan: liftarnas öppettider vintern 26/27: fredag–söndag från
  // 27 november, dagligen 18 december–2 maj. Hemavans egen sajt är
  // hemavan.nu (hemavan.se är en annan sajt).
  hemavan: {
    oppnar: '2026-11-27',
    stanger: '2027-05-02',
    oppnade: true,
    snorapport: 'https://hemavan.nu/skidakning/pist-och-vaderrapport/',
    webbkamera: 'https://hemavan.nu/skidakning/webbkameror/',
    kalla: 'hemavan.nu, liftarnas öppettider, läst 2026-12-08',
  },
  // Funäsfjällen är sex anläggningar. Tänndalen har haft öppet sedan
  // premiären 24 oktober (tanndalen.com) och hade liftar öppna 8 december.
  // Tänndalens liftar: säsong 19 december–3 maj; Ramundberget öppnar
  // 19 december. Snörapport och webbkameror för alla sex finns på
  // destinationens sida "Funäsfjällen idag".
  funasfjallen: {
    oppnar: '2026-10-24',
    stanger: '2027-05-03',
    oppnade: true,
    svar: 'Funäsfjällen är sex anläggningar som öppnar på olika dagar. Tänndalen öppnade redan 24 oktober 2026, Ramundberget och storsäsongen i Tänndalen startar 19 december, och Tänndalens liftar har öppet till 3 maj 2027.',
    snorapport: 'https://funasfjallen.se/funasfjallen-idag/',
    webbkamera: 'https://www.tanndalen.com/paa-plats/webbkamera/',
    kalla: 'funasfjallen.se Funäsfjällen idag, tanndalen.com, ramundberget.se, läst 2026-12-08',
  },
}

// Rader utan publicerad sista dag (bara länkar efter öppningen) tas bort
// efter detta datum.
const SASONGEN_SLUT = '2027-05-31'

/** Dagens datum i Sverige som ÅÅÅÅ-MM-DD, så att jämförelsen följer svensk tid. */
function idagISverige(idag) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(idag)
}

/**
 * Det ortsidan ska visa om säsongen, eller null.
 *
 * Efter sista dagen visas ingenting: en rad om en säsong som är slut
 * svarar inte på något, och nästa säsongs datum finns inte än.
 */
export function sasongenFor(slug, idag = new Date()) {
  const s = SASONGEN[slug]
  if (!s) return null

  const dag = idagISverige(idag)
  if (dag > (s.stanger || SASONGEN_SLUT)) return null

  // Datumet har passerat men öppningen är inte bekräftad: ingen datumtext
  // alls, bara länkarna. "Öppnar 27 november" i december vore fel.
  const obekraftad = dag >= s.oppnar && !s.oppnade
  const harOppnat = dag >= s.oppnar && s.oppnade
  // "27 november", utan år: säsongen står redan i sammanhanget.
  const utanAr = (iso) => skrivDatum(iso).replace(/ \d{4}$/, '')
  return {
    // Kort form för ortsidan: "Öppet till 11 april" eller "Öppnar 27 november".
    kort: obekraftad ? null
      : harOppnat ? (s.stanger ? `Öppet till ${utanAr(s.stanger)}` : null)
      : `Öppnar ${utanAr(s.oppnar)}`,
    harOppnat,
    obekraftad,
    oppnarText: skrivDatum(s.oppnar),
    stangerText: s.stanger ? skrivDatum(s.stanger) : null,
    svar: s.svar || null,
    snorapport: s.snorapport || null,
    webbkamera: s.webbkamera || null,
  }
}
