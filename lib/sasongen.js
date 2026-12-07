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
 *   oppnar      första dag med öppna liftar för allmänheten (ÅÅÅÅ-MM-DD)
 *   stanger     sista dag i vintersäsongen enligt orten. Visas som "Planerad
 *               sista dag": orter flyttar slutet efter snön och påsken.
 *   oppnade     true när öppningen är bekräftad i efterhand (pressmeddelande
 *               eller snörapport med öppna liftar). Utan den står "Planerad
 *               öppning" även efter datumet, så att en uppskjuten öppning
 *               inte blir en felaktig mening. Sätts för hand när öppningen
 *               har skett; varje höst börjar en ort utan den.
 *   snorapport  ortens egen sida med snödjup och öppna nedfarter, på
 *               svenska där orten har det
 *   webbkamera  ortens egen webbkamerasida
 *   kalla       var datumen är hämtade och när
 */
export const SASONG = '2026/27'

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
}

/** Dagens datum i Sverige som ÅÅÅÅ-MM-DD, så att jämförelsen följer svensk tid. */
function idagISverige(idag) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(idag)
}

/**
 * Det ortsidan ska visa om säsongen, eller null.
 *
 * Efter sista dagen visas ingenting: en ruta om en säsong som är slut
 * svarar inte på något, och nästa säsongs datum finns inte än.
 */
export function sasongenFor(slug, idag = new Date()) {
  const s = SASONGEN[slug]
  if (!s) return null

  const dag = idagISverige(idag)
  if (dag > s.stanger) return null

  const harOppnat = dag >= s.oppnar && s.oppnade
  // "27 november", utan år: säsongen står redan i sammanhanget.
  const utanAr = (iso) => skrivDatum(iso).replace(/ \d{4}$/, '')
  return {
    // Kort form för ortsidan: "Öppet till 11 april" eller "Öppnar 27 november".
    kort: harOppnat ? `Öppet till ${utanAr(s.stanger)}` : `Öppnar ${utanAr(s.oppnar)}`,
    spann: `${utanAr(s.oppnar)}–${utanAr(s.stanger)}`,
    sasong: SASONG,
    harOppnat,
    oppning: harOppnat
      ? `Öppnade ${skrivDatum(s.oppnar)}`
      : `Planerad öppning ${skrivDatum(s.oppnar)}`,
    sistaDag: `Planerad sista dag ${skrivDatum(s.stanger)}`,
    oppnarText: skrivDatum(s.oppnar),
    stangerText: skrivDatum(s.stanger),
    snorapport: s.snorapport || null,
    webbkamera: s.webbkamera || null,
  }
}
