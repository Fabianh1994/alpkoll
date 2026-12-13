// Sembos sida för varje ort, för boendeknappen bredvid Booking.
//
// Sembo är en svensk resebyrå i Stena-koncernen. Alpkoll är godkänt i
// Sembos program hos Adtraction (december 2026), och länken byggs av
// adtraction() i app/Partnerlank.js med adressen nedan som djuplänk.
//
// TVÅ SORTERS SIDOR, PROVADE EN OCH EN 13 DECEMBER 2026:
//
// - `paket`: Sembos egna sidor "Våra bästa boenden för skidsemestern i …".
//   Där väljer läsaren en svensk avreseflygplats och får flyg och hotell i
//   en bokning, eller bara hotellet. Finns för tretton alporter. Arlanda,
//   Göteborg och Köpenhamn fanns i listan på alla tretton.
// - `boende`: Sembos ortsida (/resmal/), som visar hotell, stugor och
//   lägenheter i orten direkt. Fjällorterna och resten av alporterna.
//
// En ort står bara här om sidan svarade 200 och visade boende i just den
// orten. Kläppens sida visade inget boende och står därför inte med. Orter
// utan rad får ingen Sembo-länk.
//
// Adresserna kommer ur Sembos sitemap (sembo.se/sitemap.xml). Prova dem
// igen en gång om året, på hösten, som resten av boendelänkarna.

export const SEMBO_PROVAD = '13 december 2026'

const S = 'https://www.sembo.se/'

/** @type {Record<string, { url: string, typ: 'paket' | 'boende' }>} */
export const SEMBO = {
  // Fjällen
  are: { url: S + 'resmal/are-sverige', typ: 'boende' },
  salen: { url: S + 'resmal/salen-sverige', typ: 'boende' },
  'idre-fjall': { url: S + 'resmal/idre-fjall-idre-sverige', typ: 'boende' },
  branas: { url: S + 'resmal/branas-sommar-och-skidsemester-i-fjallen-sverige', typ: 'boende' },
  vemdalen: { url: S + 'resmal/vemdalen-sommar-och-skidsemester-i-fjallen-sverige', typ: 'boende' },
  funasfjallen: { url: S + 'resmal/funasdalen-sverige', typ: 'boende' },
  trysil: { url: S + 'resmal/trysil-sommar-och-skidsemester-i-fjallen-norge', typ: 'boende' },
  hemsedal: { url: S + 'resmal/hemsedal-sommar-och-skidsemester-i-fjallen-norge', typ: 'boende' },
  hafjell: { url: S + 'resmal/hafjell-sommar-och-skidsemester-i-fjallen-norge', typ: 'boende' },
  geilo: { url: S + 'resmal/geilo-sommar-och-skidsemester-i-fjallen-norge', typ: 'boende' },

  // Alperna, med flyg från Sverige
  ischgl: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-ischgl', typ: 'paket' },
  'bad-gastein': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-gasteinerdalen', typ: 'paket' },
  saalbach: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-saalbach-hinterglemm', typ: 'paket' },
  'zell-am-see-kaprun': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-zell-am-see', typ: 'paket' },
  solden: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-solden', typ: 'paket' },
  'alta-badia': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-alta-badia', typ: 'paket' },
  livigno: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-livigno', typ: 'paket' },
  cervinia: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-cervinia', typ: 'paket' },
  'cortina-d-ampezzo': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-cortina-d-ampezzo', typ: 'paket' },
  tignes: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-tignes', typ: 'paket' },
  'val-thorens': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-val-thorens', typ: 'paket' },
  courchevel: { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-courchevel', typ: 'paket' },
  'les-arcs': { url: S + 'reseforslag/vara-basta-boenden-for-skidsemestern-i-les-arcs', typ: 'paket' },

  // Alperna, bara boende
  kitzbuehel: { url: S + 'resmal/kitzbuhel-alperna-osterrike', typ: 'boende' },
  mayrhofen: { url: S + 'resmal/mayrhofen-tyrolen-osterrike', typ: 'boende' },
  'saas-fee': { url: S + 'resmal/saas-fee-alperna-schweiz', typ: 'boende' },
  'les-deux-alpes': { url: S + 'resmal/les-2-alpes-alperna-frankrike', typ: 'boende' },
  meribel: { url: S + 'resmal/meribel-les-allues-frankrike', typ: 'boende' },
  'val-d-isere': { url: S + 'resmal/val-d-isere-frankrike', typ: 'boende' },
  chamonix: { url: S + 'resmal/chamonix-mont-blanc-frankrike', typ: 'boende' },
  zermatt: { url: S + 'resmal/zermatt-schweiz', typ: 'boende' },
  'st-moritz': { url: S + 'resmal/st.-moritz-schweiz', typ: 'boende' },
  'la-plagne': { url: S + 'resmal/la-plagne-tarentaise-frankrike', typ: 'boende' },
  'alpe-d-huez': { url: S + 'resmal/huez-frankrike', typ: 'boende' },
}

/**
 * Flygplatserna Sembos paketsidor erbjöd för alla tretton alporter när de
 * provades 13 december 2026 (fler finns, bland annat Malmö och Luleå).
 */
export const SEMBO_FLYGPLATSER = 'Arlanda, Göteborg eller Köpenhamn'
