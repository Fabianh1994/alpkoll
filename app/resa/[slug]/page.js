import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from '../../SiteHeader'
import SiteFooter from '../../SiteFooter'
import Reseplanerare from '../Reseplanerare'
import { getResort, getResortSlugs } from '../../../lib/resorts'
import { bookingSok } from '../../../lib/booking'
import { SITE_URL } from '../../../lib/lang'
import { hamtaKurser } from '../../../lib/valuta'
import { aldersRegler, harPris, VERIFIERADE } from '../../../lib/liftkortspriser'
import { kronorTal } from '../../../lib/pris'
import { getOrtbilder } from '../../../lib/ortbilder'
import { kreditering } from '../../../lib/kreditering'
import { farOptimeras } from '../../../lib/images'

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
  const titel = `Resan till ${r.name} dörr till dörr: bil, tåg och flyg | Alpkoll`
  const beskrivning = `Skriv din adress och se hela resan till ${r.name} på kartan: bilvägen med pauser, tåg och buss med byten, och flyg med vägen till flygplatsen och transfern.`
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
  const kurser = await hamtaKurser()
  // Veckokortet, bara där vi kan stå för priset (lib/liftkortspriser.js).
  const veckokort = harPris(r) ? kronorTal(r.lift_pass_week_eur, r.lift_pass_currency || 'EUR', kurser) : null
  if (veckokort) ort.liftkort = { kr: veckokort, sasong: VERIFIERADE[r.slug].sasong }
  // Barn- och seniorpris som på ortsidan (ALDERSPRIS först).
  if (veckokort) ort.alder = aldersRegler(r)

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />
      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '104px clamp(16px, 4vw, 32px) 90px' }}>
        <p className="resa-overrad" style={{ fontFamily: 'var(--font-body)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.5)', margin: '0 0 10px' }}>
          <Link href={`/resort/${r.slug}`} style={{ color: '#D4A574', textDecoration: 'none' }}>{r.name}</Link> · Resan dit
        </p>
        <h1 className="resa-rubrik" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(38px, 6vw, 64px)', letterSpacing: '0.03em', lineHeight: 1, margin: '0 0 12px' }}>
          Resan till {r.name}
        </h1>
        <p className="resa-ingress" style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(15px, 2vw, 17px)', lineHeight: 1.65, color: 'rgba(240,236,228,0.68)', maxWidth: 640, margin: '0 0 26px' }}>
          Skriv var du bor, så visas resan dörr till dörr med bil, tåg och flyg, sida vid sida och ritad på kartan.
        </p>

        <Reseplanerare ort={ort} kurser={kurser} boende={boende} helsida />


        <p style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, lineHeight: 1.7, color: 'rgba(240,236,228,0.55)', margin: '28px 0 0', maxWidth: 760 }}>
          Vägar, tåg och bussar: Google Maps. Flyg: Ignav (live) och Aviasales via Travelpayouts.
          {' '}<Link href={`/resort/${r.slug}`} style={{ color: 'rgba(240,236,228,0.6)' }}>Mer om {r.name}</Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
