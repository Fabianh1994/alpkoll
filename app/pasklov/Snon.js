import Link from 'next/link'
import { land } from '../../lib/countries'
import { manad } from '../../lib/months'
import { arNordisk } from '../../lib/jamfor'
import { SASONGEN, sasongenFor } from '../../lib/sasongen'
import { PASKLOV_SLUT } from '../../lib/pasklov'
import { ACCENT, BOENDE_ORTER, brod, etikett, rubrik } from '../sportlov/Veckan'

// "Var finns snön i påsk?" — samma avsnitt på /pasklov och på varje
// /pasklov/<kommun>, så att de två inte kan säga olika saker.
//
// Granskningen 22 november 2026 fann att en lista med över trettio rader
// inte hjälper någon att välja. Nu visas de sex snösäkraste i Norden och i
// Alperna, och resten ligger i en <details> som finns i första HTML-svaret.

// Alporterna listan tar med: högsta betyget för snösäkerhet. Alla
// publicerade orter har säsong in i april enligt databasen, så säsongen
// skiljer dem inte åt. Snösäkerheten gör det. Grandvalira i Andorra
// faller bort på samma gräns.
const ALP_GRANS = 9

// Hur många rader som syns innan "Visa alla".
const SYNLIGA = 6

/** 1450 -> "1 450", utan att hänga på serverns språkdata. */
const tal = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

/**
 * " · 1 125–1 450 m": dalen och toppen. Dalen står med eftersom det är där
 * snön tar slut först i påsk, och det är den siffran läsaren behöver.
 */
function hojd(o) {
  const topp = Number.isFinite(o.altitude_top) ? o.altitude_top : null
  const dal = Number.isFinite(o.altitude_base) ? o.altitude_base : null
  if (topp && dal) return ` · ${tal(dal)}–${tal(topp)} m`
  if (topp) return ` · toppen ${tal(topp)} m`
  return ''
}

const ordning = (a, b) =>
  (b.snow_guarantee_score || 0) - (a.snow_guarantee_score || 0) || (b.altitude_top || 0) - (a.altitude_top || 0)

/**
 * Ortens sista dag ur lib/sasongen.js, samma ord som på ortsidan: "öppet
 * till 2 maj". Databasen har bara stängningsmånaden, och den visas för de
 * orter vars datum vi inte har läst. Påsklovet vecka 13 slutar 4 april, så
 * en ort som stänger "i april" kan ha stängt innan lovet är slut.
 */
function stanger(o) {
  const sasong = sasongenFor(o.slug)
  if (sasong?.harOppnat && sasong.kort) {
    // "Öppet till" mitt i raden får liten bokstav, "Åre by öppet" behåller sin.
    return ` · ${sasong.kort.replace(/^(Öppet|Säsongen)/, (ord) => ord.toLowerCase())}`
  }
  // Datumet är känt men har passerat.
  if (SASONGEN[o.slug]?.stanger && !sasong) return ' · säsongen är slut'
  return o.season_end_month ? ` · stänger i ${manad(o.season_end_month)}` : ''
}

/**
 * "Åre by öppet till 2 maj", "Trysil öppet till 18 april" för de fyra orter
 * som också har boendeknappar. Google-texten på kommunsidorna använder samma
 * rader, och i listan nedanför ligger Sälen och Trysil bakom "Visa orter till".
 */
export const sistaDagar = () =>
  BOENDE_ORTER.flatMap((ort) => {
    const sasong = sasongenFor(ort.slug)
    if (!sasong?.harOppnat || !sasong.kort) return []
    const text = sasong.kort.startsWith(ort.name)
      ? sasong.kort.slice(ort.name.length)
      : ` ${sasong.kort.charAt(0).toLowerCase()}${sasong.kort.slice(1)}`
    return [{ ...ort, text }]
  })

function Rad({ o }) {
  return (
    <li style={{
      display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
      padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.06)',
      fontFamily: 'var(--font-body)', fontSize: 15,
    }}>
      <span>
        <Link href={`/resort/${o.slug}`} style={{ color: '#f0ece4', textDecoration: 'none' }}>
          {o.name} <span style={{ color: ACCENT }}>›</span>
        </Link>
        <span style={{ color: 'rgba(255,255,255,0.52)', fontSize: 13.5 }}> {land(o.country)}</span>
      </span>
      <span style={{ color: 'rgba(255,255,255,0.62)', fontSize: 14 }}>
        Snösäkerhet {o.snow_guarantee_score}/10
        {hojd(o)}
        {stanger(o)}
      </span>
    </li>
  )
}

function Ortlista({ orter }) {
  const lista = { listStyle: 'none', margin: 0, padding: 0 }
  const forst = orter.slice(0, SYNLIGA)
  const resten = orter.slice(SYNLIGA)
  return (
    <div style={{ margin: '0 0 30px' }}>
      <ul style={lista}>{forst.map((o) => <Rad key={o.slug} o={o} />)}</ul>
      {resten.length > 0 && (
        <details>
          <summary style={{
            cursor: 'pointer', color: ACCENT, fontFamily: 'var(--font-body)', fontSize: 14,
            padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.06)',
          }}>
            Visa {resten.length} orter till
          </summary>
          <ul style={lista}>{resten.map((o) => <Rad key={o.slug} o={o} />)}</ul>
        </details>
      )}
    </div>
  )
}

export default function Snon({ orter, ar }) {
  // Påsklovet slutar i april, så en ort som stänger i mars kommer inte med.
  const oppna = orter.filter((o) => (o.season_end_month || 0) >= 4)
  const norden = oppna.filter((o) => arNordisk(o) && o.snow_guarantee_score).sort(ordning)
  const alperna = oppna.filter((o) => !arNordisk(o) && o.snow_guarantee_score >= ALP_GRANS).sort(ordning)
  const oppet = sistaDagar()
  const helaLovet = oppet.length === BOENDE_ORTER.length &&
    oppet.every((o) => SASONGEN[o.slug].stanger >= PASKLOV_SLUT)
  const liten = { ...brod, fontSize: 13.5, color: 'rgba(255,255,255,0.57)' }

  return (
    <section>
      <h2 style={rubrik('clamp(28px, 4.5vw, 40px)')}>Var finns snön i påsk?</h2>
      {helaLovet && (
        <p style={{ ...brod, margin: '0 0 6px' }}>De här fyra har öppet under hela påsklovet.</p>
      )}
      {oppet.length > 0 && (
        <ul style={{ ...brod, listStyle: 'none', margin: '0 0 18px', padding: 0 }}>
          {oppet.map((o) => (
            <li key={o.slug}>
              <Link href={`/resort/${o.slug}`} style={{ color: ACCENT, textDecoration: 'none' }}>{o.name}</Link>{o.text}
            </li>
          ))}
        </ul>
      )}
      <p style={{ ...brod, margin: '0 0 14px' }}>
        Påsken {ar} ligger tidigt. Nedfarterna till dalen smälter först, och på
        lägre orter kan backen vara hård på morgonen och blöt på eftermiddagen.
      </p>
      <p style={{ ...brod, fontSize: 14.5, margin: '0 0 22px' }}>
        Listorna börjar med de snösäkraste orterna, och höjden går från dalen till toppen. Står
        det bara april har vi inte läst ortens sista dag, och den kan komma innan lovet är slut.
      </p>

      <h3 style={{ ...etikett, fontSize: 11, margin: '0 0 10px' }}>Sverige, Norge och Finland</h3>
      <Ortlista orter={norden} />

      <h3 style={{ ...etikett, fontSize: 11, margin: '0 0 10px' }}>Alperna, snösäkerhet {ALP_GRANS}–10</h3>
      <Ortlista orter={alperna} />

      <p style={{ ...liten, margin: 0 }}>
        Snösäkerheten är Alpkolls betyg från 1 till 10 för hela säsongen, och samma tal står på
        ortsidan. Ett år med lite snö kan nedre
        delen av en ort stänga tidigare än planerat.
      </p>
    </section>
  )
}
