import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from '../../SiteHeader'
import SiteFooter from '../../SiteFooter'
import Reseplanerare from '../Reseplanerare'
import { getResort, getResortSlugs } from '../../../lib/resorts'
import { bookingSok } from '../../../lib/booking'
import { SITE_URL } from '../../../lib/lang'
import { hamtaKurser } from '../../../lib/valuta'
import { harPris, VERIFIERADE } from '../../../lib/liftkortspriser'
import { kronorTal } from '../../../lib/pris'
import { getOrtbilder } from '../../../lib/ortbilder'
import { kreditering } from '../../../lib/kreditering'
import { farOptimeras } from '../../../lib/images'
import { taSigDit } from '../../../lib/tasigdit'
import TaSigDit from './TaSigDit'

// Resan dörr till dörr till en ort: din adress in, bil, tåg och flyg ut,
// ritat på kartan längs de riktiga vägarna. Planeraren själv är en
// klientkomponent; sidan ger den orten och resten av ramen.

export const revalidate = 3600

export async function generateStaticParams() {
  const slugs = await getResortSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const r = await getResort(slug)
  if (!r) return {}
  const adress = `${SITE_URL}/resa/${slug}`
  const svar = taSigDit(slug)
  // Med ett handskrivet svar överst heter sidan som folk söker: "buss till
  // sälen", "flyg till sälen", "stockholm sälen" (lib/tasigdit.js).
  const titel = svar
    ? `Ta sig till ${r.name}: bil, buss, tåg och flyg från Stockholm, Göteborg och Malmö | Alpkoll`
    : `Resan till ${r.name} dörr till dörr: bil, tåg och flyg | Alpkoll`
  const beskrivning = svar
    ? `Restid, pris och vilka dagar det går till ${r.name} med bil, buss, tåg och flyg från Stockholm, Göteborg och Malmö. Räkna sedan resan från din egen adress.`
    : `Skriv din adress och se hela resan till ${r.name} på kartan: bilvägen med pauser, tåg och buss med byten, och flyg med vägen till flygplatsen och transfern.`
  return {
    title: titel,
    description: beskrivning,
    alternates: { canonical: adress },
    openGraph: { title: titel, description: beskrivning, url: adress, siteName: 'Alpkoll', type: 'website', locale: 'sv_SE', images: ['/og-image.png'] },
  }
}

export default async function ResaSida({ params }) {
  const { slug } = await params
  const r = await getResort(slug)
  if (!r || r.latitude == null || r.longitude == null) notFound()

  const ort = {
    slug: r.slug,
    namn: r.name,
    lat: Number(r.latitude),
    lng: Number(r.longitude),
    portkod: r.nearest_airport_code || null,
    land: r.country || null,
  }
  const boende = bookingSok(r)
  // Ortens hjältebild överst i svaret, bara när den har licens och fotograf
  // (samma villkor som på ortsidan) och får optimeras av next/image.
  const bilder = await getOrtbilder(r.slug)
  const hjalte = bilder[0]?.position === 0 && bilder[0].url === r.image_url ? bilder[0] : null
  const kredit = hjalte ? kreditering(hjalte) : null
  if (hjalte && kredit && farOptimeras(hjalte.url)) ort.bild = { url: hjalte.url, alt: hjalte.alt || r.name, kredit, kalla: hjalte.source_page || null }
  const svar = taSigDit(r.slug)
  const kurser = await hamtaKurser()
  // Veckokortet, bara där vi kan stå för priset (lib/liftkortspriser.js).
  const veckokort = harPris(r) ? kronorTal(r.lift_pass_week_eur, r.lift_pass_currency || 'EUR', kurser) : null
  if (veckokort) ort.liftkort = { kr: veckokort, sasong: VERIFIERADE[r.slug].sasong }

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />
      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '104px clamp(16px, 4vw, 32px) 90px' }}>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.5)', margin: '0 0 10px' }}>
          <Link href={`/resort/${r.slug}`} style={{ color: '#D4A574', textDecoration: 'none' }}>{r.name}</Link> · Resan dit
        </p>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(38px, 6vw, 64px)', letterSpacing: '0.03em', lineHeight: 1, margin: '0 0 12px' }}>
          {svar ? `Så tar du dig till ${r.name}` : `Resan till ${r.name}`}
        </h1>
        {svar ? (
          <TaSigDit data={svar} namn={r.name} variant={process.env.TASIG_VARIANT || 'A'} />
        ) : null}
        <div id="planera" style={{ scrollMarginTop: 90 }}>
          {svar && (
            <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(26px, 3.6vw, 34px)', letterSpacing: '0.03em', margin: '0 0 8px' }}>
              Räkna från din adress
            </h2>
          )}
          <p className="resa-ingress" style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(15px, 2vw, 17px)', lineHeight: 1.65, color: 'rgba(240,236,228,0.68)', maxWidth: 640, margin: '0 0 26px' }}>
          Skriv var du bor, så visas resan dörr till dörr med bil, tåg och flyg, sida vid sida och ritad på kartan.
        </p>

          <Reseplanerare ort={ort} kurser={kurser} boende={boende} />
        </div>


        <p style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, lineHeight: 1.7, color: 'rgba(240,236,228,0.55)', margin: '28px 0 0', maxWidth: 760 }}>
          Vägar, tåg och bussar: Google Maps. Flyg: Ignav (live) och Aviasales via Travelpayouts.
          {' '}<Link href={`/resort/${r.slug}`} style={{ color: 'rgba(240,236,228,0.6)' }}>Mer om {r.name}</Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
