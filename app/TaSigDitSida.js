// Ramen för guiderna /ta-sig-till-<ort>: rubrik, metadata och korten.
// En ny ort får en post i lib/tasigdit.js och en mapp app/ta-sig-till-<ort>/
// med två rader, som /var-bo-i-<ort>.

import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import TaSigDit from './TaSigDit'
import { taSigDit } from '../lib/tasigdit'
import { SITE_URL } from '../lib/lang'

export function taSigDitMetadata(slug) {
  const d = taSigDit(slug)
  if (!d) return {}
  const adress = `${SITE_URL}${d.path}`
  // Titeln följer det folk söker på: buss till Sälen, tåg och nattåg till Åre.
  const titel = d.titel || `Buss, tåg och flyg till ${d.namn} från Stockholm, Göteborg, Malmö`
  const beskrivning = `Så tar du dig till ${d.namn}: restid, pris och vilka dagar det går med ${d.vagar || 'bil, buss, tåg och flyg'} från Stockholm, Göteborg och Malmö.`
  return {
    title: titel,
    description: beskrivning,
    alternates: { canonical: adress },
    openGraph: { title: titel, description: beskrivning, url: adress, siteName: 'Alpkoll', type: 'article', locale: 'sv_SE', images: ['/og-image.png'] },
  }
}

export default function TaSigDitSida({ slug }) {
  const d = taSigDit(slug)
  if (!d) notFound()
  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />
      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '104px clamp(16px, 4vw, 32px) 90px' }}>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.5)', margin: '0 0 10px' }}>
          <Link href={`/resort/${slug}`} style={{ color: '#D4A574', textDecoration: 'none' }}>{d.namn}</Link> · Resan dit
        </p>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(38px, 6vw, 64px)', letterSpacing: '0.03em', lineHeight: 1, margin: '0 0 22px' }}>
          Så tar du dig till {d.namn}
        </h1>
        <TaSigDit data={d} namn={d.namn} slug={slug} varBo={d.varBo} />
      </main>
      <SiteFooter />
    </div>
  )
}
