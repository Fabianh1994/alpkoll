import Link from 'next/link'
import SiteHeader from '../SiteHeader'
import SiteFooter from '../SiteFooter'
import { getResorts } from '../../lib/resorts'
import { SITE_URL } from '../../lib/lang'
import { land } from '../../lib/countries'
import { arNordisk } from '../../lib/jamfor'
import { pris, kronorTal } from '../../lib/pris'
import { hamtaKurser, skrivDatum } from '../../lib/valuta'
import { getPrisLast } from '../../lib/prislast'
import { DEFINITION, forkop, pristypRegel, PRISTYP_NATET, VERIFIERADE, LIFTKORT, harPris, kortKm, perKmKm } from '../../lib/liftkortspriser'

// Liftkortsindex — samma priser som /liftkortspriser, men läst som en
// rapport: vad priserna säger om Sverige mot Alperna, och vad man får för
// pengarna räknat per pistkilometer.
//
// Sidan finns för pressen. En redaktion citerar en mening med ett tal i,
// inte en tabell, så sidan inleds med meningarna. Varje mening räknas
// fram ur samma rader som tabellen — skrivs inget tal för hand, kan inget
// tal bli inaktuellt när en ort byter pris.
//
// Ingen jämförelse mot förra året ännu. Bara tre orter har ett hämtat pris
// för både 25/26 och 26/27 (se migration 022 och 030), och tre orter är
// inget index. Serien börjar med den här säsongen.

export const revalidate = 3600

const SASONG = '2026/2027'
const titel = `Liftkortsindex ${SASONG}: fjällen mot Alperna i kronor | Alpkoll`
const beskrivning =
  'Vad en veckas liftkort kostar i kronor på skidorter i Sverige, Norge, Finland, Alperna och Andorra, ' +
  'hämtat ur varje orts egen prislista. Och vad man får per kilometer pist.'

export const metadata = {
  title: titel,
  description: beskrivning,
  alternates: { canonical: `${SITE_URL}/liftkortsindex` },
  openGraph: {
    title: titel, description: beskrivning, url: `${SITE_URL}/liftkortsindex`,
    siteName: 'Alpkoll', type: 'article', locale: 'sv_SE', images: ['/og-image.png'],
  },
  twitter: { card: 'summary_large_image', title: titel, description: beskrivning, images: ['/og-image.png'] },
}

const ACCENT = '#D4A574'
const kort = { background: '#1c1a17', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10 }
const etikett = {
  fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500,
  color: 'rgba(255,255,255,0.52)', letterSpacing: '0.12em', textTransform: 'uppercase',
}
const brod = {
  fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.75,
  color: 'rgba(255,255,255,0.62)', maxWidth: 680,
}
const rubrik = (storlek) => ({
  fontFamily: 'var(--font-heading)', fontSize: storlek, fontWeight: 400,
  letterSpacing: '0.03em', margin: '0 0 18px', color: '#f0ece4',
})

const HART = String.fromCharCode(0xa0)
const kr = (n) => `${String(Math.round(n / 50) * 50).replace(/\B(?=(\d{3})+(?!\d))/g, HART)}${HART}kr`
const krExakt = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, HART)}${HART}kr`

function median(tal) {
  if (!tal.length) return null
  const s = [...tal].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export default async function Liftkortsindex() {
  const [orter, kurser, prisLast] = await Promise.all([getResorts(), hamtaKurser(), getPrisLast()])
  // När priserna lästes, samma spann som prislistan (reporterns fråga 2026-12-09).
  const datum = orter.filter(harPris).map((o) => prisLast[o.slug]).filter(Boolean).sort()
  const lastSpann = !datum.length ? null
    : datum[0] === datum.at(-1) ? skrivDatum(datum[0])
      : `mellan ${skrivDatum(datum[0]).replace(/ \d{4}$/, datum[0].slice(0, 4) === datum.at(-1).slice(0, 4) ? '' : '$&')} och ${skrivDatum(datum.at(-1))}`

  // Samma urval som /liftkortspriser: bara priser vi kan stå för.
  const rader = orter
    .filter(harPris)
    .map((ort) => {
      const valuta = ort.lift_pass_currency || 'EUR'
      const tal = kronorTal(ort.lift_pass_week_eur, valuta, kurser)
      // Pris per kilometer räknas på vad kortet ger, se LIFTKORT.
      const km = kortKm(ort)
      const pistKm = Number(ort.total_pistes_km)
      return {
        ort,
        sasong: VERIFIERADE[ort.slug].sasong,
        visat: pris(ort.lift_pass_week_eur, valuta, kurser),
        tal,
        km: Number.isFinite(pistKm) && pistKm > 0 ? pistKm : null,
        kortKm: km,
        kort: LIFTKORT[ort.slug] || null,
        perKm: perKmKm(ort) ? tal / perKmKm(ort) : null,
        // Ordinarie pris, samma som tal sedan migration 064. Fältet står
        // kvar så att rubrikerna säger vilket pris de räknar på.
        ord: tal,
        forkop: forkop(ort) ? pris(forkop(ort).vecka, valuta, kurser) : null,
        nordisk: arNordisk(ort),
      }
    })
    .filter((r) => r.visat && Number.isFinite(r.tal))
    .sort((a, b) => a.tal - b.tal)

  // Orter som bara visar nätpris står utanför jämförelserna som säger
  // "ordinarie pris" (granskning 2026-12-08: Engelberg och Hafjell).
  const ordinarieRader = rader.filter((r) => VERIFIERADE[r.ort.slug]?.pristyp !== PRISTYP_NATET)
  // Grandvalira ligger i Pyrenéerna och räknas inte som alport.
  const alper = rader.filter((r) => !r.nordisk && r.ort.country !== 'Andorra')
  const alperOrd = alper.filter((r) => ordinarieRader.includes(r))
  const alpMedian = median(alperOrd.map((r) => r.tal))
  const billigastAlp = alper.find((r) => ordinarieRader.includes(r))

  const are = rader.find((r) => r.ort.slug === 'are')
  const salen = rader.find((r) => r.ort.slug === 'salen')
  // Alporten vars pris ligger närmast Åres — den jämförelse en svensk
  // faktiskt gör, och den som säger mest om vad pengarna ger.
  const areTvilling = are && alper.length
    ? [...alper].sort((a, b) => Math.abs(a.tal - are.ord) - Math.abs(b.tal - are.ord))[0]
    : null
  // Nordiska orter som kostar mer än den billigaste alporten.
  // Billigare alport med bara nätpris, som rubriken ovan inte räknar med.
  const natetAlp = billigastAlp ? alper.find((r) => r.tal < billigastAlp.tal && !ordinarieRader.includes(r)) : null
  const dyrareAnAlp = billigastAlp ? ordinarieRader.filter((r) => r.nordisk && r.ord > billigastAlp.tal) : []

  const perKm = rader.filter((r) => r.perKm).sort((a, b) => a.perKm - b.perKm)
  // Orter vars kort gäller mer än pisttalen, utan belagt tal för hur
  // mycket (LIFTKORT med km null). De har pris men ingen rad per km, och
  // det ska stå varför, så att färre rader än orter inte ser ut som ett fel.
  const utanKm = rader
    .filter((r) => !r.perKm)
    .sort((a, b) => a.ort.name.localeCompare(b.ort.name, 'sv'))
  const procent = (del, hel) => Math.round((1 - del / hel) * 100)

  const fynd = [
    // Räknat på ordinarie pris, så att fjällens förköp inte ställs mot
    // Alpernas ordinarie pris i rubriken (reporterns invändning 2026-12-08).
    salen && alpMedian && {
      rubrik: `Sälen är ${procent(salen.ord, alpMedian)} procent billigare än en vanlig alport`,
      text: `En vecka i Sälen kostar ${krExakt(salen.ord)} till ordinarie pris${salen.forkop ? `, ${salen.forkop.kr} köpt på nätet i förväg` : ''}. ` +
        `Medianen för de ${alperOrd.length} alporterna med ordinarie pris är ca ${kr(alpMedian)}.`,
    },
    // Bara när priserna ligger inom fem procent — annars är "lika mycket" fel.
    are && areTvilling && areTvilling.km && are.km && Math.abs(areTvilling.tal - are.ord) / are.ord <= 0.05 && {
      rubrik: `Åre kostar lika mycket som ${areTvilling.ort.name}`,
      text: `Sex dagar i Åre kostar ${krExakt(are.ord)} till ordinarie pris, i ${areTvilling.ort.name} ${areTvilling.visat.kr}. ` +
        `För pengarna får du ${are.km} kilometer pist i Åre och ${areTvilling.km} i ${areTvilling.ort.name}.`,
    },
    dyrareAnAlp.length > 0 && billigastAlp && {
      rubrik: `${dyrareAnAlp.length === 1 ? 'En nordisk ort kostar' : `${dyrareAnAlp.length} nordiska orter kostar`} mer än den billigaste alporten, till ordinarie pris`,
      text: `${dyrareAnAlp.map((r) => r.ort.name).join(', ').replace(/, ([^,]*)$/, ' och $1')} ` +
        `tar mer för en vecka än ${billigastAlp.ort.name} (${billigastAlp.visat.kr}).` +
        (natetAlp ? ` ${natetAlp.ort.name} är billigare, ${natetAlp.visat.kr}, men visar bara pris på nätet och är inte med.` : ''),
    },
    perKm.length > 2 && (() => {
      // Alla som delar förstaplatsen (samma kronor per km) nämns. Orter i
      // samma skidområde slås ihop under områdets namn.
      const delar = perKm.filter((r) => krExakt(r.perKm) === krExakt(perKm[0].perKm))
      const grupper = []
      for (const r of delar) {
        const g = r.ort.ski_area && grupper.find((x) => x.omrade === r.ort.ski_area)
        if (g) g.orter.push(r.ort.name)
        else grupper.push({ omrade: r.ort.ski_area || null, orter: [r.ort.name] })
      }
      const lista = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' och $1')
      const namn = lista(grupper.map((g) => (g.orter.length > 1 ? g.omrade : g.orter[0])))
      const vilka = grupper.filter((g) => g.orter.length > 1)
        .map((g) => `${lista(g.orter)} delar ${g.omrade} och samma kort. `).join('')
      return {
        rubrik: `Mest pist för pengarna: ${namn}`,
        text: `${vilka}Där kostar en vecka ${krExakt(perKm[0].perKm)} per kilometer pist. ` +
          `Dyrast per kilometer är ${perKm.at(-1).ort.name} med ${krExakt(perKm.at(-1).perKm)}.`,
      }
    })(),
  ].filter(Boolean)

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />

      <main style={{ maxWidth: 900, margin: '0 auto', padding: '108px clamp(20px, 5vw, 32px) 100px' }}>
        <p style={{ ...etikett, color: ACCENT, marginBottom: 14 }}>Säsongen {SASONG}</p>
        <h1 style={{ ...rubrik('clamp(34px, 5.5vw, 54px)'), lineHeight: 1.04, marginBottom: 20 }}>
          Liftkortsindex: fjällen mot Alperna
        </h1>

        <p style={{ ...brod, margin: '0 0 14px' }}>
          Vad en veckas liftkort kostar i kronor på {rader.length} skidorter i Sverige, Norge,
          Finland, Alperna och Andorra. Varje pris är hämtat ur ortens egen prislista{lastSpann ? `, ${lastSpann},` : ''} och gäller
          vuxen, sex dagar i följd från lördag 27 februari 2027, vecka 9 (sportlov i bl.a. Stockholm och Västerås). {pristypRegel(orter, { forkopUnder: false })}
        </p>
        <p style={{ ...brod, fontSize: 14, margin: '0 0 10px', color: 'rgba(255,255,255,0.55)' }}>
          Omräknat mot ECB:s kurs den {skrivDatum(kurser.datum)}. Alperna är {alper.length} orter i
          Österrike, Frankrike, Schweiz och Italien; Andorra räknas inte dit.
        </p>
        <p style={{ ...brod, fontSize: 15, margin: '0 0 10px' }}>
          Ska du åka i vinter? <Link href="/liftkortspriser" style={{ color: ACCENT, fontWeight: 600 }}>Priset för din vecka</Link>{' '}
          står i prislistan, med barnpriser. Vad resan hemifrån och liftkortet kostar räknar du ut i{' '}
          <Link href="/resa" style={{ color: ACCENT, fontWeight: 600 }}>reseplaneraren</Link>.
        </p>
        {/* Dagens PS byggde en artikel på indexet 2026-12-18. Priserna i
            artikeln lästes om på orternas egna sidor 2026-12-19 och stämde.
            Raden gäller indexet 2026/2027: ta bort den när SASONG byts. */}
        <p style={{ ...brod, fontSize: 14, margin: '0 0 34px', color: 'rgba(255,255,255,0.55)' }}>
          Dagens PS skrev om indexet den 18 december 2026:{' '}
          <a
            href="https://www.dagensps.se/weekend/resor/liftkortet-i-are-kostar-som-i-alperna-men-ger-halva-pisten/"
            target="_blank"
            rel="noopener"
            style={{ color: ACCENT }}
          >Liftkortet i Åre kostar som i Alperna – men ger halva pisten</a>.
        </p>

        <section style={{ marginBottom: 44 }}>
          <h2 style={{ ...etikett, margin: '0 0 14px' }}>Vad priserna säger</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {fynd.map((f) => (
              <div key={f.rubrik} style={{ ...kort, padding: 'clamp(18px, 4vw, 24px)' }}>
                <h3 style={{ ...rubrik(22), margin: '0 0 8px' }}>{f.rubrik}</h3>
                <p style={{ ...brod, fontSize: 15, margin: 0 }}>{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 28 }}>
          <h2 style={rubrik('clamp(26px, 4vw, 34px)')}>Pris per kilometer pist</h2>
          <p style={{ ...brod, fontSize: 15, margin: '0 0 18px' }}>
            Veckopriset delat med hur många kilometer pist kortet ger. Ett billigt kort på en liten ort
            kan ge mindre för pengarna än ett dyrt kort på ett stort område. Där kortet gäller mer än
            orten står kortets namn.
          </p>
          {utanKm.length > 0 && (
            <p style={{ ...brod, fontSize: 15, margin: '0 0 18px' }}>
              {perKm.length} av de {rader.length} orterna står här.{' '}
              {utanKm.map((r) => r.ort.name).join(', ').replace(/, ([^,]*)$/, ' och $1')}{' '}
              saknas, eftersom deras kort gäller flera områden som inte hänger
              ihop med lift. Ett pris per kilometer blir då missvisande.
            </p>
          )}
          <div style={{ ...kort, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 0 }}>
              <thead>
                <tr>
                  {['', 'Skidort', 'Sex dagar', 'Per km'].map((h, i) => (
                    <th key={i} style={{
                      ...etikett, textAlign: i >= 2 ? 'right' : 'left', padding: '14px 8px',
                      borderBottom: '1px solid rgba(255,255,255,0.07)', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perKm.map((r, i) => (
                  <tr key={r.ort.slug} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.47)', padding: '12px 6px 12px 14px', textAlign: 'right', width: 30 }}>{i + 1}</td>
                    <td style={{ padding: '12px' }}>
                      <Link href={`/resort/${r.ort.slug}`} style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, fontWeight: 500, color: '#f0ece4', textDecoration: 'none' }}>{r.ort.name}</Link>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'rgba(255,255,255,0.54)', marginTop: 3 }}>
                        {land(r.ort.country)} · {r.kort ? `${r.kort.namn}, ${r.kortKm} km` : `${r.kortKm} km pist`}{r.sasong !== '26/27' && ` · pris ${r.sasong}`}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#f0ece4', padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>{r.visat.kr}</td>
                    <td style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: ACCENT, padding: '12px 14px 12px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>{krExakt(r.perKm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p style={{ ...brod, fontSize: 14, margin: '0 0 44px' }}>
          Alla priser med ortens egen valuta och noteringar per ort står på{' '}
          <Link href="/liftkortspriser" style={{ color: ACCENT }}>liftkortspriser</Link>, tillsammans
          med vilket kort priset gäller och när det lästes.
        </p>

        <section style={{ ...kort, padding: 'clamp(20px, 4vw, 30px)' }}>
          <h2 style={{ ...rubrik(22), marginBottom: 12 }}>Så är indexet gjort</h2>
          <p style={{ ...brod, fontSize: 14, margin: '0 0 10px' }}>{DEFINITION}</p>
          <p style={{ ...brod, fontSize: 14, margin: '0 0 10px' }}>
            Pistlängden kommer från skiresort.com för alla orter och avser hela det sammankopplade
            området. Där orten säljer flera kort har vi valt det som gäller just det området, inte ett
            större regionkort. Kronbeloppen är avrundade till närmaste femtio; per kilometer visas
            utan avrundning.
          </p>
          <p style={{ ...brod, fontSize: 14, margin: 0 }}>
            Medianen används i stället för medelvärdet, så att en enda mycket dyr ort inte drar upp
            hela gruppen. Orter märkta med förra säsongens pris har inte publicerat årets.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
