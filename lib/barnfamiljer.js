import { PRISTYP_NATET, barnPris, dagOchManad, forkop, gratisUnder, harPris, pristyp } from './liftkortspriser'
import { pris } from './pris'
import { SEMBO } from './sembo'
import { VAR_BO } from './varbo'

// Motiveringarna till topplistan på /skidorter-for-barnfamiljer.
//
// ChatGPT och Googles AI-svar citerar listor där varje ort har en kort,
// konkret motivering och en källa: "Kläppen: barnområde, skidskola,
// maskotar" (Freeride), inte en rad med poängstaplar. Därför står här en
// mening om varför orten passar barnfamiljer och en om vad som talar emot,
// skrivna efter docs/copy.md: namn i stället för adjektiv, inga
// handskrivna restider eller priser, och en nackdel som säger vem den
// gäller och vilken annan ort som passar bättre.
//
// Fakta och citat kommer ur ortsresearchen (orter/<slug>.md i projektets
// filer), där varje påstående har sitt citat. Länkarna i `kallor` är de
// sidor faktameningen bygger på.
//
// En ort som får familjepoäng 8 eller mer men saknas här visas ändå i
// listan, med poängen men utan motivering. Det är en påminnelse om att
// skriva en, inte ett fel.

/** Ändras för hand när listan granskas. Visas på sidan och i dateModified. */
export const UPPDATERAD = '2027-01-01'
/** Dagen sidan först publicerades (PR #84). */
export const PUBLICERAD = '2026-11-17'
/** Säsongen i rubriken. Byts när nästa säsongs priser är inlagda. */
export const SASONG = '2026/27'

const SR = (ort, namn = 'skiresort.com, familjebetyg') => ({
  namn,
  url: `https://www.skiresort.com/en/ski-resort/${ort}/test-result/families-children/`,
})

export const MOTIVERINGAR = {
  // Kläppen och Funäsfjällen läggs in i 050 och visas från 051. Texterna syns
  // först när orten publiceras, och då försvinner den ur SAKNAS på sidan.
  klappen: {
    kort: 'barn till och med sju år åker gratis',
    varfor:
      'Kläppen vann Freerides omröstning om Sveriges bästa skidort för barnfamiljer 2026. Barn till och med sju år åker gratis, skidskolan tar barn från tre år, och barnområdet ligger vid Tranantorget, gondolens mittstation.',
    nackdel:
      'Vill ni ha ny pist varje dag en hel vecka är Kläppen fel val. SkiStars fyra områden i Sälen har mer än tre gånger så mycket pist, men kräver ett annat liftkort.',
    kallor: [SR('klaeppen'), { namn: 'Freeride, Sveriges bästa skidort för barnfamiljer', url: 'https://www.freeride.se/sveriges-basta-skidort-barnfamiljer/' }],
  },
  funasfjallen: {
    kort: 'barnområden vid boendet i Tänndalen och Ramundberget',
    varfor:
      'Barn under sju år med hjälm åker gratis, och Tänndalen och Ramundberget har barnområden med rullband vid boendet. I Ramundberget ligger allt boende vid liften eller på gångavstånd.',
    nackdel:
      'Vill ni flyga och vara i backen samma dag är Funäsfjällen fel val. Från Östersund är det en lång biltur, och Åre ligger närmare samma flygplats.',
    kallor: [SR('taenndalen', 'skiresort.com, Tänndalen'), SR('ramundberget', 'skiresort.com, Ramundberget')],
  },
  // Stöten läggs in och visas i 069. Fakta ur orter/stoten.md.
  stoten: {
    kort: 'Freerides läsares val för barnfamiljer 2024',
    varfor:
      'Freerides läsare röstade fram Stöten till Sveriges bästa skidort för barnfamiljer 2021, 2022 och 2024. Barn till och med sex år åker gratis med hjälm, skidskolan tar barn från tre år, och barnområdet har eget rullband. Nästan hela området går att åka i lätta nedfarter, som Lill Haren.',
    nackdel:
      'Vill ni ha ny pist varje dag en hel vecka är Stöten fel val. SkiStars fyra områden i Sälen har ungefär dubbelt så mycket pist, men kräver ett annat liftkort.',
    kallor: [SR('stoeten'), { namn: 'Stöten, skidåkning och utmärkelser', url: 'https://www.stoten.se/skidakning-stoten/' }, { namn: 'Stöten, SkiPass', url: 'https://www.stoten.se/skidakning/skipass/' }],
  },
  // Romme och Kungsberget läggs in i 072 och 073. Fakta ur faktafilerna.
  'romme-alpin': {
    kort: 'nybörjarområde utanför hotellets dörr',
    varfor:
      'Nybörjarområdet ligger precis utanför Ski Lodge, och de tre skidbanden där kräver inget liftkort. Skidskolan tar barn från tre år, och barn till och med sex år åker gratis. När liftarna stänger öppnar hotellets lekrum.',
    nackdel:
      'Vill ni slippa trängsel på sportlovet är Romme fel val. Då blir det trångt både i backen och i restaurangerna. Stöten har mer pist och högre betyg för gott om plats.',
    kallor: [{ namn: 'Romme Alpin, nybörjarområdet', url: 'https://www.rommealpin.se/sv/skidakning/nyborjaromradet' }, { namn: 'Romme Alpin, vanliga frågor', url: 'https://www.rommealpin.se/sv/om-oss/vanliga-fragor' }, { namn: 'Pistat, Romme Alpin', url: 'https://pistat.se/skidorter/romme-alpin' }],
  },
  kungsberget: {
    kort: 'barnområde med stugor intill',
    varfor:
      'Björnstugorna och Terrassen ligger vid barnområdet Björnbuseland, där skidskolan samlas. Barn till och med sex år åker gratis, och restaurangen Fröken Filipssons har lekrum.',
    nackdel:
      'Har ni större barn som åker bra är Kungsberget fel val för en hel vecka. Romme Alpin har nästan tre gånger så mycket pist.',
    kallor: [{ namn: 'Kungsberget, boendeområden', url: 'https://www.kungsberget.se/boende/boendeomraden/' }, { namn: 'Kungsberget, skidskola', url: 'https://www.kungsberget.se/skidskolor/' }, { namn: 'Kungsberget, liftkort', url: 'https://www.kungsberget.se/skidakning-i-kungsberget/liftkort/' }],
  },
  salen: {
    kort: 'barnområden i alla fyra SkiStar-områdena',
    varfor:
      'Lindvallen, Högfjället, Tandådalen och Hundfjället har varsitt barnområde, mycket av boendet ligger vid backen, och samma SkiPass gäller i alla fyra.',
    nackdel:
      'Har ni tonåringar som vill åka brant är Sälen fel val. Fallhöjden är liten, och Åre har ungefär tre gånger så mycket.',
    kallor: [SR('lindvallen-hoegfjaellet-saelen', 'skiresort.com, Lindvallen och Högfjället'), SR('tandaadalen-hundfjaellet-saelen', 'skiresort.com, Tandådalen och Hundfjället')],
  },
  branas: {
    kort: 'tretton gånger vinnare av Stora Barnsemesterpriset',
    varfor:
      'Branäs har vunnit Stora Barnsemesterpriset tretton gånger, barn upp till sex år åker gratis, och de flesta stugor ligger vid backen. Barnen har två Björnbuseland och Nintendo Land.',
    nackdel:
      'Vill ni åka tidigt på säsongen eller brant är Branäs fel val. Premiären är i mitten av december, och svart pist finns i två backar. Sälen öppnar tidigare och har mer svart pist.',
    kallor: [
      { namn: 'Branäs, om anläggningen', url: 'https://www.branas.se/om-branasgruppen/' },
      { namn: 'Branäs, liftkort', url: 'https://www.branas.se/skidakning-i-branas/liftkort/' },
    ],
  },
  'idre-fjall': {
    kort: 'alla boenden ski in/ski out',
    varfor:
      'Alla boenden ligger vid backen, barn under åtta år åker gratis, och barnområdena med rullband ligger vid centrum och Skicenter Syd.',
    nackdel:
      'Vill ni ha kort bilresa från Stockholm är Idre Fjäll ett sämre val. Sälen ligger närmare, med samma sorts lätta backar.',
    kallor: [
      SR('idre-fjaell'),
      { namn: 'Idre Fjäll, skidåkning', url: 'https://www.idrefjall.se/skidakning-pa-idre-fjall/' },
    ],
  },
  hafjell: {
    kort: 'tre familjeområden med gratis rullband',
    varfor:
      'Hafjell har tre familjeområden: Knerten vid liftbotten, Favn och Frontyard vid gondolens topp och Gaia vid Gaiastova. Rullbanden och Gaias knapplift är gratis för alla.',
    nackdel:
      'Har ni barn under tre år som behöver barnpassning är Hafjell fel val, eftersom orten inte har någon. Geilo har Trollklubben i Vestlia.',
    kallor: [SR('hafjell')],
  },
  vemdalen: {
    kort: 'Björnrike är SkiStars familjeområde',
    varfor:
      'Vemdalsskalet, Björnrike och Klövsjö/Storhogna har samma SkiPass. Vid Skalets torg finns ett barnområde med täckt rullband och två knappliftar, och barnomsorg från två år. Björnrike är SkiStars familjeområde.',
    nackdel:
      'Vill ni åka mellan områdena utan buss är Vemdalen fel val. De hänger inte ihop med lift. I Sälen hänger områdena ihop två och två.',
    kallor: [SR('vemdalsskalet'), { namn: 'SkiStar Vemdalen, skidområden', url: 'https://www.skistar.com/en/ski-destinations/vemdalen/winter-in-vemdalen/ski-areas/' }],
  },
  geilo: {
    kort: 'barnområden vid fyra liftbottnar, och tåget till byn',
    varfor:
      'Barnområden finns i Vestlia, Kikut, Slaatta och Havsdalen, Trollklubben i Vestlia har barnpassning, och Bergensbanan stannar mitt i byn.',
    nackdel:
      'Har ni barn som vill åka brant är Geilo fel val. Fallhöjden är liten, och Hemsedal har ungefär dubbelt så mycket.',
    kallor: [SR('geilo')],
  },
  levi: {
    kort: 'Leevilandia och barnomsorg vid backen',
    varfor:
      'Barnområdet Leevilandia vid South Point har rullband och övningsliftar, och barnomsorgen Muksutupa ligger bredvid. Liftarna brukar öppna redan i oktober.',
    nackdel:
      'Vill ni slippa flyget är Levi fel val, och i december och januari är dagsljuset kort. Sälen och Idre Fjäll når ni med bil.',
    kallor: [SR('levi')],
  },
  trysil: {
    kort: 'barningång vid varje lift',
    varfor:
      'Varje del av Trysilfjellet har eget barnområde, och alla liftar har en egen ingång för barn.',
    nackdel:
      'Dalstationerna ligger flera kilometer isär, så boendet avgör var ni åker. I Idre Fjäll och Branäs ligger allt boende vid backen.',
    kallor: [SR('trysil')],
  },
  'alpe-d-huez': {
    kort: 'nästan allt boende vid pisten',
    varfor:
      'ESF har barnområden vid Signal och vid Les Bergers, nästan allt boende ligger vid pisten, och barn under fem år åker gratis. Övningsbackarna med rullband ligger ovanför byn.',
    nackdel:
      'Vissa delar av byn ligger en bit från de stora liftarna, så bo vid Les Bergers med små barn. I högsäsong är linbanorna mot toppen trånga, och Obergurgl är lugnare.',
    kallor: [SR('alpe-dhuez'), { namn: 'Ski Club GB, Alpe d’Huez', url: 'https://www.skiclub.co.uk/resort/alpe-dhuez/' }],
  },
  courchevel: {
    kort: 'lätta backar nära allt boende',
    varfor:
      'Alla byar i Courchevel har boende nära lätta backar, i 1650 och 1850 ligger övningsbackarna direkt ovanför byn, och flera stolsliftar har magnetlås som håller barnen kvar i stolen.',
    nackdel:
      'Har ni en vanlig familjebudget är Courchevel fel val. Boendet hör till de dyraste i Alperna. La Plagne har samma sorts byar vid pisten.',
    kallor: [{ namn: 'Ski Club GB, Courchevel', url: 'https://skiclub.co.uk/resort/courchevel' }],
  },
  'alta-badia': {
    kort: 'barn under åtta år åker gratis med förälder',
    varfor:
      'Barnområden med rullband ligger i byarna vid dalstationerna, i Corvara mitt framför skidskolan, och barn under åtta år åker gratis med en betalande vuxen.',
    nackdel:
      'La Villa ligger i skugga större delen av vintern, så välj Corvara eller Colfosco. I högsäsong är backarna fulla.',
    kallor: [SR('alta-badia')],
  },
  saalbach: {
    kort: 'barnområde med rullband i varje by',
    varfor:
      'Saalbach, Hinterglemm, Leogang och Fieberbrunn har varsitt barnområde, och Leo’s Kinderland har fyra rullband.',
    nackdel:
      'Saalbach by är utdragen och bullrig på eftermiddagen när afterskin drar igång. Med små barn är Hinterglemm eller Leogang lugnare.',
    kallor: [SR('saalbach-hinterglemm-leogang-fieberbrunn-skicircus')],
  },
  obergurgl: {
    kort: 'snösäkert, lugnt och boende vid pisten',
    varfor:
      'Skidskolan driver barnområdena Wiesental och Pirchhütt, i Hochgurgl ligger ett täckt rullband intill hotellen, och liftarna börjar så högt att snön sällan sviker.',
    nackdel:
      'Vill ni ha liv i byn är Obergurgl fel val. Sölden längre ner i samma dal har mer afterski.',
    kallor: [SR('gurgl-obergurgl-hochgurgl')],
  },
  'la-plagne': {
    kort: 'byarna är byggda vid pisten',
    varfor:
      'Plateaubyarna är byggda vid pisten med barnområde och övningslift i varje by, och tre byar är märkta Famille Plus.',
    nackdel:
      'Plateaubyarna är betongbyar från 1960- och 70-talen. Vill ni bo i en gammal by är Saalbach eller Alta Badia bättre val.',
    kallor: [
      { namn: 'inthesnow, La Plagne för familjer', url: 'https://www.inthesnow.com/la-plagne/for-families/' },
      { namn: 'Ski Club GB, La Plagne', url: 'https://skiclub.co.uk/resort/la-plagne' },
    ],
  },
  livigno: {
    kort: 'rullband i hela byn och barnklubb',
    varfor:
      'Övningsområden och rullband finns i hela byn, och barnklubben har förskola.',
    nackdel:
      'Byn är lång, så fel boende ger bussresor varje dag. Bo nära Carosello 3000 eller Mottolino.',
    kallor: [SR('livigno')],
  },
  'saas-fee': {
    kort: 'bilfri by och gratis liftkort för barn',
    varfor:
      'Swiss Snow Kids Village ligger vid skidskolans samlingsplats i byn, och barn under nio år åker gratis när en förälder köper sexdagarskort och familjen har gästkortet SaastalCard.',
    nackdel:
      'Bara en femtedel av pisten är blå, så nybörjare får snabbt för brant. Obergurgl har mer lätt pist på samma höjd.',
    kallor: [SR('saas-fee'), { namn: 'Ski Club GB, Saas-Fee', url: 'https://skiclub.co.uk/resort/saas-fee' }],
  },
  'zell-am-see-kaprun': {
    kort: 'täckta rullband och en riktig stad',
    varfor:
      'Barnområden med täckta rullband finns i Schüttdorf, Schmittental och Viehhofen, och Maiskogel har breda, lätta backar ner till Kaprun.',
    nackdel:
      'Det är två skidberg med buss emellan. Vill ni åka från dörren är La Plagne bättre.',
    kallor: [SR('schmittenhoehe-zell-am-see', 'skiresort.com, Schmittenhöhe'), SR('kitzsteinhorn-maiskogel-kaprun', 'skiresort.com, Kaprun')],
  },
  'val-gardena': {
    kort: 'barnområde i varje by och miniklubb från två år',
    varfor:
      'Ortisei, Santa Cristina, Selva och Monte Pana har barnområden och skidskola för barn, och minibarnklubben tar barn från två år.',
    nackdel:
      'Pisten är mest röd, och nybörjarbacken i Selva kräver buss från en del boenden. Alta Badia på andra sidan Sellamassivet har mer blått.',
    kallor: [SR('val-gardena-groeden')],
  },
  hemsedal: {
    kort: 'ett av Norges största barnområden',
    varfor:
      'Barnområdet med Valleskogen ligger framför SkiStar Lodge vid liftbotten, med täckta rullband och flera knappliftar, och barn under sju år åker gratis med hjälm.',
    nackdel:
      'Vill ni åka tåg hela vägen är Hemsedal fel val. Tåget går inte hit, och från Oslo eller Gol tar ni buss. I Geilo stannar Bergensbanan mitt i byn.',
    kallor: [SR('hemsedal'), { namn: 'Snowthere, Hemsedal', url: 'https://www.snowthere.com/resorts/norway/hemsedal' }],
  },
  'alpe-d-huez': {
    kort: 'nästan allt boende vid pisten',
    varfor:
      'ESF har barnområden vid Signal och vid Les Bergers, nästan allt boende ligger vid pisten, och barn under fem år åker gratis.',
    nackdel:
      'Byn är utdragen, och från en del boenden är det en bra bit till liftarna. Med små barn bor ni i Les Bergers. I La Plagne ligger varje by vid pisten.',
    kallor: [SR('alpe-dhuez'), { namn: 'Ski Club GB, Alpe d’Huez', url: 'https://www.skiclub.co.uk/resort/alpe-dhuez/' }],
  },
  'lech-zuers': {
    kort: 'bilfria Oberlech',
    varfor:
      'Oberlech är bilfritt sedan 1997, och Lech och Zürs har barnområden med rullband och babylift.',
    nackdel:
      'Boendet hör till de dyraste i Österrike. Saalbach har barnområde i varje by för mindre pengar.',
    kallor: [{ namn: 'Snowthere, Lech-Zürs', url: 'https://www.snowthere.com/resorts/austria/lech-zurs' }],
  },
}

/**
 * Familjeorter som ännu inte finns i databasen. De nämns på sidan så att
 * läsaren vet att de inte är bortvalda, utan inte jämförda än.
 */
export const SAKNAS = [
  {
    slug: 'klappen',
    namn: 'Kläppen',
    text: 'vann Freerides omröstning om Sveriges bästa skidort för barnfamiljer 2026 och utsågs till Årets skidanläggning av SLAO samma år',
    kalla: { namn: 'Freeride', url: 'https://www.freeride.se/sveriges-basta-skidort-barnfamiljer/' },
  },
  {
    slug: 'funasfjallen',
    namn: 'Funäsfjällen',
    text: 'Tänndalen, Ramundberget och Funäsdalsberget med ett liftkort, utsedd till Sveriges bästa skidort av Freeride fem gånger, de fyra senaste åren i rad',
    kalla: { namn: 'Freeride', url: 'https://www.freeride.se/sveriges-basta-skidort/' },
  },
]

const rakna = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} och ${xs.at(-1)}`)
const TALORD = { 4: 'fyra', 5: 'fem', 6: 'sex', 7: 'sju', 8: 'åtta', 9: 'nio', 10: 'tio' }

/**
 * Orter där gratisåldern bara gäller i sällskap med en vuxen som har
 * liftkort. Kontrollerat på orternas egna sidor 2026-12-28 (levi.fi,
 * saalbach.com, zellamsee-kaprun.com, livigno.eu).
 */
const MED_VUXEN = ['alta-badia', 'livigno', 'levi', 'saalbach', 'zell-am-see-kaprun']

/** "under åtta år i A och B, under sju år i C", äldst gräns först. */
function perAlder(orter) {
  const grupper = new Map()
  for (const o of orter) {
    const ar = gratisUnder(o)
    if (ar) grupper.set(ar, [...(grupper.get(ar) || []), o.name])
  }
  return rakna([...grupper].sort((a, b) => b[0] - a[0]).map(([ar, namn]) => `under ${TALORD[ar] || ar} år i ${rakna(namn)}`))
}

/**
 * Svaret på "Var åker barn gratis i liftarna?", en mening eller två per
 * rad. Räknas fram ur samma åldrar som ortsidorna visar: det gamla svaret
 * nämnde fyra orter medan korten på samma sida skrev gratis på fler.
 */
export function barnGratisRader(nordiska, alporter) {
  const utanVillkor = (o) => !MED_VUXEN.includes(o.slug) && o.slug !== 'saas-fee'
  const alla = [...nordiska, ...alporter]
  const norden = perAlder(nordiska.filter(utanVillkor))
  const alperna = perAlder(alporter.filter(utanVillkor))
  const medVuxen = perAlder(alla.filter((o) => MED_VUXEN.includes(o.slug)))
  const finns = (slug) => alla.some((o) => o.slug === slug)
  return [
    norden && `I Norden åker barn gratis ${norden}. Flera av orterna kräver hjälm.`,
    alperna && `I Alperna åker barn gratis ${alperna}.`,
    medVuxen && `Tillsammans med en vuxen som har liftkort åker barn gratis ${medVuxen}.${finns('levi') ? ' Levi kräver också hjälm.' : ''}${finns('livigno') ? ' I Livigno gäller det ett barn per vuxen.' : ''}`,
    finns('saas-fee') && 'I Saas-Fee åker barn under sex år gratis. Under nio år är det gratis när en förälder köper sexdagarskort och familjen har gästkortet SaastalCard.',
  ].filter(Boolean)
}

/** Familjen i prisexemplet: samma åldrar som familjefrågan på ortsidan (lib/vanligaFragor.js). */
export const FAMILJ = { vuxna: 2, barn: [8, 12] }

/**
 * Liftkortet för exempelfamiljen, sex dagar vecka 9, eller null när
 * vuxenpriset eller barnpriset saknas.
 *
 * { ordinarie, natet, senast, vuxenpris, noter }. `natet` och `senast` är null
 * när orten inte säljer billigare i förväg, när vi saknar barnets förköp
 * eller när sista köpdagen har passerat. `vuxenpris` är åldrarna på de
 * barn som är för gamla för ortens barnkort. `noter` är meningar som
 * hör till just den ortens pris. Summan räknas i ortens
 * valuta och görs om till kronor sist, så att avrundningen sker en gång.
 */
export function familjekort(ort, kurser, idag = new Date()) {
  const barn = barnPris(ort)
  const vuxen = Number(ort.lift_pass_week_eur)
  if (!harPris(ort) || !vuxen || !barn?.pris) return null
  const gratis = barn.gratisUnder ?? 0
  // Yngre än barnkortet men inte gratis: ett småbarnspris vi inte räknar med här.
  if (FAMILJ.barn.some((a) => a < barn.fran && a >= gratis)) return null
  const summa = (v, b) =>
    FAMILJ.vuxna * v + FAMILJ.barn.reduce((s, a) => s + (a < gratis ? 0 : a <= barn.till ? b : v), 0)
  const kr = (belopp) => pris(belopp, ort.lift_pass_currency || 'EUR', kurser)?.kr || null
  const ordinarie = kr(summa(vuxen, barn.pris))
  if (!ordinarie) return null
  const f = forkop(ort, idag)
  const natet = f?.barn ? kr(summa(f.vecka, f.barn)) : null
  const noter = []
  if (pristyp(ort) === PRISTYP_NATET) noter.push('Pris på nätet.')
  // Funäsfjällen: vi har läst vuxenkortets förköp men inte barnkortets.
  if (f && !natet) noter.push(`Vuxenkortet kostar ${kr(f.vecka)} på nätet senast ${dagOchManad(f.senast)}, mot ${kr(vuxen)}.`)
  // Samma regel som i MOTIVERINGAR['saas-fee']: under nio år gratis med kortet.
  if (ort.slug === 'saas-fee') noter.push(`Med gästkortet SaastalCard åker 8-åringen gratis, och då blir det ${kr(FAMILJ.vuxna * vuxen + barn.pris)}.`)
  return {
    ordinarie,
    natet,
    senast: natet ? dagOchManad(f.senast) : null,
    vuxenpris: FAMILJ.barn.filter((a) => a > barn.till),
    noter,
  }
}

/**
 * Orter som säljer sitt boende själva: Booking visar få eller fel
 * boenden, och Sembo har ingen sida eller en som mest visar en annan ort
 * (Funäsdalen: Lofsdalen). Vanliga länkar utan provision. Provade
 * 2026-12-28.
 */
const EGET_BOENDE = {
  klappen: { url: 'https://www.klappen.se/boende/' },
  stoten: { url: 'https://www.stoten.se/boende-i-stoten/' },
  funasfjallen: { url: 'https://funasfjallen.se/boende-i-fjallen/' },
  'romme-alpin': { url: 'https://www.rommealpin.se/sv/boende' },
  kungsberget: { url: 'https://www.kungsberget.se/boende/' },
}

/**
 * Nästa steg till boendet: vår egen områdesguide där den finns, annars
 * ortens egen sida, Sembo eller Booking i den ordningen.
 */
export function familjeboende(slug) {
  if (VAR_BO[slug]) return { typ: 'guide', path: VAR_BO[slug].path, ort: VAR_BO[slug].ort }
  if (EGET_BOENDE[slug]) return { typ: 'direkt', ...EGET_BOENDE[slug] }
  if (SEMBO[slug]) return { typ: 'sembo', url: SEMBO[slug].url, paket: SEMBO[slug].typ === 'paket' }
  return { typ: 'booking' }
}
