import { notFound, permanentRedirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import SiteHeader from '../../SiteHeader'
import SiteFooter from '../../SiteFooter'
import { getResort, getResorts, getResortSlugs } from '../../../lib/resorts'
import { SITE_URL } from '../../../lib/lang'
import { land, region } from '../../../lib/countries'
import { restid } from '../../../lib/travel'
import { bilMening, linjeMeningar, linjerFor } from '../../../lib/restider'
import { farOptimeras } from '../../../lib/images'
import { hamtaKurser, skrivDatum } from '../../../lib/valuta'
import { pris } from '../../../lib/pris'
import { fallhojd as fallhojdFor, summaMening, tal } from '../../../lib/delomraden'
import { bookingSok, BOOKING_BLA } from '../../../lib/booking'
import { BILLIGARE_PA_NATET, forkop, harPris, pristyp, PRISTYP_NATET } from '../../../lib/liftkortspriser'
import Partnerlank from '../../Partnerlank'
import Veckolankar from '../../Veckolankar'
import Annonsmarkning from '../../Annonsmarkning'
import { VAR_BO } from '../../../lib/varbo'
import {
  GRUPPER,
  HUVUDPUNKTER,
  LANKADE_PAR,
  PASSAR,
  arNordisk,
  jamforelseMeningar,
  genitiv,
  kortSvar,
  motparten,
  parFor,
  parSlugsFor,
  prisSkiljer,
  tolkaPar,
  vemPassarMening,
} from '../../../lib/jamfor'

// Samma intervall som ortsidorna. En rättad siffra i Supabase slår
// igenom på jämförelsesidan inom en timme, utan ny deploy.
export const revalidate = 3600

// De kuraterade paren byggs i förväg. Övriga par renderas vid första
// besöket — väljaren på /jamfor släpper fram vilka två orter som helst,
// och en sida som inte finns hade gjort väljaren meningslös.
export async function generateStaticParams() {
  const publicerade = await getResortSlugs()
  return parSlugsFor(publicerade).map((par) => ({ par }))
}

/** Paret som två orter, eller null när adressen inte kan visas. */
async function hamtaPar(parSlug) {
  const tolkat = tolkaPar(parSlug)
  if (!tolkat) return null

  const orter = await Promise.all(tolkat.slugs.map((slug) => getResort(slug)))
  // Dolda och påhittade orter ger båda null här, och båda ska ge 404.
  if (orter.some((ort) => !ort)) return null

  return { ...tolkat, orter }
}

export async function generateMetadata({ params }) {
  const parSlug = (await params).par
  const par = await hamtaPar(parSlug)

  if (!par) return { title: 'Jämförelsen hittades inte — Alpkoll' }

  const [a, b] = par.kanonisk ? par.orter : [...par.orter].reverse()

  // Titeln säger vad som jämförs. "Jämförelse" ensamt sade inget om
  // innehållet, och Åre–Sälen och Åre–Trysil fick 0 klick på 173
  // exponeringar på plats 5–7 (Search Console 24 oktober–20 november
  // 2026). Fallhöjden först: det är den folk söker på för de orterna.
  const title = harPris(a) && harPris(b)
    ? `${a.name} eller ${b.name}? Fallhöjd, pist och liftkort | Alpkoll`
    : `${a.name} eller ${b.name}? Fallhöjd, pist och resväg | Alpkoll`

  // Beskrivningen bar förut "veckan kostar X mot Y" ur est_weekly_cost_eur,
  // ett tal som aldrig hämtats någonstans ifrån — det stod alltså i Googles
  // sökresultat för 83 sidor. Kvar står fallhöjden, som räknas ur höjderna
  // och dessutom är det de söker på: fallhöjdsfrågor gav 59 exponeringar i
  // Search Console 8 september 2026.
  const fallhojd = (r) => tal(fallhojdFor(r))

  // Det korta svaret först, samma text som rutan överst på sidan. Bara
  // när det ryms i det Google visar; annars som förut, vem orterna passar.
  const kurser = await hamtaKurser()
  const svar = kortSvar(a, b, kurser)
  const vem = vemPassarMening(a, b)
  const sidaVidSida = harPris(a) && harPris(b)
    ? 'Restid, liftkort och boende sida vid sida.'
    : 'Restid och boende sida vid sida.'
  // Bara när båda orterna har skäl: "Välj Sälen om du reser med barn"
  // ensamt nämner aldrig Trysil, och då är det gamla svaret bättre.
  const description = svar.sidor.length === 2 && svar.text.length <= 155
    ? `${svar.text} ${a.name} har ${fallhojd(a)} m fallhöjd mot ${fallhojd(b)}.`.length <= 160
      ? `${svar.text} ${a.name} har ${fallhojd(a)} m fallhöjd mot ${fallhojd(b)}.`
      : svar.text
    : vem
    ? `${vem} ${a.name} har ${fallhojd(a)} m fallhöjd mot ${fallhojd(b)}, ${a.total_pistes_km} km pist mot ${b.total_pistes_km}. ${sidaVidSida}`
    : `${a.name} mot ${b.name}: ${a.total_pistes_km} km pist mot ${b.total_pistes_km}, ${fallhojd(a)} m fallhöjd mot ${fallhojd(b)}. ${sidaVidSida}`
  const url = `${SITE_URL}/jamfor/${par.kanoniskSlug}`

  return {
    title,
    description,
    alternates: { canonical: url },
    // Bara paren i INDEXERADE_PAR — de kuraterade — ber vi Google
    // indexera. Övriga, som alport mot alport, svarar för besökaren som
    // valt dem i väljaren och behåller sina länkar (follow), men ska inte
    // tävla i sökresultat vi inte kan vinna.
    robots: par.indexerat ? undefined : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Alpkoll',
      type: 'article',
      locale: 'sv_SE',
      images: a.image_url ? [{ url: a.image_url, width: 1200, height: 630, alt: a.name }] : ['/og-image.png'],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  }
}

/**
 * Värdet att märka ut, eller null.
 *
 * Null när fältet saknar riktning — mer blå pist är en fördel för
 * nybörjaren och en nackdel för den som vill ha brant — och null när
 * orterna står lika, eftersom två markerade rutor inte utser någon.
 */
function bastaVardet(falt, orter, kurser) {
  if (!falt.riktning) return null

  const varden = orter.map((ort) => falt.varde(ort, kurser))
  if (varden.some((v) => !Number.isFinite(v))) return null

  const basta = falt.riktning === 'hog' ? Math.max(...varden) : Math.min(...varden)
  if (varden.every((v) => v === basta)) return null
  if (falt.arPris && !prisSkiljer(orter, varden)) return null

  return basta
}

const ACCENT = '#D4A574'

const kort = {
  background: '#1c1a17',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: 10,
}

const rubrik = {
  fontFamily: 'var(--font-heading)',
  fontSize: 22,
  color: '#f0ece4',
  letterSpacing: '0.04em',
  marginBottom: 16,
}

const etikett = {
  fontFamily: 'var(--font-body)',
  fontSize: 10,
  color: 'rgba(255,255,255,0.5)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
}

const brodtext = {
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  color: 'rgba(255,255,255,0.5)',
  lineHeight: 1.7,
  margin: 0,
}

/**
 * Ett pris i två delar, eller vilket annat fältvärde som helst.
 *
 * `visa` returnerar { kr, ursprung } för prisfälten och en sträng för
 * resten, så renderingen skiljer på dem här i stället för att varje
 * anropsställe ska behöva veta vilket fält som är ett pris.
 *
 * `staplat` lägger originalvalutan under kronbeloppet i stället för inom
 * parentes efter. Under de stora talen blir en parentes trång och drar
 * blicken fel; i en tabellrad är det tvärtom parentesen som håller ihop.
 */
function Falt({ varde, staplat = false, blek = 'rgba(255,255,255,0.3)' }) {
  if (!varde) return '—'
  if (typeof varde === 'string') return varde
  if (!varde.ursprung) return varde.kr

  if (staplat) {
    return (
      <>
        {varde.kr}
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 400, color: blek, marginTop: 3, letterSpacing: 0 }}>
          {varde.ursprung}
        </div>
      </>
    )
  }

  return (
    <>
      {varde.kr}{' '}
      <span style={{ color: blek, fontWeight: 400 }}>({varde.ursprung})</span>
    </>
  )
}

/** Ortbilden. Hotlänkade bilder optimeras inte — se lib/images.js. */
function Ortbild({ ort }) {
  const url = ort.image_url
    || 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1200'

  return farOptimeras(url) ? (
    <Image src={url} alt={ort.name} fill priority sizes="50vw" style={{ objectFit: 'cover' }} />
  ) : (
    <img src={url} alt={ort.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  )
}

export default async function JamforPage({ params }) {
  const parSlug = (await params).par
  const par = await hamtaPar(parSlug)

  if (!par) notFound()

  // are-vs-solden och solden-vs-are är samma jämförelse. Den omvända
  // ordningen får en permanent vidarebefordran i stället för en egen sida
  // med identiskt innehåll — annars hade Google fått välja vilken av två
  // adresser som räknas.
  if (!par.kanonisk) permanentRedirect(`/jamfor/${par.kanoniskSlug}`)

  const [kurser, allaOrter] = await Promise.all([hamtaKurser(), getResorts()])

  const orter = par.orter
  const [a, b] = orter

  // Fler par för var och en av orterna. Sidan slutade förut i "Välj två
  // andra orter" — en återvändsgränd för den som kom från Google, och
  // ingen internlänk till de 83 paren som släpptes fram i november 2026.
  // Par av samma slag som det här kommer först: på Sälen mot Trysil vill
  // läsaren se fler nordiska orter, på Åre mot Sölden fler alporter.
  const namn = new Map(allaOrter.map((r) => [r.slug, r]))
  const flerPar = orter.map((ort, i) => {
    const andra = orter[1 - i]
    const lika = (slug) => arNordisk(namn.get(slug)) === arNordisk(andra)
    const par_ = parFor(ort.slug, [...namn.keys()])
      .filter((p) => p !== par.kanoniskSlug)
      .map((p) => ({ adress: p, mot: motparten(p, ort.slug) }))
      .filter((p) => namn.has(p.mot))
      // Inom samma slag går de utvalda paren först — de mest sökta, som
      // Åre mot Sälen. Bara bokstavsordning lade Åre sist, och med fyra
      // platser föll paret bort på Sälen mot Trysil.
      .sort((x, y) =>
        (lika(y.mot) - lika(x.mot))
        || (LANKADE_PAR.includes(y.adress) - LANKADE_PAR.includes(x.adress))
        || namn.get(x.mot).name.localeCompare(namn.get(y.mot).name, 'sv'))
      .slice(0, 4)
    return { ort, par: par_ }
  }).filter((o) => o.par.length)

  // Tre meningar, inte alla. Resten av skillnaderna syns i talen ovanför
  // dem; en punktlista som upprepar tabellen är brus.
  const ingress = jamforelseMeningar(a, b, kurser).slice(0, 3).join(' ')

  // Det korta svaret, se kortSvar i lib/jamfor.js. Samma text går till
  // FAQPage nedan, så att det maskinläsbara svaret är det som syns.
  const svar = kortSvar(a, b, kurser)
  const svarLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [{
      '@type': 'Question',
      name: `${a.name} eller ${b.name}?`,
      acceptedAnswer: { '@type': 'Answer', text: svar.text },
    }],
  }

  // Priset visas när båda orterna har ett belagt pris.
  const medPris = orter.every(harPris)
  const huvudpunkter = HUVUDPUNKTER.filter((punkt) => medPris || !punkt.kraverBada)
  const omraknas = orter.some((ort) => (ort.lift_pass_currency || 'EUR') !== 'SEK')
  const pristyper = orter.map(pristyp)
  // Priset i förväg på nätet, där orten säljer så och det går att köpa än.
  const iForvag = orter
    .map((ort) => ({ ort, f: medPris ? forkop(ort) : null }))
    .filter((x) => x.f)
    .map(({ ort, f }) => `${pris(f.vecka, ort.lift_pass_currency || 'EUR', kurser)?.kr} i ${ort.name}`)

  // Orter som är billigare på nätet utan att vi har beloppet. Utan dem såg
  // Levi billigare ut än Ruka, fast båda sänker priset på nätet.
  const utanBelopp = medPris ? orter.filter((ort) => BILLIGARE_PA_NATET.has(ort.slug)).map((ort) => ort.name) : []

  const korsPar = arNordisk(a) !== arNordisk(b)

  // Orterna som har en Booking-sökning. Hemavan saknar boenden där och
  // får ingen knapp — se BOOKING_SOK i lib/booking.js.
  const medBoende = orter
    .map((ort) => ({ ort, destination: bookingSok(ort) }))
    .filter((o) => o.destination)

  // "Sverige" över båda bilderna säger ingenting när paret är Åre mot
  // Sälen. Landskapet skiljer dem åt; landet gör det bara när de ligger i
  // olika länder.
  const overskrift = (ort) =>
    a.country === b.country ? region(ort.region) : land(ort.country)

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(svarLd) }}
      />

      <style>{`
        .jamfor-svar { display: grid; grid-template-columns: 1fr 1fr; }
        .jamfor-svar > div + div { border-left: 1px solid rgba(255,255,255,0.07); }
        .jamfor-hjalte {
          display: grid;
          grid-template-columns: 1fr 1fr;
          height: 46vh;
          min-height: 300px;
        }
        .jamfor-tva { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .jamfor-rad {
          display: grid;
          grid-template-columns: 1fr 150px 1fr;
          align-items: center;
          gap: 10px;
          padding: 15px 20px;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .jamfor-rad:last-child { border-bottom: none; }
        .jamfor-tabell { width: 100%; border-collapse: collapse; }
        .jamfor-tabell td, .jamfor-tabell th {
          text-align: left;
          padding: 10px 16px;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .jamfor-detaljer summary {
          cursor: pointer;
          list-style: none;
          padding: 15px 20px;
          font-family: var(--font-body);
          font-size: 13px;
          font-weight: 500;
          color: ${ACCENT};
          letter-spacing: 0.04em;
        }
        .jamfor-detaljer summary::-webkit-details-marker { display: none; }
        .jamfor-detaljer[open] summary { border-bottom: 1px solid rgba(255,255,255,0.06); }
        @media (max-width: 640px) {
          .jamfor-hjalte { height: 34vh; min-height: 200px; }
          .jamfor-tva { grid-template-columns: 1fr; }
          .jamfor-svar { grid-template-columns: 1fr; }
          .jamfor-svar > div + div { border-left: none; border-top: 1px solid rgba(255,255,255,0.07); }
          .jamfor-rad { grid-template-columns: 1fr 96px 1fr; padding: 13px 12px; gap: 6px; }
          .jamfor-tabell td, .jamfor-tabell th { padding: 9px 12px; }
        }
      `}</style>

      <SiteHeader />

      {/* ── Hjälten ──
          Två orter, två bilder. Sidan ska säga vad den handlar om innan
          man läst ett ord. */}
      <div className="jamfor-hjalte">
        {orter.map((ort) => (
          <div key={ort.slug} style={{ position: 'relative', overflow: 'hidden' }}>
            <Ortbild ort={ort} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(18,17,16,0.45) 0%, rgba(18,17,16,0.15) 40%, rgba(18,17,16,0.95) 100%)' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 clamp(14px, 3vw, 32px) 22px' }}>
              <p style={{ ...etikett, color: ACCENT, letterSpacing: '0.16em', marginBottom: 6 }}>{overskrift(ort)}</p>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(26px, 5vw, 52px)', fontWeight: 400, lineHeight: 1, color: '#f0ece4', letterSpacing: '0.02em', margin: 0 }}>{ort.name}</h2>
            </div>
          </div>
        ))}
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '44px clamp(20px, 4vw, 40px) 110px' }}>

        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(26px, 4.5vw, 40px)', fontWeight: 400, lineHeight: 1.1, color: '#f0ece4', letterSpacing: '0.02em', margin: 0 }}>
          {a.name} eller {b.name}?
        </h1>
        <KortSvar svar={svar} orter={orter} />

        {ingress && <p style={{ ...brodtext, fontSize: 14.5, marginTop: 22 }}>{ingress}</p>}

        {/* ── Huvudtalen ──
            Några få tal, inte arton. Valda för att de avgör valet och för att
            de går att lita på — se HUVUDPUNKTER i lib/jamfor.js. */}
        <section style={{ marginTop: 40 }}>
          <div style={kort}>
            {huvudpunkter.map((punkt) => {
              const basta = bastaVardet(punkt, orter, kurser)
              return (
                <div key={punkt.etikett} className="jamfor-rad">
                  {orter.map((ort, i) => (
                    <div key={ort.slug} style={{ order: i === 0 ? 0 : 2, textAlign: i === 0 ? 'right' : 'left' }}>
                      <div style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: 'clamp(19px, 3.4vw, 27px)',
                        lineHeight: 1.1,
                        color: basta !== null && punkt.varde(ort, kurser) === basta ? ACCENT : 'rgba(255,255,255,0.55)',
                      }}><Falt varde={punkt.visa(ort, kurser)} staplat /></div>
                    </div>
                  ))}
                  <div style={{ order: 1, textAlign: 'center' }}>
                    <div style={{ ...etikett, lineHeight: 1.35 }}>{punkt.etikett}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 9.5, color: 'rgba(255,255,255,0.46)', marginTop: 2 }}>{punkt.enhet}</div>
                  </div>
                </div>
              )
            })}
          </div>
          {medPris && (
            <p style={{ ...brodtext, fontSize: 11.5, marginTop: 10, color: 'rgba(255,255,255,0.54)' }}>
              Priset gäller en vuxen, vecka 9 2027.{' '}
              {pristyper.every((t) => t === PRISTYP_NATET)
                ? 'Båda är orternas pris på nätet.'
                : pristyper.includes(PRISTYP_NATET)
                  ? `${orter.map((ort, i) => `${i ? 'för' : 'För'} ${ort.name} visas ${pristyper[i] === PRISTYP_NATET ? 'priset på nätet' : 'det ordinarie priset'}`).join(', ').replace(/(, för .*) visas/, '$1')}.`
                  : 'Båda är ordinarie pris.'}
              {iForvag.length > 0 && ` Köper du på nätet i förväg kostar det ${iForvag.join(' och ')}.`}
              {utanBelopp.length > 0 && ` ${iForvag.length ? 'Även i' : 'I'} ${utanBelopp.join(' och ')} är det billigare på nätet, men det beloppet har vi inte.`}
              {omraknas && (
                <>
                  {' '}Belopp med ca är omräknade{' '}
                  {kurser.farsk
                    ? <>med Europeiska centralbankens kurs den {skrivDatum(kurser.datum)}</>
                    : <>med en sparad kurs, eftersom centralbankens inte gick att nå</>}
                  .
                </>
              )}
              {' '}Andra veckor står i{' '}
              <Link href="/liftkortspriser" style={{ color: ACCENT, textDecoration: 'none' }}>prislistan</Link>.
            </p>
          )}
        </section>

        {/* ── Vem orten passar ── */}
        <section style={{ marginTop: 48 }}>
          <h2 style={rubrik}>Vem orten passar</h2>
          <div style={{ ...kort, padding: '6px 20px 18px' }}>
            {PASSAR.map((rad) => (
              <div key={rad.etikett} style={{ marginTop: 16 }}>
                <div style={{ ...etikett, marginBottom: 8 }}>{rad.etikett}</div>
                {orter.map((ort) => {
                  const varde = ort[rad.falt]
                  const vinner = varde > orter.find((o) => o !== ort)?.[rad.falt]
                  return (
                    <div key={ort.slug} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'rgba(255,255,255,0.61)', minWidth: 84, flexShrink: 0 }}>{ort.name}</span>
                      <div style={{ flex: 1, height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 3, width: `${(varde || 0) * 10}%`, background: vinner ? ACCENT : 'rgba(255,255,255,0.22)' }} />
                      </div>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 500, color: vinner ? ACCENT : 'rgba(255,255,255,0.46)', minWidth: 16, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{varde ?? '—'}</span>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <p style={{ ...brodtext, fontSize: 11.5, marginTop: 10, color: 'rgba(255,255,255,0.54)' }}>
            De fyra är redaktionella omdömen på en skala 1–10, inte mätvärden.
            Vad varje steg betyder står i poängskalan.
          </p>
        </section>

        {/* ── Resan ──
            Pist och liftar kan läsaren hitta var som helst; hur orten nås
            härifrån står ingen annanstans. */}
        <section style={{ marginTop: 48 }}>
          <h2 style={rubrik}>Resan från Sverige</h2>
          <div className="jamfor-tva">
            {orter.map((ort) => {
              // Bilresan stod förut bara i transport_info, som handskriven
              // tid. Den räknas nu fram — se bilMening i lib/restider.js.
              const bil = bilMening(ort.slug, arNordisk(ort) ? undefined : ['Malmo'])
              const linjer = linjerFor(ort.slug)
              return (
              <div key={ort.slug} style={{ ...kort, padding: '16px 18px' }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, color: '#f0ece4', letterSpacing: '0.03em', marginBottom: 12 }}>{ort.name}</div>
                <div style={{ display: 'flex', gap: 20, marginBottom: bil || ort.transport_info || linjer.length ? 12 : 0 }}>
                  <div>
                    <div style={{ ...etikett, marginBottom: 4 }}>Flyg till</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 500, color: '#f0ece4' }}>{ort.nearest_airport || '—'}</div>
                  </div>
                  <div>
                    <div style={{ ...etikett, marginBottom: 4 }}>Sista biten</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 500, color: '#f0ece4' }}>{restid(ort)}</div>
                  </div>
                </div>
                {bil && <p style={{ ...brodtext, fontSize: 12 }}>{bil}</p>}
                {ort.transport_info && <p style={{ ...brodtext, fontSize: 12, marginTop: bil ? 8 : 0 }}>{ort.transport_info}</p>}
                {/* Tågen till Åre och Sälen, ur samma data som ortsidan. Åres
                    nattåg stod förut bara i transport_info — se migration 027. */}
                {linjer.map((linje) => (
                  <p key={linje.id} style={{ ...brodtext, fontSize: 12, marginTop: 8 }}>{linjeMeningar(linje).join(' ')}</p>
                ))}
              </div>
              )
            })}
          </div>

          {korsPar && (
            <p style={{ ...brodtext, fontSize: 11.5, marginTop: 10, color: 'rgba(255,255,255,0.54)' }}>
              Sista biten mäter bara sträckan från flygplatsen och går inte att
              ställa mot varandra över gränsen mellan Norden och Alperna — den
              nordiska orten nås ofta med bil eller nattåg utan att man flyger
              alls. Läs styckena, inte klockslagen.
            </p>
          )}
        </section>

        {/* ── Boende ──
            Här har läsaren jämfört resan och valt. Knapparna stod förut
            bara på ortsidorna, så den som bestämt sig fick klicka sig vidare
            en gång till innan boendet syntes. En gemensam märkning ovanför
            båda knapparna, eftersom de står i samma ruta. */}
        {medBoende.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 style={rubrik}>Boende i {medBoende.map((o) => o.ort.name).join(' och ')}</h2>
            <Annonsmarkning kompakt style={{ marginBottom: 10 }} />
            <div className="jamfor-tva" style={{ rowGap: 24 }}>
              {medBoende.map(({ ort, destination }) => (
                <div key={ort.slug}>
                <Partnerlank
                  sid={`jamfor-boende-${ort.slug}`}
                  sok={{ destination }}
                  markning={null}
                  style={{ display: 'block', background: BOOKING_BLA, borderRadius: 10, padding: '16px 18px', textDecoration: 'none' }}
                >
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, color: '#fff', letterSpacing: '0.03em', marginBottom: 3 }}>{ort.name}</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'rgba(255,255,255,0.72)' }}>Sök boende på Booking.com →</div>
                </Partnerlank>
                <Veckolankar slug={ort.slug} namn={ort.name} destination={destination} sid="jamfor-boende" />
                </div>
              ))}
            </div>
            {/* Orter med en sida om var man ska bo, se lib/varbo.js. */}
            {medBoende.some(({ ort }) => VAR_BO[ort.slug]) && (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'rgba(255,255,255,0.55)', margin: '12px 0 0' }}>
                Vilket område?{' '}
                {medBoende.filter(({ ort }) => VAR_BO[ort.slug]).map(({ ort }, i) => (
                  <span key={ort.slug}>
                    {i > 0 && ' och '}
                    <Link href={VAR_BO[ort.slug].path} style={{ color: '#D4A574' }}>Var bo i {ort.name}</Link>
                  </span>
                ))}
                .
              </p>
            )}
          </section>
        )}

        {/* ── Alla siffror ──
            Hopfälld. Den är för den som vill kontrollera, inte för den som
            ska välja. Tabellen tar N orter, inte exakt två. */}
        <section style={{ marginTop: 48 }}>
          <details className="jamfor-detaljer" style={{ ...kort }}>
            <summary>Alla siffror, fält för fält →</summary>
            <div style={{ overflowX: 'auto' }}>
              <table className="jamfor-tabell">
                <thead>
                  <tr>
                    <th style={{ ...etikett, fontWeight: 500 }}>Fält</th>
                    {orter.map((ort) => (
                      <th key={ort.slug} style={{ fontFamily: 'var(--font-heading)', fontSize: 15, color: '#f0ece4', letterSpacing: '0.04em', fontWeight: 400 }}>{ort.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {GRUPPER.map((grupp) => (
                    <Fragmentgrupp key={grupp.rubrik} grupp={grupp} orter={orter} kurser={kurser} />
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        {/* ── Fler jämförelser ── */}
        {flerPar.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 style={{ ...rubrik, marginBottom: 14 }}>Fler jämförelser</h2>
            <div className="jamfor-tva">
              {flerPar.map(({ ort, par: lista }) => (
                <div key={ort.slug} style={{ ...kort, padding: '16px 18px' }}>
                  <div style={{ ...etikett, marginBottom: 8 }}>Med {ort.name}</div>
                  {lista.map(({ adress, mot }) => (
                    <Link key={adress} href={`/jamfor/${adress}`} style={{ display: 'block', padding: '9px 0', fontFamily: 'var(--font-body)', fontSize: 14, color: '#f0ece4', textDecoration: 'none', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      {ort.name} eller {namn.get(mot).name}? <span style={{ color: ACCENT }}>→</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
            <Link href="/sportlov" style={{ ...kort, display: 'block', marginTop: 12, padding: '14px 18px', textDecoration: 'none', fontFamily: 'var(--font-body)', fontSize: 14, color: '#f0ece4' }}>
              Vilken vecka har du sportlov? <span style={{ color: ACCENT }}>Tåget och priset vecka för vecka →</span>
            </Link>
          </section>
        )}

        {/* ── Vidare ── */}
        <section style={{ marginTop: 48 }}>
          <div className="jamfor-tva">
            {orter.map((ort) => (
              <Link key={ort.slug} href={`/resort/${ort.slug}`} style={{ ...kort, padding: '16px 18px', textDecoration: 'none', display: 'block' }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, color: '#f0ece4', letterSpacing: '0.03em', marginBottom: 3 }}>{ort.name}</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'rgba(255,255,255,0.57)', marginBottom: 10 }}>{region(ort.region)} · {land(ort.country)}</div>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: ACCENT, letterSpacing: '0.04em' }}>Hela sidan om {ort.name} →</span>
              </Link>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <Link href="/jamfor" style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.61)', textDecoration: 'none', letterSpacing: '0.06em', textTransform: 'uppercase' }}>← Välj två andra orter</Link>
          </div>
        </section>

        {/* Källan står på sidan som bär siffrorna, inte bara på about.
            Stycket sade förut att även liftkortspriserna kom från
            skiresort.com, medan prisrutan längre upp på samma sida säger
            ortens egen prislista. Det senare stämmer. */}
        <p style={{ ...brodtext, fontSize: 11.5, marginTop: 44, color: 'rgba(255,255,255,0.52)' }}>
          Pist, liftar och höjder är hämtade från skiresort.com för båda
          orterna, eftersom blandade källor gör orter ojämförbara. Talen avser
          hela det sammankopplade skidområdet som liftkortet ger tillgång till,
          inte bara byns egen sektor. Liftkortspriserna kommer från varje orts
          egen prislista.{' '}
          <Link href="/sa-jamfor-vi" style={{ color: '#D4A574', textDecoration: 'none' }}>Så jämför vi</Link>
          {' beskriver vad som avgör ordningen och hur poängen sätts.'}
        </p>

      </div>

      <SiteFooter />
    </div>
  )
}

/** En rubrikrad följd av gruppens fält. */
function Fragmentgrupp({ grupp, orter, kurser }) {
  return (
    <>
      <tr>
        <td colSpan={orter.length + 1} style={{ background: 'rgba(255,255,255,0.02)' }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 600, color: ACCENT, textTransform: 'uppercase', letterSpacing: '0.12em' }}>{grupp.rubrik}</span>
        </td>
      </tr>
      {grupp.falt.map((falt) => {
        const basta = bastaVardet(falt, orter, kurser)
        return (
          <tr key={falt.etikett}>
            <td style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.61)' }}>{falt.etikett}</td>
            {orter.map((ort) => {
              const vinnare = basta !== null && falt.varde(ort, kurser) === basta
              return (
                <td key={ort.slug} style={{
                  fontFamily: 'var(--font-body)', fontSize: 13,
                  fontWeight: vinnare ? 600 : 500,
                  color: vinnare ? ACCENT : '#f0ece4',
                  fontVariantNumeric: 'tabular-nums',
                }}><Falt varde={falt.visa(ort, kurser)} blek="rgba(255,255,255,0.28)" /></td>
              )
            })}
          </tr>
        )
      })}

      {/* Ett pisttal som är hopslaget av flera områden jämförs annars rakt
          av mot ett som hänger ihop: Chamonix 170 km ser större ut än Val
          Thorens 150, fast ingen av delarna är över 56. Noten står under
          Området och inte vid varje fält, så den syns en gång. */}
      {grupp.rubrik === 'Området' && orter.map(summaMening).filter(Boolean).map((mening) => (
        <tr key={mening}>
          <td colSpan={orter.length + 1} style={{
            fontFamily: 'var(--font-body)', fontSize: 11,
            color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, paddingTop: 2,
          }}>{mening}</td>
        </tr>
      ))}
    </>
  )
}

/** Liten rund ortbild till det korta svaret. */
function Rundbild({ ort }) {
  const url = ort.image_url
  if (!url) return null
  return (
    <div style={{ position: 'relative', width: 46, height: 46, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, boxShadow: `0 0 0 2px #1c1a17, 0 0 0 3px ${ACCENT}` }}>
      {farOptimeras(url) ? (
        <Image src={url} alt="" fill sizes="46px" style={{ objectFit: 'cover' }} />
      ) : (
        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
    </div>
  )
}

/** En liten bock i accentfärgen framför varje skäl. */
function Bock() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx="8" cy="8" r="8" fill="rgba(212,165,116,0.16)" />
      <path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke={ACCENT} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Rutan "Kort svar" överst på sidan: vem som ska välja vilken ort, med
 * ett tal som bevis för varje skäl. Allt räknas fram i kortSvar.
 */
function KortSvar({ svar, orter }) {
  const skalFor = (ort) => svar.sidor.find((s) => s.ort.slug === ort.slug)?.skal || []

  return (
    <section aria-labelledby="kort-svar" style={{ marginTop: 22 }}>
      <div style={{ ...kort, border: '1px solid rgba(212,165,116,0.32)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(212,165,116,0.10), rgba(212,165,116,0) 70%)' }}>
          <h2 id="kort-svar" style={{ ...etikett, fontSize: 11, fontWeight: 600, color: ACCENT, letterSpacing: '0.16em', margin: 0 }}>Kort svar</h2>
        </div>

        {svar.reserv ? (
          <p style={{ ...brodtext, fontSize: 14.5, color: '#f0ece4', padding: '18px 20px' }}>{svar.reserv}</p>
        ) : (
          <div className="jamfor-svar">
            {orter.map((ort) => {
              const skal = skalFor(ort)
              return (
                <div key={ort.slug} style={{ padding: '18px 20px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <Rundbild ort={ort} />
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(22px, 3.4vw, 27px)', lineHeight: 1.05, color: '#f0ece4', letterSpacing: '0.02em' }}>
                      {skal.length
                        ? <>Välj <span style={{ color: ACCENT }}>{ort.name}</span> om du</>
                        : <span style={{ color: ACCENT }}>{ort.name}</span>}
                    </div>
                  </div>
                  {skal.length ? (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                      {skal.map((s) => (
                        <li key={s.text} style={{ display: 'flex', gap: 10 }}>
                          <Bock />
                          <div>
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: '#f0ece4', lineHeight: 1.3 }}>{s.text}</div>
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'rgba(255,255,255,0.68)', marginTop: 2, lineHeight: 1.45 }}>{s.bevis}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ ...brodtext, fontSize: 13 }}>
                      Inget av talen här skiljer sig tydligt till {genitiv(ort.name)} fördel. Jämför resan och boendet längre ner.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {svar.lika.length > 0 && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)', fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.66)', lineHeight: 1.55 }}>
            <span style={{ color: ACCENT, fontWeight: 600, marginRight: 6 }}>Lika:</span>
            {svar.lika.join(' · ')}
          </div>
        )}
      </div>
      <p style={{ ...brodtext, fontSize: 11.5, marginTop: 10, color: 'rgba(255,255,255,0.54)' }}>
        Pist och fallhöjd kommer från skiresort.com och bilresan är räknad
        på samma sätt för alla orter. Betygen 1–10 är Alpkolls omdömen,
        satta mot en fast skala med källor.{' '}
        <Link href="/sa-jamfor-vi" style={{ color: ACCENT, textDecoration: 'none' }}>Så jämför vi</Link>
      </p>
    </section>
  )
}
