'use client'

import { boendeLage } from '../../lib/resa/boendepris'
import { sondag, ORTNAMN } from '../../lib/resa/skistarlive'
import { useState } from 'react'
import Image from 'next/image'
import Partnerlank from '../Partnerlank'
import { klocka, dag, langd, heltal, dagarSenare, svenskTid } from '../../lib/resa/resvag'
import { flygplats } from '../../lib/resa/flygplatser'
import { medResenarer } from '../../lib/resa/val'
import { transferPris } from '../../lib/resa/transferpris'
import { ca } from '../../lib/resa/veckan'
import { TILL_FLYGPLATSEN, galler } from '../../lib/resa/kollektivpris'
import { arlandavagen, annatPris } from '../../lib/resa/flygplatsvag'

// Svaret överst i reseplaneraren: rådet i en mening, vad hela veckan
// kostar, resdagen på några rader och sedan "Boka i den här ordningen".
// Fabian valde 2026-12-03 förslaget "C med B:s bokningslista" efter sex
// mänskliga granskare och styrelsen; underlaget ligger i
// /mnt/project-files/alpkoll/resekarta/svar-forst/.
//
// Allt annat (färdsätten sida vid sida, kartan, tidslinjen, uträkningen)
// ligger ihopfällt under svaret, i Reseplanerare.js.

const ACCENT = '#D4A574'
const TEXT = '#f0ece4'
const KORT = '#1c1a17'
const DOV = 'rgba(240,236,228,0.72)'
const LINJE = 'rgba(240,236,228,0.12)'
const NB = ' '

const brod = { fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.5, color: TEXT, margin: 0 }
const etikett = { fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: DOV, margin: 0 }
const knapp = (fylld) => ({
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, boxSizing: 'border-box', width: '100%',
  minHeight: 48, padding: '12px 16px', borderRadius: 10, textDecoration: 'none', cursor: 'pointer',
  fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 600, textAlign: 'left',
  background: fylld ? ACCENT : 'transparent', color: fylld ? '#121110' : TEXT,
  border: fylld ? '1px solid transparent' : '1px solid rgba(212,165,116,0.5)',
})

const kreditStil = { position: 'absolute', right: 8, bottom: 6, maxWidth: '70%', textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.75)', textDecoration: 'none', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }

/** Belopp med hårt mellanslag, så att "11 700 kr" inte bryts mitt i. */
const kr = (lag, hog, del = 1) => `${ca(lag, hog, del)} kr`.replace(/ /g, NB)
const vardag = (ms, zon) => new Intl.DateTimeFormat('sv-SE', { weekday: 'long', timeZone: zon }).format(new Date(ms))

/** Huvudetapperna: fordon man bokar eller byter till, inte gång och väntan. */
const huvud = (r) => (r?.etapper || []).filter((e) => ['flyg', 'transfer', 'bil'].includes(e.typ) || ((e.typ === 'tag' || e.typ === 'buss') && !e.slag))

/** Flygplatsens namn som folk säger det: Innsbruck, Arlanda, Köpenhamn. */
const fpNamn = (kod, namn) => {
  const n = flygplats(kod)?.namn || namn || kod || 'flygplatsen'
  return n.replace(/^Stockholm /, '').replace(/ Kastrup$/, '').replace(/ flygplats$/i, '')
}

/** Det som saknar pris, med korta namn: "transfern och skidväskan". */
export function saknasText(lista) {
  const namn = (x) => {
    if (/^flyget/.test(x)) return 'flyget'
    if (/skidbagage|skidv/.test(x)) return 'skidväskan'
    if (/resväska/.test(x)) return 'en extra resväska'
    if (/^parkeringen/.test(x)) return 'parkeringen vid flygplatsen'
    if (/flygplatsen hemma|hem från flygplatsen/.test(x)) return 'tåget till flygplatsen'
    if (/transfer|flygplatsen/.test(x)) return 'vidare'
    if (/hotell/.test(x)) return 'hotellnätterna på vägen'
    if (/vägavgift/.test(x)) return 'vägavgifterna'
    if (/färjan|storebælt/i.test(x)) return 'färjan'
    if (/biljetterna/.test(x)) return 'biljetterna'
    if (/^liftkort för (barnet|barnen) som är/.test(x)) return x.replace(/^liftkort/, /^liftkort för barnen/.test(x) ? 'liftkorten' : 'liftkortet').replace(/\s*\(.*$/, '')
    if (/liftkort/.test(x)) return 'barnens liftkort'
    return x.replace(/\s*\(.*$/, '')
  }
  // Vägen mellan flygplatsen och orten: "transfern dit och hem" bara när båda saknar pris.
  const vidare = lista.filter((x) => namn(x) === 'vidare')
  const vidareText = vidare.length > 1 ? 'transfern dit och hem' : /till flygplatsen/.test(vidare[0] || '') ? 'transfern hem' : 'transfern'
  const u = [...new Set(lista.map((x) => (namn(x) === 'vidare' ? vidareText : namn(x))))]
  return u.length > 1 ? `${u.slice(0, -1).join(', ')} och ${u[u.length - 1]}` : u[0] || ''
}

/** Rådet i en mening, ur resan dit. */
export function radMening(r, { antal = 1, bilar = 1 } = {}) {
  if (!r) return ''
  if (r.satt === 'bil') {
    const natt = (r.pauser || []).some((p) => p.natt)
    const bil = `Kör ${bilar > 1 ? `${['två', 'tre', 'fyra'][bilar - 2] || bilar} bilar` : 'bil'}`
    if (natt) return `${bil}, ${langd(r.korMin || r.min)} vid ratten och en natt på vägen.`
    return `${bil}, ca ${langd(Math.round(r.min / 15) * 15)} med pauser (${langd(r.korMin || r.min)} vid ratten).`
  }
  if (r.satt === 'flyg') {
    const f = r.etapper.find((e) => e.typ === 'flyg')
    const byten = (f?.delar || []).slice(0, -1).map((d) => fpNamn(d.till))
    const vidare = r.vidare?.valt === 'kollektivt' ? 'tåg eller buss' : [30, 60].includes(r.vidare?.taxiExtra) ? 'delad transfer' : 'taxi eller transfer'
    return `Flyg från ${fpNamn(f?.fran?.kod, f?.fran?.namn)} till ${fpNamn(f?.till?.kod, f?.till?.namn)}${byten.length ? `, med byte i ${byten.join(' och ')}` : ', direkt'}. Sista biten ${vidare}.`
  }
  const tag = huvud(r).filter((e) => e.typ === 'tag' || e.typ === 'buss')
  const natt = tag.some((e) => Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(e.start))) >= 19 && dagarSenare(e.start, e.slut))
  const bolag = [...new Set(tag.map((e) => e.bolag).filter(Boolean))].slice(0, 2)
  const byten = Math.max(0, tag.length - 1)
  return `Ta ${natt ? 'nattåget' : tag.every((e) => e.typ === 'buss') ? 'bussen' : 'tåget'}${bolag.length ? ` med ${bolag.join(' och ')}` : ''}${byten ? `, ${byten} ${byten === 1 ? 'byte' : 'byten'}` : ', utan byte'}.`
}

/** Resdagen på högst fem rader: hemifrån, de stora bytena, framme. */
function punkter(r, ortNamn) {
  if (!r) return []
  const arlanda = arlandavagen(r)
  const ut = [{ t: r.start, text: arlanda ? `Hemifrån, med ${arlanda.medel}` : 'Hemifrån' }]
  if (r.satt === 'bil') {
    for (const p of (r.pauser || []).filter((x) => x.natt)) ut.push({ t: p.startMs ?? p.start ?? null, text: p.ort || p.namn ? `Natt i ${p.ort || p.namn}` : 'Natt på vägen' })
  } else if (r.satt === 'flyg') {
    const f = r.etapper.find((e) => e.typ === 'flyg')
    if (f) {
      ut.push({ t: f.start, text: `${fpNamn(f.fran?.kod, f.fran?.namn)}, flyget går` })
      for (const [i, d] of (f.delar || []).slice(0, -1).entries()) {
        const nasta = f.delar[i + 1]
        ut.push({ t: nasta?.avgang ? Date.parse(nasta.avgang) : Date.parse(d.ankomst), text: `${fpNamn(d.till)}, byte` })
      }
      const vid = r.etapper.find((e, i) => i > r.etapper.indexOf(f) && (e.typ === 'transfer' || ((e.typ === 'tag' || e.typ === 'buss') && !e.slag)))
      ut.push({ t: f.slut, text: `${fpNamn(f.till?.kod, f.till?.namn)}, landar${vid ? (vid.typ === 'transfer' ? ', transfer' : `, ${vid.typ === 'buss' ? 'buss' : 'tåg'} vidare`) : ''}` })
    }
  } else {
    const tag = huvud(r)
    const valda = tag.length <= 3 ? tag : [tag[0], tag[tag.length - 1]]
    for (const e of valda) ut.push({ t: e.start, text: `${e.fran?.namn || ''}, ${e.typ === 'buss' ? 'bussen' : 'tåget'} går`.replace(/^, /, '') })
    if (tag.length > 3) ut.splice(2, 0, { t: null, text: `${tag.length - 2} byten till` })
  }
  ut.push({ t: r.slut, text: ortNamn, framme: true })
  return ut.slice(0, 6)
}

/**
 * Svaret och bokningslistan.
 *
 * @param dit, hem     resorna med det valda färdsättet
 * @param v            veckan() för resan
 * @param rad          radet(); null när inget gick att föreslå
 * @param valt         färdsättet som visas (läsaren kan välja ett annat)
 */
export default function Svaret({ ort, ortZon = 'Europe/Stockholm', dit, hem, v, rad, valt, onValj, antal, barn, alder, datum, hemDatum, boende, boendeLive, bilar = 1, rubrik, delaLank, harBil = true, unga = false }) {
  if (!dit || !v) return null
  const framSammaDag = !dagarSenare(dit.start, dit.slut)
  const resanKand = v.resa.hog > 0 && !v.delar.some((d) => ['tag'].includes(d.id) && d.hog === 0)
  const perPerson = antal > 1 && !barn
  const valdtAnnat = rad && valt !== rad.satt
  const NAMN = { bil: 'bil', tag: 'tåg', flyg: 'flyg' }
  const pkt = punkter(dit, ort.namn)
  // Vad det stora priset räknar in; skidhyran gäller bara de vuxna.
  const harBoende = v.delar.some((d) => d.id === 'boende')
  const ingar = [`Resan dit och hem`, harBoende ? 'boendet' : null, v.lift ? 'liftkortet' : null, v.hyr ? (barn ? 'skidhyran för de vuxna' : 'skidhyran') : null].filter(Boolean).join(', ').replace(/, ([^,]+)$/, ' och $1')
  // Det som inte ingår alls, till skillnad från det som saknar pris.
  const tillkommer = [harBoende ? null : 'Boende', v.lift ? null : 'liftkort'].filter(Boolean)
  const tillkommerText = tillkommer.length ? `${tillkommer.join(' och ')} tillkommer.` : ''
  // Utan bil blir vägen till flygplatsen taxi eller skjuts, och då finns ingen parkering.
  const saknas = v.saknas.filter((x) => harBil || !/^parkeringen/.test(x))
  // En biljett tur och retur kan flyga hem från en annan flygplats än hemresan vi räknade.
  const hemFlyg = hem?.etapper?.find((e) => e.typ === 'flyg')
  const trAnnan = Boolean(v.medTr && hem?.satt === 'flyg' && hemFlyg && v.medTr.till && hemFlyg.fran?.kod !== v.medTr.till)
  const natter = datum && hemDatum ? Math.round((Date.parse(hemDatum) - Date.parse(datum)) / 86400000) : 7
  // Texten som skickas till gruppchatten: samma svar som på skärmen.
  const delaText = [
    `${rubrik}, ${antal} ${antal === 1 ? 'person' : 'personer'}:`,
    radMening(dit, { antal, bilar }),
    `Dit: hemifrån ${klocka(dit.start)}${arlandavagen(dit) ? ` med ${arlandavagen(dit).medel}` : ''}, framme ${framSammaDag ? '' : `${vardag(dit.slut, ortZon)} `}${klocka(dit.slut)}.`,
    hem && !hem.saknas ? `Hem: från ${ort.namn} ${klocka(hem.start)}, hemma ${dagarSenare(hem.start, hem.slut) ? `${vardag(hem.slut, 'Europe/Stockholm')} ` : ''}${klocka(hem.slut)}${trAnnan ? ` med flyget från ${fpNamn(hemFlyg.fran?.kod, hemFlyg.fran?.namn)}; biljetten tur och retur via ${fpNamn(v.medTr.till)} har andra tider` : ''}.` : '',
    resanKand ? `${ingar.replace(/^Resan dit och hem/, 'Resan')} ${kr(v.lag, v.hog)}${perPerson ? ` (${kr(v.lag, v.hog, antal)} per person)` : ''}${saknas.length ? `, utan ${saknasText(saknas)}` : ''}.${tillkommerText ? ` ${tillkommerText}` : ''}`.replace(/\u00a0/g, ' ') : '',
  ].filter(Boolean).join('\n')

  return (
    <section aria-label="Vårt råd" className="svaret" style={{ marginTop: 18 }}>
      {/* På datorn står bokningslistan bredvid svaret, så att båda syns utan att man scrollar. */}
      <style>{`@media (min-width: 1000px) { .svaret { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 24px; align-items: start } .svaret > .svaret-lista { margin-top: 0 !important } }`}</style>
      <div style={{ background: KORT, border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 'clamp(18px, 3vw, 26px)', overflow: 'hidden' }}>
        {ort.bild && (
          <div style={{ position: 'relative', height: 'clamp(100px, 24vw, 200px)', margin: 'calc(-1 * clamp(18px, 3vw, 26px)) calc(-1 * clamp(18px, 3vw, 26px)) 18px' }}>
            <Image src={ort.bild.url} alt={ort.bild.alt} fill sizes="(min-width: 1000px) 640px, 100vw" style={{ objectFit: 'cover', objectPosition: 'center 35%' }} />
            {ort.bild.kredit && (
              ort.bild.kalla
                ? <a href={ort.bild.kalla} target="_blank" rel="noopener noreferrer" style={kreditStil}>{ort.bild.kredit}</a>
                : <span style={kreditStil}>{ort.bild.kredit}</span>
            )}
          </div>
        )}
        <p style={etikett}>{valdtAnnat ? `Med ${NAMN[valt]}` : 'Så skulle vi åka'}</p>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 'clamp(30px, 7vw, 44px)', letterSpacing: '0.03em', lineHeight: 1.05, color: TEXT, margin: '6px 0 0' }}>
          Framme i {ort.namn} {framSammaDag ? 'samma dag' : vardag(dit.slut, ortZon)} kl.{NB}{klocka(dit.slut)}
        </h2>
        <p style={{ ...brod, fontSize: 17, marginTop: 10 }}>{radMening(dit, { antal, bilar })}</p>
        {rad?.varfor && !valdtAnnat && <p style={{ ...brod, color: DOV, marginTop: 4 }}>{rad.varfor}</p>}
        {valdtAnnat && (
          <p style={{ ...brod, color: DOV, marginTop: 4 }}>
            Vårt råd är {NAMN[rad.satt]}. {rad.varfor}{' '}
            <button type="button" onClick={() => onValj(rad.satt)} style={{ background: 'none', border: 0, padding: '10px 0', margin: '-10px 0', color: ACCENT, font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Visa {NAMN[rad.satt]} ›</button>
          </p>
        )}

        {resanKand ? (
          <div style={{ marginTop: 16 }}>
            <p style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(40px, 10vw, 56px)', lineHeight: 1, color: ACCENT, margin: 0 }}>
              {kr(v.lag, v.hog)}
            </p>
            <p style={{ ...brod, marginTop: 4 }}>
              {antal === 1 ? 'för dig' : `för er ${['två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta'][antal - 2] || antal}`}
              {perPerson ? `, ${kr(v.lag, v.hog, antal)} per person` : ''}.{' '}
              {ingar}.{tillkommerText ? ` ${tillkommerText}` : ''}
            </p>
            {saknas.length > 0 && (
              <p style={{ ...brod, fontSize: 15, color: DOV, marginTop: 4 }}>
                Utan {saknasText(saknas)}, som saknar pris här.
              </p>
            )}
          </div>
        ) : (
          <p style={{ ...brod, color: DOV, marginTop: 12 }}>
            Vi har inget säkert pris på resan, så den står hos bolagen. {v.lift?.vuxenKort ? `Liftkortet kostar ${kr(v.delar.find((d) => d.id === 'liftkort').lag, v.delar.find((d) => d.id === 'liftkort').hog)} för er.` : ''}
          </p>
        )}

        <ol aria-label="Resdagen" style={{ listStyle: 'none', padding: 0, margin: '18px 0 0' }}>
          {pkt.map((p, i) => (
            <li key={i} style={{ display: 'grid', gridTemplateColumns: '62px 18px 1fr', alignItems: 'center', minHeight: 34 }}>
              <span style={{ ...brod, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: p.framme ? ACCENT : TEXT }}>{p.t ? klocka(p.t) : ''}</span>
              <span aria-hidden="true" style={{ position: 'relative', alignSelf: 'stretch', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {i > 0 && <span style={{ position: 'absolute', top: 0, height: '50%', width: 2, background: 'rgba(212,165,116,0.4)' }} />}
                {i < pkt.length - 1 && <span style={{ position: 'absolute', bottom: 0, height: '50%', width: 2, background: 'rgba(212,165,116,0.4)' }} />}
                <span style={{ position: 'relative', width: 10, height: 10, borderRadius: '50%', background: p.framme ? ACCENT : KORT, border: `2px solid ${ACCENT}` }} />
              </span>
              <span style={{ ...brod, paddingLeft: 8, color: p.t ? TEXT : DOV }}>{p.text}</span>
            </li>
          ))}
        </ol>
        {hem && !hem.saknas && trAnnan && (
          <p style={{ ...brod, marginTop: 10 }}>
            Hem {dag(hem.start)}: från {ort.namn} {klocka(hem.start)}, hemma {dagarSenare(hem.start, hem.slut) ? `${vardag(hem.slut, 'Europe/Stockholm')} ` : ''}{klocka(hem.slut)} med flyget från {fpNamn(hemFlyg.fran?.kod, hemFlyg.fran?.namn)}. Priset gäller en biljett tur och retur som flyger hem från {fpNamn(v.medTr.till)}, med andra tider.
          </p>
        )}
        {hem && !hem.saknas && !trAnnan && (
          <p style={{ ...brod, marginTop: 10 }}>
            Hem {dag(hem.start)}: från {ort.namn} {klocka(hem.start)}, hemma {dagarSenare(hem.start, hem.slut) ? `${vardag(hem.slut, 'Europe/Stockholm')} ` : ''}{klocka(hem.slut)}{arlandavagen(hem) ? ` med ${arlandavagen(hem).medel} från Arlanda` : ''}.
          </p>
        )}
        {rad?.orimliga?.length > 0 && !valdtAnnat && (
          <p style={{ ...brod, fontSize: 15, color: DOV, marginTop: 8 }}>
            {rad.orimliga.map((o, i) => `${i ? (i === rad.orimliga.length - 1 ? ' och ' : ', ') : ''}${o.satt === 'bil' ? 'Bil' : o.satt === 'tag' ? 'Tåg' : 'Flyg'} tar ca ${Math.round((o.dorr || o.min) / 60)} tim${o.natt ? ', med en natt på vägen' : o.byten > 2 ? ` med ${o.byten} byten` : ''}`).join('').replace(/ och (Bil|Tåg|Flyg)/, (m, x) => ` och ${x.toLowerCase()}`)}.
          </p>
        )}
        <Dela text={delaText} lank={delaLank} />
      </div>

      <Bokningslista ort={ort} ortZon={ortZon} dit={dit} hem={hem} v={v} antal={antal} barn={barn} alder={alder} datum={datum} hemDatum={hemDatum} natter={natter} boende={boende} boendeLive={boendeLive} perPerson={perPerson} harBil={harBil} unga={unga} />
    </section>
  )
}

function Dela({ text, lank }) {
  const [klar, setKlar] = useState(false)
  const dela = async () => {
    const url = lank ? lank() : window.location.href.split('#')[0]
    try {
      if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
        await navigator.share({ text: `${text}\n`, url })
        return
      }
      await navigator.clipboard.writeText(`${text}\n${url}`)
      setKlar(true)
      setTimeout(() => setKlar(false), 3000)
    } catch { /* delningen avbröts eller urklipp saknas */ }
  }
  return (
    <button type="button" onClick={dela} style={{ ...knapp(false), justifyContent: 'center', marginTop: 16 }}>
      {klar ? 'Kopierat. Klistra in i gruppchatten' : 'Skicka resan till gruppchatten'}
    </button>
  )
}

/** Vem som säljer liftkortet, ur adressen: "SkiStar", annars webbplatsens namn. */
function saljare(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '')
    if (/skistar/.test(h)) return 'SkiStar'
    return h
  } catch { return 'orten' }
}

/** Barnen i liftkortssteget: bara det som är sant om varje barn. */
function barnLift(l, barn) {
  if (!barn) return ''
  const gratis = l.gratisAr || []
  const okanda = l.okanda || []
  const betalda = barn - gratis.length - okanda.length
  const delar = []
  if (betalda > 0) delar.push(betalda === 1 ? 'ett barn' : `${betalda} barn`)
  if (gratis.length) delar.push(`${gratis.length === 1 ? 'barnet' : 'barnen'} som är ${gratis.join(' och ')} år åker gratis`)
  if (okanda.length) delar.push(`priset för ${okanda.length === 1 ? 'barnet' : 'barnen'} som är ${okanda.join(' och ')} år står hos orten`)
  if (l.barnKort == null && !gratis.length && !okanda.length) delar.push('barnens pris står hos orten')
  if (delar.length === 1 && betalda > 0) return ` och ${delar[0]}`
  return delar.length ? `; ${delar.join(', ')}` : ''
}

/** Vad boendepriset står för, i en mening: vilken stuga, vilken vecka, varifrån. */
function boendeText(b) {
  const sort = b.fjall ? 'stuga eller lägenhet' : 'lägenhet'
  const fler = /st för/.test(b.enhet)
  // Från SkiStars bokning vet vi sovrummen; "enkel" sa läsarna ingenting.
  const rumNamn = (n) => (n === 1 ? 'ett sovrum' : `${['två', 'tre', 'fyra'][n - 2] || n} sovrum`)
  const vad = fler ? `${b.enhet.replace(/^(\d+) st för fyra$/, (m, x) => `${['två', 'tre', 'fyra', 'fem'][x - 2] || x} enkla ${b.fjall ? 'stugor' : 'lägenheter'} för fyra`)}`
    : b.live ? `En ${sort} för ${b.enhet}${b.rumMin ? ` med minst ${rumNamn(b.rumMin)}` : ''}` : `En enkel ${sort} för ${b.enhet}`
  // Städning, linne och turistskatt är redan med i beloppet; "plus" lästes som en avgift till.
  const med = b.fjall ? ' Städning och linne är inräknade.' : b.stad ? ' Städning och turistskatt är inräknade.' : ' Turistskatten är inräknad.'
  // Ett par får priset för fyra där mindre boenden saknar pris, och det ska synas.
  const minsta = b.antal <= 2 && b.enhet === 'fyra' ? (b.live ? ' (de mindre är nästan slut)' : ' (mindre boenden har vi inga priser för)') : ''
  // Sex personer är räknat ur priset för fyra, inte mätt.
  const sex = b.enhet === 'sex' && !b.live ? ' (uppskattat ur priset för fyra)' : ''
  // Hur nära liften de lediga ligger (bara från SkiStars bokning).
  // Kort: var det ligger, vad det kostar nära backen och hur många sovrum.
  const m = (x) => (x >= 1000 ? `${String(Math.round(x / 100) / 10).replace('.', ',')}${NB}km` : `${heltal(x)}${NB}m`)
  const lag = b.lag
  const naraBacken = b.naraPris && Math.abs(b.naraPris - lag) >= lag * 0.05 ? ` Inom 300${NB}m från backen ca ${heltal(b.naraPris)}${NB}kr.` : ''
  const nara = b.kvar ? (b.avstand ? ` Det ligger ${m(b.avstand)} från backen.` : '')
    : `${b.by ? ` De flesta ligger i ${b.by}.` : ''}${naraBacken || (b.avstand && b.avstand <= 300 ? ` De flesta ligger inom ${m(b.avstand)} från backen.` : '')}`
  const rum = b.rumMin || b.sovrum == null ? ''
    : b.sovrum <= 1 && b.tvaRum ? ` Nästan alla har ${b.sovrum ? 'ett sovrum' : 'inget eget sovrum'}. Med två sovrum ca ${heltal(b.tvaRum)}${NB}kr.`
    : b.sovrum === 0 ? ' De flesta har inget eget sovrum.' : ` De flesta har ${rumNamn(b.sovrum)}.`
  return `${fler ? vad.charAt(0).toUpperCase() + vad.slice(1) : vad}${minsta}${sex} ${b.periodNamn}.${med}${nara}${rum}${b.stiger ? ` ${b.stiger}` : ''} Källa: ${b.kalla}${b.matt ? `, ${b.matt}` : ''}.`
}

/** Bokningslistan: ett steg per sak att boka, i resans ordning. */
function Bokningslista({ ort, ortZon, dit, hem, v, antal, barn, alder, datum, hemDatum, natter: nattAntal, boende, boendeLive, perPerson, harBil, unga }) {
  const del = (id) => v.delar.find((d) => d.id === id)
  const prisText = (d) => (d && d.hog > 0 ? `${d.uppskattad ? kr(d.lag, d.hog) : `${heltal(Math.round(d.lag))}${NB}kr`}` : null)
  const perText = (d) => (perPerson && d && d.hog > 0 ? `${kr(d.lag, d.hog, antal)} per person` : null)
  const vuxna = antal - barn
  const steg = []
  const flygE = dit.etapper.find((e) => e.typ === 'flyg')
  const iFlyg = dit.etapper.indexOf(flygE)

  if (dit.satt === 'flyg') {
    // Till flygplatsen: tåget, bussen eller bilen hemifrån.
    const fore = dit.etapper.slice(0, iFlyg).filter((e) => e.typ === 'bil' || ((e.typ === 'tag' || e.typ === 'buss') && !e.slag))
    const forsta = fore[fore.length - 1]
    if (forsta) {
      const arBil = forsta.typ === 'bil'
      // Till Arlanda visar vi det billigaste först, Flygbussarna, inte bara den väg Google valde.
      const arlanda = !arBil && flygE.fran?.kod === 'ARN' && galler(TILL_FLYGPLATSEN.ARN, dit.etapper[0]?.fran)
      const vag = arlandavagen(dit)
      const hd = del('hemma')
      steg.push({
        id: 'hemma',
        vad: `Till ${fpNamn(flygE.fran?.kod, flygE.fran?.namn)}`,
        hur: arlanda
          ? `Flygbussarna från Cityterminalen är billigast av de tre: 129 kr per vuxen och väg, ca 45 min.${vag ? ` Ta en buss som går senast ${klocka(vag.senastBuss)}. Tiden hemifrån ovan gäller ${vag.medel}.` : ''}${hd?.hog > 0 ? ' Priset här är dit och hem för er alla.' : ''} Pendeltåget kostar ca 200 kr med Arlandas avgift, Arlanda Express 199–349 kr.`
          : arBil ? (harBil ? `Bil till flygplatsen, ${langd(forsta.min)}. Parkeringen tillkommer.` : `Tåg eller buss till flygplatsen, eller skjuts. Tiden ovan räknar med bil, ca ${langd(forsta.min)}.`) : `${forsta.linje && !/^\d+$/.test(forsta.linje) ? forsta.linje : forsta.bolag || 'Tåg'} från ${forsta.fran?.namn}, dit och hem.`,
        d: del('hemma'),
        lank: arlanda ? { partner: 'direkt', url: 'https://www.flygbussarna.se/', text: 'Biljett hos Flygbussarna' } : !arBil && forsta.lank ? { partner: 'direkt', url: forsta.lank, text: `Biljett hos ${forsta.bolag}` } : (arBil && harBil && flygE.fran?.kod === 'ARN' ? { partner: 'lindskrog', text: 'Parkering vid Arlanda' } : null),
      })
    }
    const f = dit.flyget
    const d = del('flyg')
    steg.push({
      id: 'flyg',
      vad: 'Flyget',
      hur: `${f?.bolag || flygE.bolag || ''} ${flygE.fran?.kod}–${flygE.till?.kod}${v.medTr ? `, tur och retur${v.medTr.till && v.medTr.till !== flygE.till?.kod ? ` (biljetten ${v.medTr.fran || flygE.fran?.kod}–${v.medTr.till})` : ''}` : ', dit och hem'}${flygE.byten ? `, byte i ${(flygE.delar || []).slice(0, -1).map((x) => fpNamn(x.till)).join(' och ')}` : ''}.${d?.saknas?.some((s) => /skidv|bagage/.test(s)) ? ' Lägg till skidväskan när du bokar om biljetten saknar incheckat bagage.' : ''}`.trim(),
      d,
      lank: { partner: 'aviasales', url: medResenarer(v.medTr?.lank || f?.lank || flygE.lank, antal, barn), text: 'Boka flyget hos Aviasales' },
      fylld: true,
    })
    // Från flygplatsen till orten.
    const vd = del('vidare')
    const kollektivt = dit.vidare?.valt === 'kollektivt'
    const tp = transferPris(ort.slug, flygE.till?.kod, null)
    const forstaKoll = dit.etapper.slice(iFlyg + 1).find((e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag)
    steg.push({
      id: 'vidare',
      vad: `Från ${fpNamn(flygE.till?.kod, flygE.till?.namn)} till ${ort.namn}`,
      hur: kollektivt
        ? `${forstaKoll?.typ === 'buss' ? 'Buss' : 'Tåg'}${forstaKoll?.bolag ? ` med ${forstaKoll.bolag}` : ''}${dit.vidare?.kollektivt?.min ? `, ${langd(dit.vidare.kollektivt.min)}` : ''}.${annatPris(dit, ort.slug) ? ` Priset gäller ett annat sätt: ${annatPris(dit, ort.slug)}.` : ''}`
        : `${[30, 60].includes(dit.vidare?.taxiExtra) ? 'Delad transfer' : 'Taxi eller transfer'}${dit.vidare?.taxi?.min ? `, ca ${langd(dit.vidare.taxi.min)}` : ''}. Bokas i förväg${antal > 4 ? `; ni är ${antal}, så boka minibuss eller ${Math.ceil(antal / 4)} bilar` : ''}.`,
      d: vd,
      lank: kollektivt
        ? (forstaKoll?.lank ? { partner: 'direkt', url: forstaKoll.lank, text: `Biljett hos ${forstaKoll.bolag}` } : null)
        : tp && tp.bolag !== 'Kiwitaxi' ? { partner: 'direkt', url: tp.url, text: `Boka hos ${tp.bolag}` } : { partner: 'kiwitaxi', text: 'Boka transfer hos Kiwitaxi' },
    })
  } else if (dit.satt === 'bil') {
    const d = del('bil')
    steg.push({
      id: 'bil',
      vad: v.k.bilar > 1 ? `Bilresan, ${v.k.bilar} bilar` : 'Bilresan',
      hur: `${heltal(dit.km)} km åt varje håll. Bränsle${v.k.rader.length > 1 ? ' och avgifter' : ''} dit och hem.`,
      d,
      lank: null,
    })
  } else {
    const tag = huvud(dit).filter((e) => e.typ === 'tag' || e.typ === 'buss')
    const hem1 = tag.find((e) => e.lank)
    steg.push({
      id: 'tag',
      vad: tag.some((e) => e.typ === 'tag') ? 'Tåget' : 'Bussen',
      hur: `${[...new Set(tag.map((e) => e.bolag).filter(Boolean))].join(', ')}, dit och hem.`,
      d: del('tag'),
      lank: hem1 ? { partner: 'direkt', url: hem1.lank, text: `Biljett hos ${hem1.bolag}` } : null,
    })
  }

  if (boende) {
    // Boendet börjar den dag ni är framme, inte den dag ni åker (natt på vägen).
    const framDag = new Intl.DateTimeFormat('sv-SE', { timeZone: ortZon, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(dit.slut))
    // Landar man efter midnatt behövs ändå en säng natten innan, och checkin får aldrig nå hemresan.
    const framTimme = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: ortZon, hour: 'numeric', hourCycle: 'h23' }).format(new Date(dit.slut)))
    const bd = del('boende')
    const checkin = bd?.checkin || (datum && framDag > datum && framTimme >= 5 && (!hemDatum || framDag < hemDatum) ? framDag : datum)
    const natter = checkin && hemDatum ? Math.round((Date.parse(hemDatum) - Date.parse(checkin)) / 86400000) : nattAntal
    const n = bd?.natter || natter
    const lage = boendeLage(ort.slug, checkin)
    // SkiStars senaste läsning gäller bara om den avser just den här veckan.
    const live = boendeLive && sondag(checkin) === boendeLive.ankomst ? boendeLive : null
    if (live) lage.fullt = Boolean(live.fullt)
    // Fullbokat: ett förslag på en SkiStar-ort i närheten med lediga samma vecka (hyra + städning + linne).
    const alt = live?.alternativ
    const altVar = alt ? `${alt.ort === ort.slug ? `Stugor för ${alt.enhet} finns det lediga` : `I ${ORTNAMN[alt.ort]} finns det lediga${alt.enhet !== 'två' && antal <= 2 ? ` stugor för ${alt.enhet}` : ''}`}` : ''
    const plus = (x) => Math.round((x + 1000 + 150 * antal) / 100) * 100
    const altText = alt ? ` ${altVar} samma vecka för ${kr(plus(alt.lag), plus(alt.hog))} med städning och linne.` : ''
    steg.push({
      id: 'boende',
      vad: 'Boendet',
      hur: datum
        ? `${n} ${n === 1 ? 'natt' : 'nätter'}, ${antal} ${antal === 1 ? 'person' : 'personer'}. ${bd?.info ? boendeText(bd.info) : lage.fullt ? `Nästan allt hos SkiStar är redan bokat i ${ort.namn} den här veckan, så vi har inget pris för ${antal <= 2 ? 'två' : 'er'}.${altText} Det som är kvar ser du hos SkiStar.` : `Vi har inget pris för boende i ${ort.namn} den här veckan, så det ingår inte i totalen. Priset ser du hos Booking.`}`
        : 'Priset ser du hos Booking.',
      lank: bd?.info?.skistar || lage.skistar ? { partner: 'direkt', url: `https://www.skistar.com/sv/boka-online/boende/${ort.slug}/`, text: 'Boende hos SkiStar' } : null,
      d: bd || null,
      booking: { destination: boende, ...(datum ? { checkin, checkout: hemDatum } : {}), vuxna, barn, alder },
    })
  }
  const lift = del('liftkort')
  if (lift) {
    const l = v.lift
    steg.push({
      id: 'liftkort',
      vad: 'Liftkortet',
      hur: `${['En dag', 'Två dagar', 'Tre dagar', 'Fyra dagar', 'Fem dagar', 'Sex dagar'][l.dagar - 1] || `${l.dagar} dagar`}, ${vuxna} ${vuxna === 1 ? 'vuxen' : 'vuxna'}${l.sen ? `, varav ${l.sen} med seniorpris` : ''}${barnLift(l, barn)}. Säsongen ${l.sasong}.${unga ? ' Under 26 kan få ett lägre pris hos orten; summan räknar med vuxenpris.' : ''}`,
      d: lift,
      lank: l.regler?.kalla ? { partner: 'direkt', url: l.regler.kalla, text: `Liftkort hos ${saljare(l.regler.kalla)}` } : null,
    })
  }
  const hyra = del('hyra')
  if (hyra && v.hyr) steg.push({ id: 'hyra', vad: 'Skidhyran', hur: `Från ${heltal(v.hyr.kr)} kr per vuxen hos ${v.hyr.bolag}.`, d: hyra, lank: { partner: 'direkt', url: v.hyr.kalla, text: `Hyr hos ${v.hyr.bolag}` } })

  // Bokningens ordning: det som tar slut först (flyg, boende), sedan transfer och
  // liftkort; tåget eller bussen till flygplatsen går att köpa sist.
  const ORDNING = ['flyg', 'bil', 'tag', 'boende', 'vidare', 'liftkort', 'hyra', 'hemma']
  steg.sort((a, b) => ORDNING.indexOf(a.id) - ORDNING.indexOf(b.id))

  return (
    <div className="svaret-lista" style={{ marginTop: 22 }}>
      <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 28, letterSpacing: '0.03em', color: TEXT, margin: '0 0 12px' }}>Boka i den här ordningen</h2>
      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
        {steg.map((s, i) => {
          const pris = prisText(s.d)
          const per = perText(s.d)
          const saknas = s.d?.saknas?.filter((x) => !(s.id === 'flyg' && /skidv|bagage|resväska/.test(x)) && (harBil || !/^parkeringen/.test(x))) || []
          return (
            <li key={s.id} style={{ background: KORT, border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                <p style={{ ...brod, fontWeight: 700 }}><span style={{ color: ACCENT, marginRight: 8 }}>{i + 1}</span>{s.vad}</p>
                <p style={{ ...brod, fontWeight: 600, whiteSpace: 'nowrap', textAlign: 'right' }}>{pris || (s.id === 'boende' ? '' : 'pris hos bolaget')}</p>
              </div>
              {per && <p style={{ ...brod, fontSize: 15, color: DOV, textAlign: 'right' }}>{per}</p>}
              <p style={{ ...brod, fontSize: 15, color: DOV, marginTop: 4 }}>{s.hur}</p>
              {saknas.length > 0 && s.d?.hog > 0 && (
                <p style={{ ...brod, fontSize: 15, color: DOV, marginTop: 4 }}>Utan pris här: {saknas.map((x) => x.replace(/\s*\(.*$/, '')).join(', ')}.</p>
              )}
              {s.booking && !s.lank && (
                <div style={{ marginTop: 12 }}>
                  <Partnerlank sid={`resa-lista-${ort.slug}`} sok={s.booking} style={knapp(false)} markningStyle={{ marginBottom: 6 }}>
                    <span>Hitta boende i {ort.namn}</span><span aria-hidden="true">›</span>
                  </Partnerlank>
                </div>
              )}
              {s.lank && (
                <div style={{ marginTop: 12 }}>
                  <Partnerlank partner={s.lank.partner} sid={`resa-lista-${ort.slug}`} sok={s.lank.url ? { url: s.lank.url } : {}} markning={s.lank.partner === 'direkt' ? null : undefined} style={knapp(s.fylld)} markningStyle={{ marginBottom: 6 }}>
                    <span>{s.lank.text}</span><span aria-hidden="true">›</span>
                  </Partnerlank>
                </div>
              )}
              {/* Boendet hos SkiStar först, där de flesta bokar; Booking bredvid. */}
              {s.booking && s.lank && (
                <div style={{ marginTop: 10 }}>
                  <Partnerlank sid={`resa-lista-${ort.slug}`} sok={s.booking} style={knapp(false)} markningStyle={{ marginBottom: 6 }}>
                    <span>Hitta boende på Booking</span><span aria-hidden="true">›</span>
                  </Partnerlank>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {v.resa.hog > 0 && (
        <p style={{ ...brod, fontWeight: 700, margin: '14px 2px 0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <span>{v.delar.some((d) => d.id === 'boende') ? 'Totalt' : 'Totalt, utan boende'}</span><span style={{ whiteSpace: 'nowrap' }}>{kr(v.lag, v.hog)}</span>
        </p>
      )}
    </div>
  )
}
