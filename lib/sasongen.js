import { skrivDatum } from './valuta'

/**
 * Säsongen 2026/27 på ortsidan: när orten öppnar och stänger, och var
 * ortens egen snörapport och webbkamera finns.
 *
 * Vi skriver inget eget snödjup (prognosen på /snorapport är nysnö). Snödjup och öppna nedfarter ändras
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
 *   oppnar      första dag med liftar öppna varje dag (ÅÅÅÅ-MM-DD). En
 *               smygpremiär eller helgöppning före den räknas inte, så
 *               att raden aldrig säger "Öppet till" en vardag när orten
 *               är stängd. Smygöppningen nämns i stället i svar.
 *   stanger     sista dag någon lift har öppet för allmänheten enligt orten,
 *               eller säsongens slut när orten bara anger den (Idre),
 *               eller null när orten inte har publicerat den. Utan
 *               slutdatum visas efter öppningen bara länkarna.
 *   fore        valfri egen text i raden före öppningen (Hemavan har
 *               helgöppet innan det blir dagligt)
 *   oppet       valfri egen text i raden efter öppningen, när sista dagen
 *               bara gäller ett område (Sälen, Åre, Funäsfjällen)
 *   svar        valfri egen text till frågan "När öppnar …?". Skrivs så
 *               att den stämmer både före och efter öppningen.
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
    oppnar: '2026-12-04',
    stanger: '2027-04-18',
    oppnade: true,
    oppet: 'Öppet till 11 april, Lindvallen till 18 april',
    svar: 'Sälen har öppet varje dag från 4 december 2026. De flesta områden stänger 11 april 2027 och Lindvallen 18 april. Lindvallen smygöppnade 27–29 november.',
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/salen/vinter-i-salen/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/salen/vinter-i-salen/vader-och-backar/webbkameror-salen/',
    kalla: 'skistar.com, säsongsstart och öppettider Sälen, läst 2026-12-08',
  },
  // Trysil: smygöppning 27–29 november vid Turistsenteret, dagligen från
  // 4 december, sista dag 18 april.
  trysil: {
    oppnar: '2026-12-04',
    stanger: '2027-04-18',
    oppnade: true,
    svar: 'Trysil har öppet varje dag 4 december 2026–18 april 2027. Turistsenteret smygöppnade 27–29 november.',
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
    oppnar: '2026-12-10',
    stanger: '2027-05-02',
    oppnade: true,
    oppet: 'Åre by öppet till 2 maj',
    svar: 'Åre har öppet varje dag 10 december 2026–2 maj 2027 (Åre by). Smygpremiären var 4–6 december.',
    snorapport: 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/vader-och-backar/',
    webbkamera: 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/vader-och-backar/webbkameror-are/',
    kalla: 'skistar.com, säsongsstart och öppettider Åre, läst 2026-12-08',
  },

  // Idre Fjäll: startsidan "SMYGÖPPNING DEN 11 DECEMBER". Öppettidssidan
  // anger "Snögaranti och säsong 19 december – 4 april", och skidsidan
  // "Snögarantin gäller under vintersäsongen 26/27 mellan 19 december -
  // 4 april". Ett separat datum för sista liftdagen finns inte
  // (öppettider, skidsidan, vanliga frågor och evenemangen lästa
  // 15 december). Raden säger därför "Säsongen till", inte "Öppet till",
  // eftersom liftarna kan gå längre än säsongen Idre säljer. stanger
  // är satt så att raden försvinner efter 4 april. Öppet varje dag före
  // 19 december gick inte att bekräfta (12 december). Öppningen bekräftad
  // 21 december: startsidans driftrapport visade 17 av 24 liftar och 22 av
  // 41 pister öppna.
  'idre-fjall': {
    oppnar: '2026-12-19',
    stanger: '2027-04-04',
    oppnade: true,
    fore: 'Delvis öppet, säsongen börjar 19 december',
    oppet: 'Säsongen till 4 april',
    svar: 'Idre Fjäll smygöppnade 11 december 2026. Säsongen är 19 december 2026–4 april 2027.',
    snorapport: 'https://www.idrefjall.se/om-oss/information/vader/',
    webbkamera: 'https://www.idrefjall.se/om-oss/information/webbkameror/',
    kalla: 'idrefjall.se, startsidan, öppettider, skidsidan och driftrapporten, läst 2026-12-21',
  },
  // Kläppen: "Nu på fredag, den 11 december, öppnar vi för alpin
  // skidåkning" (Kläppen idag, 7 december). Liftarnas öppettider: fullt
  // till 4 april, sedan Örnen och Gladan fredag–söndag 7–25 april.
  klappen: {
    oppnar: '2026-12-11',
    stanger: '2027-04-25',
    oppnade: true,
    oppet: 'Öppet till 4 april, fredag–söndag till 25 april',
    svar: 'Kläppen har öppet 11 december 2026–4 april 2027 och sedan fredag–söndag till 25 april.',
    snorapport: 'https://www.klappen.se/klappen-idag/',
    webbkamera: 'https://www.klappen.se/klappen-idag/#webcam-section',
    kalla: 'klappen.se, Kläppen idag och liftarnas öppettider, läst 2026-12-08',
  },
  // Stöten: "Säsongen 2026/2027 är 10 december – 11 april" (stoten.se,
  // öppettider). Dagsrapporten 21 december: "I dag öppnar vi ytterligare 8
  // backar och 3 liftar" (stoten.se, Backar & väder).
  stoten: {
    oppnar: '2026-12-10',
    stanger: '2027-04-11',
    oppnade: true,
    snorapport: 'https://www.stoten.se/backar-vader/',
    webbkamera: 'https://www.stoten.se/webbkameror/',
    kalla: 'stoten.se, öppettider och Backar & väder, läst 2026-12-21',
  },
  // Romme Alpin: dagligen 19 december–4 april (rommealpin.se, öppettider).
  // 1 januari var alla 34 nedfarter och 14 liftar öppna.
  'romme-alpin': {
    oppnar: '2026-12-19',
    stanger: '2027-04-04',
    oppnade: true,
    svar: 'Romme Alpin hade försäsongshelg 12–13 december 2026 och har öppet varje dag 19 december 2026–4 april 2027.',
    snorapport: 'https://www.rommealpin.se/sv/romme-idag',
    webbkamera: 'https://www.rommealpin.se/sv/romme-idag#webcam',
    kalla: 'rommealpin.se, öppettider och Romme just nu, läst 2027-01-01',
  },
  // Kungsberget: "Premiärhelg 11–13 december", "Säsongsavslutning 4 april"
  // (kungsberget.se, öppettider). Vilken dag det blev öppet varje dag står
  // inte; 1 januari var 13 av 24 nedfarter öppna.
  kungsberget: {
    oppnar: '2026-12-11',
    stanger: '2027-04-04',
    oppnade: true,
    svar: 'Kungsberget hade premiärhelg 11–13 december 2026 och har öppet till och med 4 april 2027.',
    snorapport: 'https://www.kungsberget.se/skidakning-i-kungsberget/backar-och-vader/',
    webbkamera: 'https://www.kungsberget.se/skidakning-i-kungsberget/webbkameror/',
    kalla: 'kungsberget.se, öppettider och Backar och väder, läst 2027-01-01',
  },
  // Branäs: premiärhelg 11–13 december, stängt 14–17 december, sedan
  // öppet från 18 december. "Säsongsavslutning 4 april" (branas.se,
  // läst 12 december). Öppningen bekräftad 21 december: 25 av 33 liftar
  // och 29 av 35 backar öppna enligt branas.se.
  branas: {
    oppnar: '2026-12-18',
    stanger: '2027-04-04',
    oppnade: true,
    fore: 'Öppet varje dag från 18 december',
    svar: 'Branäs hade premiärhelg 11–13 december 2026 och har öppet 18 december 2026–4 april 2027.',
    snorapport: 'https://www.branas.se/skidakning-i-branas/backar-och-vader/',
    webbkamera: 'https://www.branas.se/skidakning-i-branas/webbkameror/',
    kalla: 'branas.se, startsidan, öppettider och säsongsavslutning, läst 2026-12-12; öppna liftar läst 2026-12-21',
  },
  // Hemavan: liftarnas öppettider vintern 26/27: fredag–söndag från
  // 27 november, dagligen 18 december–2 maj. Hemavans egen sajt är
  // hemavan.nu (hemavan.se är en annan sajt). Öppningen bekräftad
  // 21 december: startsidan visade 6 av 10 liftar öppna och "Säsongen är
  // igång", och öppettiderna "18 dec–19 feb, Dagligen, 10–16".
  hemavan: {
    oppnar: '2026-12-18',
    stanger: '2027-05-02',
    oppnade: true,
    fore: 'Helgöppet, varje dag från 18 december',
    svar: 'Hemavan hade helgöppet 27 november–13 december 2026 och har öppet varje dag 18 december 2026–2 maj 2027.',
    snorapport: 'https://hemavan.nu/skidakning/pist-och-vaderrapport/',
    webbkamera: 'https://hemavan.nu/skidakning/webbkameror/',
    kalla: 'hemavan.nu, startsidan och liftarnas öppettider, läst 2026-12-21',
  },
  // Funäsfjällen är sex anläggningar. Tänndalen har haft öppet sedan
  // premiären 24 oktober (tanndalen.com) och hade liftar öppna 8 december.
  // Tänndalens liftar: säsong 19 december–3 maj, där bara Hamra har öppet
  // sista veckan; Ramundberget öppnar 19 december. Snörapporten för alla
  // sex finns på destinationens sida "Funäsfjällen idag"; webbkameran är
  // Tänndalens, eftersom destinationssidan inte har någon. Öppningen
  // bekräftad 21 december: Tänndalen 14 av 15 liftar och Ramundberget 9 av
  // 10 öppna, och Funäsfjällen idag "Hela skidområdet dagligen 19/12 – 7/2"
  // och "8/2 – 18/4", sedan Buskvallen och Hamra till 25/4 och Hamra ensam
  // till 3/5 (Tänndalens liftar).
  funasfjallen: {
    oppnar: '2026-12-19',
    stanger: '2027-05-03',
    oppnade: true,
    fore: 'Delvis öppet, allt från 19 december',
    oppet: 'Tänndalen öppet till 18 april, Hamra till 3 maj',
    svar: 'Funäsfjällen är sex anläggningar som öppnar på olika dagar. I Tänndalen går några liftar sedan 24 oktober 2026. Hela Tänndalen och Ramundberget har öppet varje dag från 19 december. Sist stänger Hamra i Tänndalen, 3 maj 2027.',
    snorapport: 'https://funasfjallen.se/funasfjallen-idag/',
    webbkamera: 'https://www.tanndalen.com/paa-plats/webbkamera/',
    kalla: 'funasfjallen.se Funäsfjällen idag, tanndalen.com, ramundberget.se, läst 2026-12-21',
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
      : harOppnat ? (s.oppet || (s.stanger ? `Öppet till ${utanAr(s.stanger)}` : null))
      : (s.fore || `Öppnar ${utanAr(s.oppnar)}`),
    harOppnat,
    obekraftad,
    oppnarText: skrivDatum(s.oppnar),
    stangerText: s.stanger ? skrivDatum(s.stanger) : null,
    svar: s.svar || null,
    snorapport: s.snorapport || null,
    webbkamera: s.webbkamera || null,
  }
}
