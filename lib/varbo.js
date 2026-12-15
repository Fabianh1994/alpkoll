// Var ska man bo? En sida per ort, byggd ur listan nedan.
//
// Boende i Sälen, Åre och Trysil söks ca 11 000 gånger i månaden (Google
// Ads, november 2026, se /mnt/project-files/alpkoll/sokord/ i projektet).
// Sidorna svarar på frågan var i orten man ska bo, och leder vidare till
// dem som hyr ut där.
//
// UTHYRARNA ÄR ALLA SOM HYR UT I OMRÅDET, INTE BARA DE SOM GER PROVISION.
// Beslutat 23 november 2026: sidorna byggs för hur de ska se ut med många
// besökare, inte efter vilka avtal Alpkoll har i dag. Länkarna går genom
// app/Partnerlank.js som partnern 'direkt', utan spårning och utan
// annonsmärkning. Får en uthyrare ett avtal läggs den till som egen
// partner där, och `partner` sätts på raden i UTHYRARE nedan. Sidorna
// behöver inte skrivas om.
//
// Uthyrarna står i bokstavsordning och utan omdömen, enligt docs/copy.md.
// En uthyrare står bara vid ett område där dess egen sida visar boende.
//
// Ny ort: en ny post i VAR_BO, en söksträng för Booking som redan är
// provad i lib/booking.js, och en mapp app/var-bo-i-<ort>/ med samma
// page.js som de andra.
//
// Underlag och källor: /mnt/project-files/alpkoll/boende/ och
// /mnt/project-files/alpkoll/research/salen-omraden-2026-11-17.md.
// Pisttal kommer från skiresort.com, som resten av sajten.
//
// Uppdateras en gång om året, på hösten: säsongsdatum, tåg, nyheter och
// att varje uthyrares adress fortfarande fungerar.

// `bild` på ett område är positionen i resort_images för en bild från
// just det området. Den visas bara om bildtexten (alt) nämner området, så
// att en utbytt bild inte hamnar under fel rubrik. Bilder utan licens och
// fotograf läggs aldrig in, se CLAUDE.md.

export const HAMTAD = '23 november 2026'

/**
 * Alla som hyr ut, med en mening om vad de är. `url` är sidan för just
 * orten när en sådan finns.
 */
export const UTHYRARE = {
  'branas': { namn: 'Branäs', vad: 'stugor, lägenheter och camping', url: 'https://www.branas.se/boende/' },
  'branas-omnejd': { namn: 'Branäs', vad: 'privata stugor runt anläggningen, bokas hos Branäs', url: 'https://www.branas.se/boende/boendeomraden/' },
  'copperhill': { namn: 'Copperhill Mountain Lodge', vad: 'hotell högt upp i Björnen', url: 'https://www.copperhill.se/' },
  'guestit-are': { namn: 'Guestit (AGO i Åre)', vad: 'privata stugor och lägenheter', url: 'https://guestit.se/destinations/hitta-boende-i-are' },
  'gumo': { namn: 'GuMo', vad: 'privata stugor', url: 'https://gumo.se/' },
  'holidayclub-are': { namn: 'Holiday Club Åre', vad: 'hotell och lägenheter med bad', url: 'https://www.holidayclub.se/are' },
  'klappen': { namn: 'Kläppen', vad: 'anläggningens egna stugor, hotell och camping', url: 'https://www.klappen.se/boende/' },
  'radisson-trysil': { namn: 'Radisson Blu Resort Trysil', vad: 'hotell med bad, bokas hos SkiStar', url: 'https://www.skistar.com/sv/boende/radisson-blu-trysil/radisson-blu-resort/' },
  'rehnbergs': { namn: 'Rehnbergs Stuguthyrning', vad: 'privata stugor och lägenheter i alla fyra SkiStar-områdena (tandadalen.com)', url: 'https://tandadalen.com/' },
  'skistar-are': { namn: 'SkiStar', vad: 'stugor, lägenheter och hotell', url: 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/boende/' },
  'skistar-salen': { namn: 'SkiStar', vad: 'stugor, lägenheter och hotell', url: 'https://www.skistar.com/sv/vara-skidorter/salen/vinter-i-salen/boende/' },
  'skistar-trysil': { namn: 'SkiStar', vad: 'stugor, lägenheter och hotell', url: 'https://www.skistar.com/sv/vara-skidorter/trysil/vinter-i-trysil/boende/' },
  'stoten': { namn: 'Stöten', vad: 'anläggningens eget hotell och boende', url: 'https://www.stoten.se/' },
  'stugknuten-branas': { namn: 'Stugknuten', vad: 'privata stugor i trakten', url: 'https://www.stugknuten.com/sv/hyra-stuga/bran%C3%A4s' },
  'stugknuten-are': { namn: 'Stugknuten', vad: 'privata stugor', url: 'https://www.stugknuten.com/sv/hyra-stuga/%C3%A5re' },
  'stugknuten-salen': { namn: 'Stugknuten', vad: 'privata stugor', url: 'https://www.stugknuten.com/sv/hyra-stuga/s%C3%A4len' },
  'trysil-hotell': { namn: 'Trysil Hotell', vad: 'hotell i byn', url: 'https://www.trysilhotell.net/' },
  'trysilfjellbooking': { namn: 'Trysilfjellbooking', vad: 'stugor och lägenheter, norsk sida', url: 'https://www.trysilfjellbooking.no/nb/hytter-leiligheter' },
}

const SKISTAR_SALEN = 'https://www.skistar.com/en/ski-destinations/salen/winter-in-salen/ski-areas/'
const SKISTAR_ARE = 'https://www.skistar.com/sv/vara-skidorter/are/vinter-i-are/'
const SKISTAR_TRYSIL = 'https://www.skistar.com/sv/vara-skidorter/trysil/'
const BRANAS_OMRADEN = 'https://www.branas.se/boende/boendeomraden/'
const VISIT_ARE = 'https://aresweden.com/se-och-gora/skidomraden-liftkort-i-are/'
const VISIT_ARE_BARN = 'https://aresweden.com/se-och-gora/alpint/skidomraden-for-barn/'

export const VAR_BO = {
  salen: {
    slug: 'salen',
    ort: 'Sälen',
    path: '/var-bo-i-salen',
    // Raden under "Var du bor" på ortsidan.
    teaser: 'Lindvallen, Hundfjället, Stöten eller Kläppen?',
    jamfor: [['Åre eller Sälen', '/jamfor/are-vs-salen'], ['Sälen eller Trysil', '/jamfor/salen-vs-trysil'], ['Sälen eller Alperna', '/salen-eller-alperna'], ['sportlovet', '/sportlov']],
    titel: 'Boende i Sälen: var ska man bo? Alla sex områden jämförda | Alpkoll',
    beskrivning:
      'Lindvallen, Högfjället, Tandådalen, Hundfjället, Stöten eller Kläppen? ' +
      'Vem varje område passar, vad det saknar, vilket liftkort som gäller och vem som hyr ut stugor där.',
    ingress: [
      'Med små barn bor du i Lindvallen, Hundfjället eller Kläppen. Vill du åka brant bor du i ' +
        'Tandådalen eller Hundfjället.',
      'Sälen är sex skidområden. SkiStars fyra, Lindvallen, Högfjället, ' +
        'Tandådalen och Hundfjället, delar liftkort och skidbuss. Stöten och Kläppen är ' +
        'egna anläggningar med egna liftkort, så SkiPass gäller inte där.',
    ],
    kortSvar: [
      { vem: 'Små barn', var: 'Lindvallen, Hundfjället eller Kläppen' },
      { vem: 'Nybörjare', var: 'Lindvallen eller Högfjället' },
      { vem: 'Vill åka brant', var: 'Tandådalen eller Hundfjället' },
      { vem: 'Kompisgäng med afterski', var: 'Högfjället' },
      { vem: 'Snowpark', var: 'Kläppen eller Tandådalen' },
      { vem: 'Tåg och buss via Mora', var: 'Lindvallen, Högfjället, Tandådalen, Hundfjället eller Stöten' },
      { vem: 'Utanför SkiStar', var: 'Stöten eller Kläppen' },
    ],
    omraden: [
      {
        namn: 'Lindvallen',
        agare: 'SkiStar',
        passar: 'Barnfamiljer och nybörjare. SkiStar kallar barnområdet Valleberget, intill Experiums badhus, ett av Europas största, och här finns rullband och skidskola.',
        nackdel: 'Lite för den som vill åka brant. Lindvallen och Högfjället har tillsammans 3 km svår pist av 42.',
        lift: 'Hänger ihop med Högfjället med lift. Till Tandådalen och Hundfjället tar du skidbussen, gratis med SkiPass.',
        tal: 'Med Högfjället: 42 km pist, 58 liftar, 579–887 m.',
        kalla: `${SKISTAR_SALEN}lindvallen/`,
        uthyrare: ['gumo', 'rehnbergs', 'skistar-salen', 'stugknuten-salen'],
      },
      {
        namn: 'Högfjället',
        agare: 'SkiStar',
        passar: 'Nybörjare och vuxna sällskap. Mest gröna och blå backar, afterski vid Högfjällshotellet, och ett eget områdespass från 295 kr om dagen. Bo här för afterskin och åk mest i Lindvallen, som hänger ihop med lift.',
        nackdel: 'Bara 6 liftar och 9 backar, och ingen snowpark. Mer åkning kräver liften över till Lindvallen.',
        lift: 'Hänger ihop med Lindvallen med lift.',
        tal: 'Räknas ihop med Lindvallen, se ovan.',
        kalla: `${SKISTAR_SALEN}hogfjallet/`,
        kalla2: 'https://www.skistar.com/sv/vara-skidorter/salen/',
        uthyrare: ['gumo', 'rehnbergs', 'skistar-salen', 'stugknuten-salen'],
      },
      {
        namn: 'Tandådalen',
        bild: 4,
        agare: 'SkiStar',
        passar: 'Familjer där någon vill utvecklas. Backar från grönt till svart, SkiStars största snowpark i Sälen, i Östra Tandådalen, och ett lugnare barnområde där.',
        nackdel: 'Ingen afterski i området enligt SkiStar. Den som vill ut på kvällen får ta bussen.',
        lift: 'Hänger ihop med Hundfjället med lift. Till Lindvallen och Högfjället tar du skidbussen.',
        tal: 'Med Hundfjället: 45 km pist, varav 12 km svår, 48 liftar, 572–872 m.',
        kalla: `${SKISTAR_SALEN}tandadalen/`,
        uthyrare: ['gumo', 'rehnbergs', 'skistar-salen', 'stugknuten-salen'],
      },
      {
        namn: 'Hundfjället',
        bild: 2,
        agare: 'SkiStar',
        passar: 'Familjer med små barn som också vill ha brant åkning i närheten. Trollskogen och barnområdet vid Trollbäckstorget, och Väggen, en av Sveriges brantaste backar enligt SkiStar.',
        nackdel: 'Ingen afterski i området enligt SkiStar. Den som vill ut på kvällen får åka till Lindvallen eller Högfjället.',
        lift: 'Hänger ihop med Tandådalen med lift.',
        tal: 'Räknas ihop med Tandådalen, se ovan.',
        kalla: `${SKISTAR_SALEN}hundfjallet/`,
        uthyrare: ['gumo', 'rehnbergs', 'skistar-salen', 'stugknuten-salen'],
      },
      {
        namn: 'Stöten',
        agare: 'Eget bolag, eget liftkort',
        passar: 'Familjer som vill ha en egen anläggning utanför SkiStar. Skidskola från 3 år, barnklubb för 3–8 år, och en ny sexstolslift vid Skidtorget till vintern 2026/27. Fallhöjden, 392 m, är störst i Sälen.',
        nackdel: 'Mest lätt åkning: 32,5 av 42,5 km pist är lätta. SkiPass gäller inte här.',
        lift: 'Egen anläggning. Snälltågets buss från Mora stannar här.',
        tal: '42,5 km pist, 27 liftar, 438–830 m.',
        kalla: 'https://www.stoten.se/en/skiing-stoten/',
        uthyrare: ['gumo', 'stoten', 'stugknuten-salen'],
      },
      {
        namn: 'Kläppen',
        agare: 'Familjeägt, eget liftkort',
        passar: 'Familjer med små barn och den som vill åka park. Barn till och med 7 år åker gratis, Kläppen Snowpark är nationalarena för freeski och snowboard, och här går en gondol.',
        nackdel: 'Lägst topp i Sälen, 655 m, och 26 km pist. SkiPass gäller inte här, och Snälltågets buss från Mora stannar inte här.',
        lift: 'Egen anläggning.',
        tal: '26 km pist, 22 liftar, 340–655 m.',
        kalla: 'https://www.klappen.se/en/skiing/',
        uthyrare: ['gumo', 'klappen', 'stugknuten-salen'],
      },
    ],
    // Liftkortet: stycken med länkar. [text, [länktext, url]] blandat.
    liftkortRubrik: 'Liftkortet och tåget',
    liftkort: [
      ['SkiStars SkiPass gäller i alla fyra SkiStar-områden, och skidbussen mellan dem är gratis med giltigt kort (', ['SkiStar', 'https://www.skistar.com/en/Salen/SkiPass-and-Skiing/'], ', ', ['skidbussen', 'https://skistar.com/en/ski-destinations/salen/winter-in-salen/services/ski-bus'], '). Ett veckokort för en vuxen kostar 3 126 kr under sportlovet 2027, drygt 7 % mer än året innan (', ['EFN', 'https://efn.se/skistar-hojer-liftkortspriser-i-salen-under-hogsasong'], ').'],
      ['Stöten och Kläppen säljer egna kort, och SkiPass gäller inte där. Bor du i Stöten och vill prova Lindvallen köper du alltså två kort.'],
      ['Snälltågets buss från Mora stannar i Lindvallen, vid Högfjällshotellet, i Tandådalen, i Hundfjället och i Stöten, inte i Kläppen (', ['Snälltåget', 'https://www.snalltaget.se/tag-till-salen'], ').'],
    ],
    fotnot: ['Näsfjället finns kvar på kartor men är inte med här. Bolaget gick i konkurs 2021, och i mars 2026 fanns ingen köpare (', ['SVT', 'https://www.svt.se/nyheter/lokalt/dalarna/bolaget-tomdes-nu-vill-ingen-kopa-skidanlaggningen-i-salen'], ').'],
    kallor: ['Pisttalen kommer från skiresort.com, samma källa som resten av sajten (', ['Lindvallen/Högfjället', 'https://www.skiresort.com/en/ski-resort/lindvallen-hoegfjaellet-saelen/'], ', ', ['Tandådalen/Hundfjället', 'https://www.skiresort.com/en/ski-resort/tandaadalen-hundfjaellet-saelen/'], '). Där redovisas SkiStars fyra områden som två par, därför står talen per par. Beskrivningarna bygger på områdenas egna sidor, och uthyrarna på deras egna sidor.'],
  },

  are: {
    slug: 'are',
    ort: 'Åre',
    path: '/var-bo-i-are',
    teaser: 'Åre by, Björnen, Tegefjäll eller Duved?',
    jamfor: [['Åre eller Sälen', '/jamfor/are-vs-salen'], ['Åre eller Trysil', '/jamfor/are-vs-trysil'], ['Åre eller Alperna', '/are-eller-alperna'], ['sportlovet', '/sportlov']],
    titel: 'Boende i Åre: var ska man bo? Åre by, Björnen, Tegefjäll eller Duved | Alpkoll',
    beskrivning:
      'Åre by, Björnen, Tegefjäll eller Duved? Vilka områden som hänger ihop med lift, ' +
      'vem varje område passar, vad det saknar och vem som hyr ut där.',
    ingress: [
      'Med barn bor du i Björnen, för brant åkning och afterski i Åre by, och för ett lugnare ' +
        'tempo i Tegefjäll eller Duved.',
      'Åre är fyra områden längs samma dal, och de hänger inte ihop på samma sätt. Åre by och ' +
        'Björnen sitter ihop med liftar. Tegefjäll och Duved, en bit västerut, är ett eget ' +
        'skidområde, och dit tar du skidbussen. Samma SkiPass gäller i alla fyra.',
    ],
    kortSvar: [
      { vem: 'Små barn', var: 'Björnen' },
      { vem: 'Nybörjare', var: 'Björnen eller Tegefjäll' },
      { vem: 'Vill åka brant', var: 'Åre by' },
      { vem: 'Kompisgäng med afterski', var: 'Åre by' },
      { vem: 'Vill slippa trängsel', var: 'Tegefjäll eller Duved' },
      { vem: 'Kommer med nattåget', var: 'Åre by eller Duved' },
      { vem: 'Åker i april', var: 'Åre by' },
    ],
    omraden: [
      {
        namn: 'Åre by',
        bild: 3,
        agare: 'Byn och centrala skidområdet',
        passar: 'Den som vill åka mycket och brant, och kompisgäng. Bergbanan, Kabinbanan och VM8:an går från byn, och närmast byn är backarna mest röda och svarta. Restauranger, barer, butiker och tågstationen ligger i byn.',
        nackdel: 'Mest folk i backarna under högsäsong, och lugnare i Duved och Tegefjäll enligt Visit Åre. Små barn och nybörjare får åka till barnområdet i Rödkullen, med skidbussen eller med liften upp.',
        lift: 'De flesta boenden ligger på gångavstånd från en lift. Hänger ihop med Björnen.',
        boende: 'Lägenheter och hotell i byn, och lugnare lägen högre upp i backen.',
        kalla: `${SKISTAR_ARE}boende/are-by/`,
        kalla2: `${SKISTAR_ARE}skidomraden/are-by/`,
        uthyrare: ['guestit-are', 'holidayclub-are', 'skistar-are', 'stugknuten-are'],
      },
      {
        namn: 'Björnen',
        agare: 'Öster om Åre by',
        passar: 'Barnfamiljer. Barnområde med knappliftar och åkband i centrum, Kids Park och många gröna och blå backar i direkt anslutning. Kvällsåkning i några av backarna.',
        nackdel: 'Lugnt på kvällen, och till Åre by är det runt 15 minuter med bil. På skidor tar du dig över med Sadelexpressen. Liftarna stänger 11 april 2027, tre veckor före Åre by.',
        lift: 'Många boenden ligger vid backen. Sadelexpressen och Hermelinenliften tar dig över till Åre bys skidområde.',
        boende: 'Mest lägenheter och stugor med självhushåll, och hotellet Copperhill högt upp.',
        kalla: `${SKISTAR_ARE}boende/bjornen/`,
        kalla2: VISIT_ARE_BARN,
        uthyrare: ['copperhill', 'guestit-are', 'skistar-are', 'stugknuten-are'],
      },
      {
        namn: 'Tegefjäll',
        agare: 'Väster om Åre by',
        passar: 'Familjer som vill bo lugnt nära backen. Barnområde precis nedanför E14, Vildmarksstigen genom skogen, och breda röda och blå backar under trädgränsen, som ger lä när det blåser.',
        nackdel: 'Hänger inte ihop med Åre by. Åre by ligger runt 10 minuter österut, och vill du åka på Åreskutan eller äta ute där tar du skidbussen.',
        lift: 'Hänger ihop med Duved med liftar. Skidbussen går till Åre by och Björnen.',
        boende: 'Främst lägenheter och stugor med självhushåll.',
        kalla: `${SKISTAR_ARE}boende/tegefjall/`,
        kalla2: `${SKISTAR_ARE}skidomraden/duved-tegefjall/`,
        uthyrare: ['guestit-are', 'skistar-are', 'stugknuten-are'],
      },
      {
        namn: 'Duved',
        agare: 'En mil väster om Åre by',
        passar: 'Den som vill ha en egen by med lugnare tempo och åker tåg. Nattåget stannar i Duved. Barnområde med rullband och knapplift vid linbanan, och längdspår nära.',
        nackdel: 'En mil till Åre by. Liftarna i Duved och Tegefjäll stänger 4 april 2027, fyra veckor före Åre by.',
        lift: 'Boenden i byn ligger nära liften. Hänger ihop med Tegefjäll.',
        boende: 'Hotell och lägenheter i byn, och stugområden runt omkring.',
        kalla: `${SKISTAR_ARE}boende/duved/`,
        kalla2: VISIT_ARE_BARN,
        uthyrare: ['guestit-are', 'skistar-are', 'stugknuten-are'],
      },
    ],
    liftkort: [
      ['SkiPass gäller i alla fyra områdena, och skidbussen mellan Åre by, Björnen, Tegefjäll och Duved är gratis med giltigt kort (', ['Visit Åre', VISIT_ARE], ', ', ['Länstrafiken', 'https://ltr.se/res-med-oss/60358.skidbussar-i-are.html'], '). Bor du i Duved eller Tegefjäll och vill åka mest där finns ett billigare pass för bara de två områdena (', ['SkiStar', `${SKISTAR_ARE}boende/duved/`], ').'],
      ['Säsongen 2026/27 öppnar Åre by 11 december och håller öppet till 2 maj 2027. Björnen och Duved–Tegefjäll öppnar 18 december och stänger 11 respektive 4 april, enligt plan (', ['Visit Åre', VISIT_ARE], ').'],
    ],
    kallor: ['Beskrivningarna bygger på SkiStars och Visit Åres sidor om varje område, och uthyrarna på deras egna sidor.'],
  },

  trysil: {
    slug: 'trysil',
    ort: 'Trysil',
    path: '/var-bo-i-trysil',
    teaser: 'Turistsenteret, Fageråsen eller Trysil sentrum?',
    jamfor: [['Sälen eller Trysil', '/jamfor/salen-vs-trysil'], ['Åre eller Trysil', '/jamfor/are-vs-trysil'], ['Hemsedal eller Trysil', '/jamfor/hemsedal-vs-trysil'], ['sportlovet', '/sportlov']],
    titel: 'Boende i Trysil: var ska man bo? Turistsenteret, Fageråsen eller Trysil sentrum | Alpkoll',
    beskrivning:
      'Turistsenteret, Fageråsen eller Trysil sentrum? Avstånden mellan dem, ' +
      'vem varje område passar, vad det saknar och vem som hyr ut där.',
    ingress: [
      'Reser du utan bil bor du vid Turistsenteret. Med små barn passar Turistsenteret om ni vill ' +
        'nå bad och butiker utan bil, och Fageråsen om ni vill bo högt med barnområdet nära. ' +
        'Afterski finns vid SkiStar Lodge i Fageråsen.',
      'SkiStar delar in boendet på fjället i två områden, Turistsenteret och Fageråsen. Till det kommer byn ' +
        'Trysil sentrum nere i dalen. På skidor hänger hela fjället ihop. Med bil är det ' +
        '12 km mellan Turistsenteret och Fageråsen. Det märks på kvällen, när restaurangen ' +
        'eller badet ligger i det andra området.',
    ],
    kortSvar: [
      { vem: 'Små barn', var: 'Turistsenteret eller Fageråsen' },
      { vem: 'Reser utan bil', var: 'Turistsenteret' },
      { vem: 'Tåg via Oslo', var: 'Turistsenteret' },
      { vem: 'Vill bo högt med utsikt', var: 'Fageråsen' },
      { vem: 'Kompisgäng med afterski', var: 'Fageråsen' },
      { vem: 'Vill bo i en by med butiker', var: 'Trysil sentrum' },
    ],
    omraden: [
      {
        namn: 'Turistsenteret',
        agare: 'Fjällets fot, mot byn',
        passar: 'Barnfamiljer och den som reser utan bil. SkiStar kallar Turistsenteret det mest centrala området: barnområdet Eventyr, skiduthyrning, butiker och Radisson Blu med bad.',
        nackdel: 'Till Høyfjellssenteret i Fageråsen är det 12 km med bil. Afterskin där når du på skidor, men på kvällen krävs bil eller buss.',
        lift: 'Många boenden ligger några meter från backe eller lift. Trysilgondolen går från Eventyr sedan december 2025.',
        boende: 'Hotell, lägenheter, stugor och camping.',
        kalla: `${SKISTAR_TRYSIL}vinter-i-trysil/boende/turistsenteret/`,
        kalla2: `${SKISTAR_TRYSIL}trysilgondolen/`,
        uthyrare: ['radisson-trysil', 'skistar-trysil', 'trysilfjellbooking'],
      },
      {
        namn: 'Fageråsen',
        agare: 'Högt upp på fjället',
        passar: 'Familjer och par som vill bo högt. Høyfjellssenteret har barnområde, skidskola, skiduthyrning och butik samlat, och vid SkiStar Lodge finns spa, restauranger och afterski.',
        nackdel: 'Till byn och till Turistsenteret är det 11–12 km med bil.',
        lift: 'Ski in/ski out eller kort väg till transportlift från många stugor och lägenheter.',
        boende: 'Hotell, lägenheter och stora stugor.',
        kalla: `${SKISTAR_TRYSIL}vinter-i-trysil/boende/fagerasen/`,
        uthyrare: ['skistar-trysil', 'trysilfjellbooking'],
      },
      {
        namn: 'Trysil sentrum',
        agare: 'Byn nere i dalen',
        passar: 'Den som vill bo i en riktig by med butiker, och har bil eller tar skidbussen till backen.',
        nackdel: 'Långt till backen. Till Turistsenteret är det 2,7 km, och du tar skidbussen eller bilen varje morgon.',
        lift: 'Skidbussen till fjället stannar utanför Trysil Hotell och är gratis med SkiPass.',
        boende: 'Hotell i byn.',
        kalla: 'https://www.trysilhotell.net/',
        kalla2: `${SKISTAR_TRYSIL}vinter-i-trysil/boende/`,
        uthyrare: ['trysil-hotell'],
      },
    ],
    liftkortRubrik: 'Liftkortet och resan dit',
    liftkort: [
      ['SkiPass gäller i hela Trysil, och skidbussen mellan områdena och byn är gratis med giltigt kort (', ['SkiStar', `${SKISTAR_TRYSIL}vinter-i-trysil/servicetjanster/skidbuss/`], '). Skidbussens tidtabell för 2026/27 var inte publicerad 23 november.'],
      ['Från vintern 2026/27 kan du åka Snälltåget via Oslo och ta en transferbuss vidare till Trysil, bokat som en resa hos SkiStar (', ['SkiStar', `${SKISTAR_TRYSIL}vinter-i-trysil/resan-hit/`], ').'],
    ],
    kallor: ['Beskrivningarna bygger på SkiStars sidor om varje område, och uthyrarna på deras egna sidor. Avstånden är uppmätta vägavstånd i OpenStreetMap mellan Trysil Hotell i byn, Radisson Blu vid Turistsenteret och Trysil Høyfjellssenter i Fageråsen.'],
  },
  branas: {
    slug: 'branas',
    ort: 'Branäs',
    path: '/var-bo-i-branas',
    hamtad: '15 december 2026',
    teaser: 'Branäsdalen, Berget eller Mattesdalen?',
    jamfor: [['sportlovet', '/sportlov']],
    titel: 'Boende i Branäs: var ska man bo? Branäsdalen, Berget eller Mattesdalen | Alpkoll',
    beskrivning:
      'Branäsdalen, Berget eller Mattesdalen? Vem varje område passar, ' +
      'vad det saknar, avstånden med bil och vem som hyr ut där.',
    ingress: [
      'Med små barn bor du i Branäsdalen, där det största barnområdet och ' +
        'afterskin vid Gondoltorget ligger. Vill du bo högt med utsikt över Klarälvdalen bor du på Berget. ' +
        'Mattesdalen har snowparken och två expressliftar till toppen.',
      'Branäs delar själva in boendet i tre områden: Branäsdalen, Berget och Mattesdalen. På skidor hänger ' +
        'allt ihop. Med bil är det 10 km mellan dalen och Berget, eftersom vägen går runt berget. ' +
        'De flesta boenden ligger vid en backe eller lift.',
    ],
    kortSvar: [
      { vem: 'Små barn', var: 'Branäsdalen' },
      { vem: 'Afterski och nattklubb', var: 'Branäsdalen' },
      { vem: 'Vill bo högt med utsikt', var: 'Berget' },
      { vem: 'Två familjer i ett hus', var: 'Mattesdalen eller Berget' },
      { vem: 'Snowpark', var: 'Mattesdalen' },
      { vem: 'Husvagn eller husbil', var: 'Branäsdalen' },
    ],
    omraden: [
      {
        namn: 'Branäsdalen',
        agare: 'Dalen, vid gondolen',
        passar: 'Barnfamiljer. Här ligger anläggningens största område för barn, och vid liftarna finns skiduthyrning, café, restaurang, butik och livsmedelsbutik. Afterskin och nattklubben är på Brants vid Gondoltorget.',
        nackdel: 'Till Berget är det 10 km med bil. Restaurangerna där når du på skidor, men på kvällen krävs bil.',
        lift: 'Gondolen går från dalen upp till toppen. Ski Lodge och Torget ligger precis vid backen, och Skolhuset ligger ca 800 meter bort.',
        boende: 'Lägenheter och stugor vid backen, och en camping med 90 elplatser 400 meter från backarna.',
        kalla: BRANAS_OMRADEN,
        kalla2: 'https://www.branas.se/restauranger/afterski/',
        uthyrare: ['branas'],
      },
      {
        namn: 'Berget',
        agare: 'Uppe på Branäsberget',
        passar: 'Den som vill bo högt med utsikt över Klarälvdalen. Vid Soltorget finns café, restaurang, sportbutik med närbutik och ett barnområde. Längdspåren ligger nära.',
        nackdel: 'Afterskin på Berget är på tisdagar, i Loftet. Fredag och lördag är den på Brants nere i dalen, 10 km med bil.',
        lift: 'Många stugor ligger direkt vid backen, och Eagle\'s Cliff och Eagle\'s Village ligger högst upp.',
        boende: 'Lägenheter och stugor, från små till hus med 8–10 bäddar.',
        kalla: BRANAS_OMRADEN,
        kalla2: 'https://www.branas.se/restauranger/butiker/',
        uthyrare: ['branas'],
      },
      {
        namn: 'Mattesdalen',
        agare: 'Dalen söder om Branäsdalen',
        passar: 'Större sällskap och tonåringar. Husen är moderna och stora, Mattestorp Alphouse har 10 bäddar, och Pepsi Snowpark har egen lift här.',
        nackdel: 'Här finns café och grillplatser. Restaurang, butik och afterski finns i Branäsdalen, 2,5 km med bil.',
        lift: 'Två expressliftar, Medvinden och Toppexpressen, tar dig till toppen och resten av skidområdet.',
        boende: 'Lägenheter, parhus och stora stugor.',
        kalla: BRANAS_OMRADEN,
        kalla2: 'https://www.branas.se/skidakning-i-branas/snowpark/',
        uthyrare: ['branas'],
      },
      {
        namn: 'Runt Branäs',
        agare: 'Stugor i trakten och Sysslebäck',
        passar: 'Den som har bil och hellre bor i en egen stuga en bit från anläggningen. Branäs hyr ut privata stugor i trakten, och Stugknuten har fler.',
        nackdel: 'Du kör till backen varje dag. Sysslebäck ligger 10 km från Branäsdalen.',
        lift: 'Bil varje morgon.',
        boende: 'Privata stugor med 3–5 bäddar och hus i byarna runt omkring.',
        kalla: BRANAS_OMRADEN,
        kalla2: 'https://www.stugknuten.com/sv/hyra-stuga/bran%C3%A4s',
        uthyrare: ['branas-omnejd', 'stugknuten-branas'],
      },
    ],
    // Booking har bara ett par boenden i Branäs, så sidan har ingen Bookingknapp (lib/booking.js).
    helaOrtenLank: ['Sök boende hos Branäs', 'https://www.branas.se/boende/'],
    helaOrten: 'Det mesta boendet hyrs ut genom Branäs själva, och på Booking finns bara ett par boenden. Vem som hyr ut i varje område står under området nedan.',
    liftkortRubrik: 'Liftkortet och parkeringen',
    liftkort: [
      ['Ett liftkort gäller i hela Branäs. Barn upp till sex år åker gratis men behöver ett kort för att komma genom vändkorsen (', ['Branäs', 'https://www.branas.se/skidakning-i-branas/liftkort/'], ').'],
      ['Bokar du boendet hos Branäs ingår minst en parkeringsplats (', ['Branäs', 'https://www.branas.se/info-till-boendegast/'], ').'],
    ],
    kallor: ['Beskrivningarna bygger på Branäs egna sidor om boendeområden, camping, afterski, butiker och snowparken, och uthyrarna på deras egna sidor. Att boendena ligger nära backen skriver Branäs på sin boendesida, och om liftkort och parkering på sidorna om liftkort och info till boendegäst. Avstånden är uppmätta vägavstånd i OpenStreetMap mellan Branäsdalen, Soltorget på Berget, Mattesstugan i Mattesdalen och Sysslebäck.'],
  },
}

/** Sidorna i den ordning de länkas till varandra. */
export const VAR_BO_ORDNING = ['salen', 'are', 'trysil', 'branas']
