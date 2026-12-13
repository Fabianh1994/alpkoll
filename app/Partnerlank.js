// Varje utgående länk som kan ge provision går genom den här komponenten.
//
// Tre saker ska vara lika överallt och får därför inte skrivas för hand på
// varje sida: adressen byggs av partnerns egen länkbyggare, rel och ny flik
// sätts här, och spårningsnamnet till nätverket (CJ:s sid) följer ett och
// samma mönster. Märkningen "Annons" står i direkt anslutning till länken,
// som marknadsföringslagen kräver — se Annonsmarkning.js.
//
// Spårningsnamnet är <sidtyp>-<placering>-<ortens slug>, t.ex.
// resort-stay-are eller jamfor-besluta-salen. CJ:s rapporter visar det, så
// att det går att se vilka sidor och knappar som ger klick. Ortsidans tre
// gamla namn (resort-mobile-, resort-stay-, resort-sidebar-) är oförändrade,
// så att rapporterna från 22 september går att jämföra bakåt.
//
// Vercel Analytics används inte för klicken. Egna händelser finns inte på
// gratisplanen. I stället räknar Alpkoll själv: länkar med spårning får
// data-klick och data-partner, och app/Klickraknare.js skickar klicket
// till tabellen klick i Supabase. CJ visar inga klick i sitt API.
//
// Ett nytt partnerprogram läggs till i PARTNERS nedan: namnet, om länkarna
// spåras, och hur adressen byggs.

import { bookingUrl, hasAffiliateId as bookingSparas } from '../lib/booking'
import Annonsmarkning from './Annonsmarkning'

/** En partner i Adtraction: spårningslänken, med djuplänk och spårningsnamn. */
function adtraction(namn, spar, start) {
  return {
    namn,
    sparas: true,
    adress: ({ url, sid }) => {
      const u = new URL(spar)
      u.searchParams.set('url', url || start)
      if (sid) u.searchParams.set('epi', sid)
      return u.toString()
    },
  }
}

const PARTNERS = {
  booking: {
    namn: 'Booking.com',
    sparas: bookingSparas,
    adress: ({ destination, checkin, checkout, vuxna, barn, alder, rum, ordning, sid }) =>
      bookingUrl(destination, { lang: 'sv', label: sid, checkin, checkout, vuxna, barn, alder, rum, ordning }),
  },
  // Flyg via Travelpayouts (Aviasales). Markören är kontots id och står i
  // NEXT_PUBLIC_TRAVELPAYOUTS_MARKER; spårningsnamnet följer efter en punkt,
  // som Travelpayouts läser som SubID. Utan markör blir det en vanlig länk
  // till Aviasales, utan provision och utan annonsmärkning.
  aviasales: {
    namn: 'Aviasales',
    sparas: Boolean(process.env.NEXT_PUBLIC_TRAVELPAYOUTS_MARKER),
    adress: ({ url, sid }) => {
      const marker = process.env.NEXT_PUBLIC_TRAVELPAYOUTS_MARKER
      if (!marker) return url
      const u = new URL(url)
      u.searchParams.set('marker', sid ? `${marker}.${sid}` : marker)
      return u.toString()
    },
  },
  // Transfer från flygplatsen via Travelpayouts (Kiwitaxi). Holiday Taxis
  // finns inte i Travelpayouts katalog. Länken skapades under Links i
  // Travelpayouts 2026-11-25 och går till kiwitaxi.com med kontots
  // spårning; den är offentlig och ligger därför i koden. Kortlänken tar
  // inget spårningsnamn, så alla transferklick syns som en rad i rapporten.
  kiwitaxi: {
    namn: 'Kiwitaxi',
    sparas: true,
    // En djuplänk till en ruttsida behöver Travelpayouts egen länkbyggare;
    // tills den finns går knappen via kortlänken och ruttsidan visas som källa.
    adress: () => 'https://kiwitaxi.tpx.gr/zrbgr33p',
  },
  // Adtraction (kanalen Alpkoll, id 2136433660). Spårningslänkarna kommer
  // från Adtractions API (v3/partner/programs) 2026-12-03; url är sidan
  // hos annonsören och epi spårningsnamnet. Bara godkända program står här.
  lindskrog: adtraction('Lindskrog parkering', 'https://ion.lindskrog.se/t/t?a=1963770932&as=2136433660&t=2&tk=1', 'https://www.lindskrog.se'),
  ttline: adtraction('TT-Line', 'https://at.booking.ttline.com/t/t?a=1954022462&as=2136433660&t=2&tk=1', 'https://www.ttline.com/sv'),
  rolfs: adtraction('Rolfs Flyg & Buss', 'https://go.rolfsbuss.se/t/t?a=1998678685&as=2136433660&t=2&tk=1', 'https://www.rolfsbuss.se'),
  // Sembo godkändes i Adtraction i december 2026. Ortsidorna står i lib/sembo.js.
  sembo: adtraction('Sembo', 'https://do.sembo.se/t/t?a=1969219399&as=2136433660&t=2&tk=1', 'https://www.sembo.se'),
  // Uthyrare, trafikbolag och kartor utan avtal (lib/varbo.js, lib/tasigdit.js).
  // Länken går rakt till deras sida,
  // utan spårning och därför utan annonsmärkning och utan rel="sponsored".
  // Får en av dem ett avtal läggs den till som egen partner här.
  direkt: {
    sparas: false,
    // Google ger ibland trafikbolagens adresser med http://; alla vi länkar till har https.
    adress: ({ url }) => (typeof url === 'string' ? url.replace(/^http:\/\//, 'https://') : url),
  },
}

/**
 * @param partner   nyckel i PARTNERS
 * @param sid       spårningsnamnet, se ovan
 * @param sok       det partnern ska söka på, t.ex. { destination, checkin, checkout }
 * @param markning  'kompakt', 'full' eller null. null när en gemensam
 *                  märkning redan står ovanför en grupp knappar.
 * @param markningStyle marginaler för märkningen
 */
export default function Partnerlank({
  partner = 'booking',
  sid,
  sok,
  markning = 'kompakt',
  markningStyle,
  style,
  children,
}) {
  const p = PARTNERS[partner]
  const href = p.adress({ ...sok, sid })

  // rel="sponsored" betyder att länken är betald. En länk utan spårning
  // ger ingen provision och märks därför varken för Google eller läsaren.
  const rel = p.sparas ? 'noopener noreferrer sponsored' : 'noopener noreferrer'

  return (
    <>
      {markning && p.sparas && <Annonsmarkning kompakt={markning === 'kompakt'} style={markningStyle} partner={p.namn} aktiv={p.sparas} />}
      <a href={href} target="_blank" rel={rel} style={style} data-klick={sid || undefined} data-partner={sid ? partner : undefined}>
        {children}
      </a>
    </>
  )
}
