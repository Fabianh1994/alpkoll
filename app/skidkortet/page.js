import Link from 'next/link'
import SiteHeader from '../SiteHeader'
import SiteFooter from '../SiteFooter'
import Vantelista from './Vantelista'
import { SITE_URL } from '../../lib/lang'

// Väntelistan för Skidkortet, Fabians medlemskap med rabatt runt
// skidresan. Knapparna på skidkortet.se och i reseplaneraren leder hit.
//
// ?typ=utfor, ?typ=langd eller ?typ=bada väljer i förväg vad läsaren åker, och
// ?kalla=<namn> säger var anmälan kom ifrån (sparas med anmälan, se
// app/api/vantelista/route.js). Allt annat ignoreras.
//
// Sidan indexeras inte: skidkortet.se är sidan som ska hittas på
// "skidkortet", och den här är bara formuläret.

export const metadata = {
  title: 'Skidkortet: skriv upp dig på väntelistan | Alpkoll',
  description:
    'Skidkortet blir ett medlemskap med rabatt runt skidresan, för dig som åker utför eller längd. ' +
    'Gratis att skriva upp sig, medlemskapet blir runt 249 kr per år.',
  alternates: { canonical: `${SITE_URL}/skidkortet` },
  robots: { index: false, follow: true },
}

const ACCENT = '#D4A574'
const etikett = {
  fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 500,
  color: ACCENT, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 14px',
}
const brodtext = {
  fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.75,
  color: 'rgba(255,255,255,0.62)', margin: '0 0 16px',
}
const liten = {
  fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.7,
  color: 'rgba(255,255,255,0.55)', margin: 0,
}

const TYPER = ['utfor', 'langd', 'bada']
const KALLA = /^[a-z0-9-]{1,40}$/

export default async function SkidkortetSida({ searchParams }) {
  const p = (await searchParams) || {}
  const typ = TYPER.includes(p.typ) ? p.typ : null
  const kalla = typeof p.kalla === 'string' && KALLA.test(p.kalla) ? p.kalla : 'alpkoll'

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <SiteHeader />

      <main style={{ padding: '120px clamp(20px, 4vw, 64px) 100px', maxWidth: 680, margin: '0 auto' }}>
        <p style={etikett}>Skidkortet</p>
        <h1 style={{
          fontFamily: 'var(--font-heading)', fontSize: 'clamp(34px, 6vw, 52px)', fontWeight: 400,
          letterSpacing: '0.03em', lineHeight: 1.05, margin: '0 0 22px',
        }}>
          Skriv upp dig på väntelistan
        </h1>

        <p style={brodtext}>
          Skidkortet är inget liftkort. Det blir ett medlemskap för dig som åker utför
          eller längd, och målet är rabatt hos skidhyror, sportbutiker, stuguthyrare och
          guider. Inga företag är med än: vi pratar just nu med de första, och målet är
          att medlemskapet startar säsongen 2027/28. Skidkortet drivs av Fabian
          Henningsson, som också driver Alpkoll.
        </p>
        <p style={{ ...brodtext, color: '#f0ece4', margin: '0 0 32px' }}>
          Gratis att skriva upp sig, medlemskapet blir runt 249 kr per år. Du binder dig
          inte till något.
        </p>

        <Vantelista typ={typ} kalla={kalla} />

        <section style={{ marginTop: 48, display: 'grid', gap: 10 }}>
          <p style={liten}>
            De som står på listan får veta först vilka företag som är med och vad
            rabatterna blir.
          </p>
          <p style={liten}>
            Mer om vad du får:{' '}
            <a href="https://skidkortet.se" style={{ color: ACCENT, textDecoration: 'none' }}>skidkortet.se ›</a>
          </p>
          <p style={liten}>
            Så hanterar vi din e-post:{' '}
            <Link href="/privacy#vantelistan" style={{ color: ACCENT, textDecoration: 'none' }}>Integritetspolicy ›</Link>
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
