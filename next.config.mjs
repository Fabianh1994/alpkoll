/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── alpkoll.com → alpkoll.se ───────────────────────────────────
  // Sajten körs tills vidare enbart på svenska. All .com-trafik
  // flyttas permanent (308) till .se med sökvägen intakt, så att
  // eventuell länkkraft samlas på en domän istället för att splittras.
  //
  // Ta bort hela redirects()-blocket för att öppna .com igen.
  async redirects() {
    const toSwedish = (host) => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: 'https://alpkoll.se/:path*',
      permanent: true,
    })

    return [
      toSwedish('alpkoll.com'),
      toSwedish('www.alpkoll.com'),
      // Väntelistan för Skidkortet ligger på skidkortet.se. Next skickar
      // med ?typ= och ?kalla=, som förväljer valet där.
      { source: '/skidkortet', destination: 'https://www.skidkortet.se/#vantelista', permanent: false },
    ]
  },

  images: {
    // Hur länge en optimerad bild sparas: 31 dagar. Adresserna i
    // resort_images ändras aldrig — en ny bild får en ny rad — men Next
    // sparar som standard i fyra timmar, och Wikimedia skickar ingen längre
    // livslängd. Varje Commons-bild räknades alltså om var fjärde timme.
    // Uppmätt på alpkoll.se 2026-09-11: 0,35–1,3 s per bild vid omräkning,
    // 0,2–0,5 s när den redan fanns.
    minimumCacheTTL: 2678400,

    // Fyra bredder i stället för sju. Varje bredd av varje bild räknas om och
    // sparas en gång per format (webp till besökare, jpeg till bland annat
    // sökrobotar), och Vercels gratisnivå rymmer 100 000 skrivenheter à 8 kB
    // per månad. Den 2 januari 2027 var 75 % använt. Uppskattat på 36 av våra
    // 230 bilder: sju bredder ger runt 75 000 enheter om alla varianter
    // begärs, fyra ger runt 38 000. Bredden 2560 stod ensam för en tredjedel,
    // fast Commons-bilderna är 1920 px breda och alltså inte blev skarpare.
    // Unsplash-bilderna är 2560 px och blir lite mjukare i helskärm på en
    // retinalaptop.
    // De fyra som är kvar fanns redan, så sparade bilder återanvänds.
    deviceSizes: [640, 828, 1200, 1920],

    // Bara källor vi får använda. Myrkdalens bild hotlänkas fortfarande
    // från skiresort.info och står medvetet INTE här: att optimera den
    // skulle innebära att Alpkoll serverar en kopia från sin egen domän,
    // vilket är sämre än att bara länka. Se lib/images.js. Bilderna i
    // resort_images (migration 025) kommer alla från de två första nedan.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        // Egen Supabase-lagring, bland annat startsidans hjältebild.
        protocol: 'https',
        hostname: 'odlzoewjwyipiopttucv.supabase.co',
      },
    ],
  },
};

export default nextConfig;