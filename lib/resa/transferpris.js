/**
 * Kiwitaxis lägsta publicerade pris för egen transfer från flygplatsen till
 * orten, per bil (standardbil, 3–4 personer med bagage), i dollar som
 * Kiwitaxi visar det på sin engelska sida.
 *
 * Hämtat 2026-12-03 ur Kiwitaxis ruttsidor (kiwitaxi.com/en/<land>/<rutt>),
 * som själva anger "as of"-datumet i `per`. Bara rutter vars sida anger både
 * pris och datum står här; rutter utan belagt pris visar inget belopp, hellre
 * än en gissning. Priset hos Kiwitaxi beror på datum, bilklass och tillval,
 * så det skrivs alltid som "från".
 *
 * Där byn i rutten heter något annat än orten (Corvara för Alta Badia,
 * Selva för Val Gardena, Courchevel 1300, Les Arcs 1600–1800) är det byn
 * Kiwitaxi kör till.
 *
 * ── UPPDATERAS VARJE HÖST ──
 */

export const HAMTAD = '2026-12-03'

const PRISER = {
  'alta-badia:INN': { usd: 282, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-corvara-in-badia' },
  'bad-gastein:SZG': { usd: 264, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/w-a-mozart-airport-bad-gastein' },
  'chamonix:GVA': { usd: 192, per: '2025-12-10', url: 'https://kiwitaxi.com/en/switzerland/taxi-from-geneva-airport-to-chamonix' },
  'courchevel:GVA': { usd: 324, per: '2025-12-10', url: 'https://kiwitaxi.com/en/switzerland/geneva-airport-courchevel' },
  'courchevel:LYS': { usd: 403, per: '2025-12-10', url: 'https://kiwitaxi.com/en/france/lyon-airport-courchevel' },
  'ischgl:ZRH': { usd: 480, per: '2025-12-11', url: 'https://kiwitaxi.com/en/switzerland/zurich-airport-ischgl' },
  'kitzbuehel:MUC': { usd: 313, per: '2025-12-10', url: 'https://kiwitaxi.com/en/germany/taxi-from-munich-airport-to-kitzbuhel' },
  'lech-zuers:INN': { usd: 270, per: '2025-12-11', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-lech-am-arlberg' },
  'les-arcs:CMF': { usd: 364, per: '2025-12-15', url: 'https://kiwitaxi.com/en/france/chambery-airport-les-arcs-1600-1800' },
  'les-deux-alpes:LYS': { usd: 364, per: '2025-12-15', url: 'https://kiwitaxi.com/en/france/lyon-airport-les-deux-alpes' },
  'madonna-di-campiglio:VRN': { usd: 338, per: '2025-12-10', url: 'https://kiwitaxi.com/en/italy/taxi-from-verona-airport-to-madonna-di-campiglio' },
  'mayrhofen:INN': { usd: 168, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-mayrhofen' },
  'meribel:GVA': { usd: 312, per: '2025-12-10', url: 'https://kiwitaxi.com/en/switzerland/geneva-airport-meribel' },
  'saalbach:SZG': { usd: 250, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/taxi-from-salzburg-airport-to-saalbach' },
  'solden:INN': { usd: 168, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-soelden' },
  'st-anton:INN': { usd: 204, per: '2025-12-11', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-st-anton-am-arlberg' },
  'st-moritz:BGY': { usd: 425, per: '2025-12-15', url: 'https://kiwitaxi.com/en/italy/bergamo-airport-saint-moritz' },
  'st-moritz:ZRH': { usd: 444, per: '2025-12-10', url: 'https://kiwitaxi.com/en/switzerland/zurich-airport-saint-moritz' },
  'val-d-isere:CMF': { usd: 390, per: '2025-12-15', url: 'https://kiwitaxi.com/en/france/chambery-airport-val-disere' },
  'val-gardena:INN': { usd: 276, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/innsbruck-airport-selva-di-val-gardena' },
  'val-thorens:LYS': { usd: 403, per: '2025-12-10', url: 'https://kiwitaxi.com/en/france/lyon-airport-val-thorens' },
  'zell-am-see-kaprun:SZG': { usd: 204, per: '2025-12-10', url: 'https://kiwitaxi.com/en/austria/w-a-mozart-airport-zell-am-see' },
}

/**
 * Bolagens egna fasta priser för egen bil från de nordiska flygplatserna, där
 * Kiwitaxi inte kör. I kronor, per bil för det antal personer som står i
 * `platser`. Läst 2026-12-03 ur Sälen Buss prislista för vintern 2026/27
 * (salenbuss.se/flygtransfer-3). `delad` är bolagets gemensamma transfer,
 * som är billigare per person.
 */
const BOLAG = {
  'salen:SCR': { kr: 735, platser: 3, bolag: 'Sälen Buss', delad: 'Sälen Buss gemensamma transfer kostar 190–330 kr per person beroende på område', deladPris: { lag: 190, hog: 330, text: 'Sälen Buss gemensamma transfer, 190–330 kr beroende på område' }, url: 'https://salenbuss.se/flygtransfer-3' },
  'trysil:SCR': { kr: 2310, platser: 3, bolag: 'Sälen Buss', delad: 'Sälen Buss gemensamma transfer mellan flygplatsen och Trysil kostar 375 kr per person', deladPris: { lag: 375, hog: 375, text: 'Sälen Buss gemensamma transfer mellan flygplatsen och Trysil' }, url: 'https://salenbuss.se/flygtransfer-3' },
}

/**
 * Transferpriset för en ort och flygplats, eller null.
 * @returns { kr|null, url, bolag, platser, delad? }
 */
export function transferPris(slug, kod, kurser) {
  const b = BOLAG[`${slug}:${kod}`]
  if (b) return b
  const p = PRISER[`${slug}:${kod}`]
  if (!p) return null
  const kr = kurser?.USD && kurser?.SEK ? Math.round((p.usd / kurser.USD) * kurser.SEK / 50) * 50 : null
  return { ...p, kr, bolag: 'Kiwitaxi', platser: 4 }
}
