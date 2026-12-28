'use client'

import { boendeLage } from '../../lib/resa/boendepris'
import { sondag, ORTNAMN } from '../../lib/resa/skistarlive'
import { useState } from 'react'
import Image from 'next/image'
import Partnerlank from '../Partnerlank'
import { Ikon } from './Ikon'
import { klocka, dag, langd as langdText, heltal, dagarSenare, svenskTid } from '../../lib/resa/resvag'
import { flygplats } from '../../lib/resa/flygplatser'
import { medResenarer } from '../../lib/resa/val'
import { transferPris } from '../../lib/resa/transferpris'
import { ca } from '../../lib/resa/veckan'
import { TILL_FLYGPLATSEN, galler } from '../../lib/resa/kollektivpris'
import { arlandavagen, flygbussen } from '../../lib/resa/flygplatsvag'

// Svaret överst i reseplaneraren: rådet i en mening, vad hela veckan
// kostar, och resdagen klockslag för klockslag med bokningarna på sin plats.
// Fabian valde 2026-12-28 skissen B3, "Resdagen i skymning"; underlaget ligger i
// /mnt/project-files/alpkoll/resekarta/snyggare-resultat/b-varianter/.
//
// Allt annat (färdsätten sida vid sida, kartan, tidslinjen, uträkningen)
// ligger ihopfällt under svaret, i Reseplanerare.js.

const ACCENT = '#D4A574'
const TEXT = '#f0ece4'
const KORT = '#1c1a17'
const BG = '#121110'
const DOV = 'rgba(240,236,228,0.72)'
// Ljusare än DOV, för liten text som ligger på fotot.
const LJUS = 'rgba(240,236,228,0.88)'
const LINJE = 'rgba(240,236,228,0.12)'
const NB = ' '

/** Restid med hårda mellanslag, så att "2 tim 33 min" inte bryts mitt i. */
const langd = (min) => langdText(min).replace(/ /g, NB)

const brod = { fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.5, color: TEXT, margin: 0, textWrap: 'pretty' }
const knapp = (fylld) => ({
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, boxSizing: 'border-box', width: '100%',
  minHeight: 48, padding: '12px 16px', borderRadius: 10, textDecoration: 'none', cursor: 'pointer',
  fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 600, textAlign: 'left',
  background: fylld ? ACCENT : 'transparent', color: fylld ? '#121110' : TEXT,
  border: fylld ? '1px solid transparent' : '1px solid rgba(212,165,116,0.5)',
})

/** Textlänkar på fotot: guld på snö blir för svagt, så de är ljusa och understrukna. */
const textknapp = { display: 'inline-flex', alignItems: 'center', minHeight: 44, background: 'none', border: 0, padding: 0, color: TEXT, textDecoration: 'underline', textDecorationColor: ACCENT, textUnderlineOffset: 5, font: 'inherit', fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 600, cursor: 'pointer' }
const radlank = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, padding: 0, boxSizing: 'border-box', fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.3, fontWeight: 600, color: ACCENT, textDecoration: 'none' }
const dagrubrik = { fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 28, lineHeight: 1, letterSpacing: '0.02em', color: TEXT, margin: '0 0 24px' }

// Fotot går ut i skärmens kanter bakom svaret. Toningen är så tät att texten
// går att läsa även på ett foto av bara snö. Små ord på fotot är därför
// ljusa, inte guld.
const CSS = `
body:has(.svaret.hel) { overflow-x: clip; }
.svaret { position: relative; isolation: isolate; margin-top: 18px; }
.svaret.hel { margin: 0 calc(50% - 50vw); }
.svaret-foto { position: absolute; z-index: -1; inset: 0 0 auto; height: 900px; max-height: 100%; background: ${BG}; }
.svaret-foto::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse 90% 26% at 50% 26%, rgba(212,165,116,.22), rgba(212,165,116,0)), linear-gradient(180deg, rgba(18,17,16,.8) 0%, rgba(18,17,16,.66) 26%, rgba(18,17,16,.76) 48%, rgba(18,17,16,.84) 74%, ${BG} 100%); }
.svaret-innehall { max-width: 1240px; margin: 0 auto; padding: 0; box-sizing: border-box; }
.svaret.hel .svaret-innehall { padding: 88px 16px 24px; }
.svaret:not(.hel) .svaret-foto { display: none; }
.svaret-topp { padding: 0 8px; }
.svaret-sokrad { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
.svaret-tid { display: block; font-family: var(--font-heading); font-size: clamp(128px, 41vw, 160px); line-height: 1; letter-spacing: .02em; color: ${TEXT}; margin: 8px 0 0 -4px; }
.svaret-pris { font-family: var(--font-heading); font-size: 40px; line-height: 1; letter-spacing: .02em; color: ${ACCENT}; margin: 0; }
.svaret-dag { background: ${KORT}; border-radius: 16px; padding: 24px 16px; margin-top: 32px; }
.svaret-punkt { display: grid; grid-template-columns: 56px 16px minmax(0, 1fr); gap: 16px; }
.svaret-mobil { margin-top: 16px; }
.svaret-dator { display: none; }
.svaret-rakning { margin-top: 24px; border-top: 1px solid ${LINJE}; }
.svaret-rakning summary { display: flex; align-items: center; justify-content: space-between; min-height: 56px; font-family: var(--font-body); font-size: 16px; font-weight: 600; color: ${TEXT}; cursor: pointer; list-style: none; }
.svaret-rakning summary::-webkit-details-marker { display: none; }
.svaret-rakning summary::after { content: '+'; color: ${ACCENT}; font-size: 22px; line-height: 1; }
.svaret-rakning[open] summary::after { content: '−'; }
.svaret-rakning[open] { margin-bottom: 0; }
.svaret a:focus-visible, .svaret button:focus-visible, .svaret summary:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
@media (min-width: 700px) and (max-width: 999px) { .svaret.hel .svaret-innehall { max-width: 640px; } }
/* Svaret och knappen följer med medan resdagen läses. */
@media (min-width: 1000px) and (min-height: 900px) { .hel .svaret-topp { position: sticky; top: 104px; } }
@media (min-width: 1000px) {
  .hel .svaret-foto::after { background: linear-gradient(90deg, rgba(18,17,16,.5), rgba(18,17,16,0) 70%), radial-gradient(ellipse 60% 40% at 30% 30%, rgba(212,165,116,.2), rgba(212,165,116,0)), linear-gradient(180deg, rgba(18,17,16,.76) 0%, rgba(18,17,16,.56) 40%, rgba(18,17,16,.74) 75%, ${BG} 100%); }
  .svaret.hel .svaret-innehall { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(40px, 6vw, 80px); align-items: start; padding: 104px 32px 48px; }
  .hel .svaret-topp { padding: 0; }
  .hel .svaret-sokrad { margin-bottom: 40px; }
  .hel .svaret-tid { font-size: 208px; }
  .hel .svaret-pris { font-size: 56px; }
  .hel .svaret-dag { margin-top: 0; padding: 24px 32px; }
  .hel .svaret-mobil { display: none; }
  .hel .svaret-dator { display: block; margin-top: 16px; }
}
`

/** Belopp med hårt mellanslag, så att "11 700 kr" inte bryts mitt i. */
const kr = (lag, hog, del = 1) => `${ca(lag, hog, del)} kr`.replace(/ /g, NB)
/** "Lördag 16 januari" */
const langdag = (ms) => {
  const t = new Intl.DateTimeFormat('sv-SE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' }).format(new Date(ms))
  return t.charAt(0).toUpperCase() + t.slice(1)
}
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
  const vidareText = vidare.length && vidare.every((x) => /^tåg eller buss/.test(x))
    ? (vidare.length > 1 ? 'resan mellan flygplatsen och orten' : /till flygplatsen/.test(vidare[0]) ? 'resan till flygplatsen på hemvägen' : 'resan från flygplatsen')
    : vidare.length > 1 ? 'transfern dit och hem' : /till flygplatsen/.test(vidare[0] || '') ? 'transfern hem' : 'transfern'
  const u = [...new Set(lista.map((x) => (namn(x) === 'vidare' ? vidareText : namn(x))))]
  return u.length > 1 ? `${u.slice(0, -1).join(', ')} och ${u[u.length - 1]}` : u[0] || ''
}

const minuter = (e) => (e.slut - e.start) / 60000
/** Vad man åker mellan flygplatsen och orten: "tåg", "buss" eller "tåg och buss". */
const efterFlyget = (r) => {
  const ak = r.etapper.slice(r.etapper.findIndex((e) => e.typ === 'flyg') + 1).filter((e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag)
  return ['tag', 'buss'].filter((t) => ak.some((e) => e.typ === t)).map((t) => (t === 'tag' ? 'tåg' : 'buss')).join(' och ') || 'tåg eller buss'
}
/** Åket som resan handlar om: det längsta, inte pendeltåget till centralen. */
const langsta = (tag) => tag.reduce((a, e) => (!a || minuter(e) > minuter(a) ? e : a), null)
const medStor = (t) => t.charAt(0).toUpperCase() + t.slice(1)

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
    const vidare = r.vidare?.valt === 'kollektivt' ? efterFlyget(r) : [30, 60].includes(r.vidare?.taxiExtra) ? 'delad transfer' : 'taxi eller transfer'
    return `Flyg från ${fpNamn(f?.fran?.kod, f?.fran?.namn)} till ${fpNamn(f?.till?.kod, f?.till?.namn)}${byten.length ? `, med byte i ${byten.join(' och ')}` : ', direkt'}. Sista biten ${vidare}.`
  }
  const tag = huvud(r).filter((e) => e.typ === 'tag' || e.typ === 'buss')
  const natt = tag.some((e) => Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(e.start))) >= 19 && dagarSenare(e.start, e.slut))
  // Bolagen man reser långt med; pendeltåget till centralen nämns inte.
  const storst = langsta(tag)
  const bolag = [...new Set([storst, ...tag.filter((e) => e !== storst && minuter(e) >= 60)].map((e) => e?.bolag).filter(Boolean))].slice(0, 2)
  const byten = Math.max(0, tag.length - 1)
  return `Ta ${natt ? 'nattåget' : tag.every((e) => e.typ === 'buss') ? 'bussen' : 'tåget'}${bolag.length ? ` med ${bolag.join(' och ')}` : ''}${byten ? `, ${byten} ${byten === 1 ? 'byte' : 'byten'}` : ', utan byte'}.`
}

/** Resdagens hållpunkter: hemifrån, de stora bytena, framme. `steg` är bokningarna som visas där. */
function punkter(r, ortNamn) {
  if (!r) return []
  const arlanda = arlandavagen(r)
  const ut = [{ t: r.start, text: arlanda ? `Hemifrån, med ${arlanda.medel}` : 'Hemifrån', steg: r.satt === 'bil' ? ['bil'] : [] }]
  if (r.satt === 'bil') {
    for (const p of (r.pauser || []).filter((x) => x.natt)) ut.push({ t: p.startMs ?? p.start ?? null, text: p.ort || p.namn ? `Natt i ${p.ort || p.namn}` : 'Natt på vägen' })
  } else if (r.satt === 'flyg') {
    const f = r.etapper.find((e) => e.typ === 'flyg')
    if (f) {
      ut[0].steg = ['hemma']
      ut.push({ t: f.start, text: `Flyget går från ${fpNamn(f.fran?.kod, f.fran?.namn)}`, steg: ['flyg'] })
      for (const [i, d] of (f.delar || []).slice(0, -1).entries()) {
        const nasta = f.delar[i + 1]
        ut.push({ t: Date.parse(d.ankomst), text: `Byte i ${fpNamn(d.till)}`, not: nasta?.avgang ? `Nästa flyg går ${klocka(Date.parse(nasta.avgang))}` : '' })
      }
      const vid = r.etapper.find((e, i) => i > r.etapper.indexOf(f) && (e.typ === 'transfer' || ((e.typ === 'tag' || e.typ === 'buss') && !e.slag)))
      const vantan = vid ? Math.round((vid.start - f.slut) / 60000) : 0
      const vidMin = vid ? (r.slut - vid.start) / 60000 : 0
      ut.push({ t: f.slut, text: `Landar i ${fpNamn(f.till?.kod, f.till?.namn)}`, not: vidMin > 0 ? `${vantan > 0 ? `Väskor${vantan > 45 ? ' och väntan' : ''} ca ${langd(vantan)}, sedan` : 'Sedan'} ${vid.typ === 'transfer' ? 'taxi eller transfer' : efterFlyget(r)}, ca ${langd(vidMin)}` : '', steg: ['vidare'] })
    }
  } else {
    const tag = huvud(r)
    const storst = langsta(tag)
    // Långa byten, som en natt på en station, ska synas innan man bokar.
    const vantar = (e) => { const n = tag[tag.indexOf(e) + 1]; return n && n.start - e.slut >= 45 * 60000 ? `, framme ${klocka(e.slut)}` : '' }
    for (const e of tag) ut.push({ t: e.start, steg: e === storst ? ['tag'] : [], text: `${e.typ === 'buss' ? 'Bussen' : 'Tåget'} går${e.fran?.namn ? ` från ${e.fran.namn}` : ''}`, not: e.slut > e.start ? `${langd((e.slut - e.start) / 60000)} till ${e.till?.namn || 'nästa byte'}${vantar(e)}` : '' })
  }
  ut.push({ t: r.slut, text: `Framme i ${ortNamn}`, framme: true, steg: ['boende', 'liftkort', 'hyra'] })
  return ut
}

/**
 * Svaret: ankomsttiden och priset på ortens foto, och resdagen klockslag för
 * klockslag med bokningarna där de används.
 *
 * @param dit, hem     resorna med det valda färdsättet
 * @param v            veckan() för resan
 * @param rad          radet(); null när inget gick att föreslå
 * @param valt         färdsättet som visas (läsaren kan välja ett annat)
 * @param sokrad       { resa, vem, onAndra } raden om vad som är sökt
 * @param helsida      true på /resa/<ort>, där fotot går ut i skärmens kanter;
 *                     på ortsidan ligger svaret i en spalt utan foto
 */
export default function Svaret({ ort, ortZon = 'Europe/Stockholm', dit, hem, v, rad, valt, onValj, antal, barn, alder, datum, hemDatum, boende, boendeLive, bilar = 1, rubrik, delaLank, harBil = true, unga = false, sokrad = null, helsida = false }) {
  if (!dit || !v) return null
  const framSammaDag = !dagarSenare(dit.start, dit.slut)
  const resanKand = v.resa.hog > 0 && !v.delar.some((d) => ['tag'].includes(d.id) && d.hog === 0)
  const perPerson = antal > 1 && !barn
  const valdtAnnat = rad && valt !== rad.satt
  const NAMN = { bil: 'bil', tag: 'tåg', flyg: 'flyg' }
  const pkt = punkter(dit, ort.namn)
  // Finland ligger en timme före, och alla tider i planeraren är svenska.
  const svensk = ortZon !== 'Europe/Stockholm'
  // En ny dag på resan får en egen rubrik på linjen.
  const nyDag = (i) => {
    const forra = pkt.slice(0, i).filter((x) => x.t).at(-1)
    return i > 0 && !!pkt[i]?.t && !!forra && dagarSenare(forra.t, pkt[i].t) > 0
  }
  // Vad det stora priset räknar in; skidhyran gäller bara de vuxna.
  const boInfo = v.delar.find((d) => d.id === 'boende')?.info
  const forFyra = boInfo?.enhet === 'fyra' && antal <= 2
  const harBoende = v.delar.some((d) => d.id === 'boende')
  // Saknar vägen från flygplatsen pris räknas det upp vad som ingår, så att inte "resan" låter hel.
  const helResa = dit.satt !== 'flyg' || !v.delar.find((d) => d.id === 'vidare')?.saknas.length
  const ingar = [helResa ? 'Resan dit och hem' : 'Flyget dit och hem', !helResa && flygbussen(dit) ? 'flygbussen' : null, harBoende ? (forFyra ? 'ett boende för fyra' : 'boendet') : null, v.lift ? (antal > 1 ? 'liftkorten' : 'liftkortet') : null, v.hyr ? (barn ? 'skidhyran för de vuxna' : 'skidhyran') : null].filter(Boolean).join(', ').replace(/, ([^,]+)$/, ' och $1')
  // Det som inte ingår alls, till skillnad från det som saknar pris.
  const tillkommer = [harBoende ? null : 'Boende', v.lift ? null : 'liftkort'].filter(Boolean)
  const tillkommerText = tillkommer.length ? `${medStor(tillkommer.join(' och '))} tillkommer.` : ''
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
    `Dit: hemifrån ${klocka(dit.start)}${arlandavagen(dit) ? ` med ${arlandavagen(dit).medel}` : ''}, framme ${framSammaDag ? '' : `${vardag(dit.slut, 'Europe/Stockholm')} `}${klocka(dit.slut)}${svensk ? ' svensk tid' : ''}.`,
    hem && !hem.saknas ? `Hem: från ${ort.namn} ${klocka(hem.start)}${svensk ? ' svensk tid' : ''}, hemma ${dagarSenare(hem.start, hem.slut) ? `${vardag(hem.slut, 'Europe/Stockholm')} ` : ''}${klocka(hem.slut)}${trAnnan ? ` med flyget från ${fpNamn(hemFlyg.fran?.kod, hemFlyg.fran?.namn)}; biljetten tur och retur via ${fpNamn(v.medTr.till)} har andra tider` : ''}.` : '',
    resanKand ? `${ingar.replace(/^Resan dit och hem/, 'Resan')} ${kr(v.lag, v.hog)}${perPerson ? ` (${kr(v.lag, v.hog, antal)} per person)` : ''}${saknas.length ? `, utan ${saknasText(saknas)}` : ''}.${tillkommerText ? ` ${tillkommerText}` : ''}` : '',
  ].filter(Boolean).join('\n').replace(/\u00a0/g, ' ')

  const steg = bokningssteg({ ort, ortZon, dit, hem, v, antal, barn, alder, datum, hemDatum, natter, boende, boendeLive, harBil, unga })
  const stegMed = (id) => steg.find((x) => x.id === id)
  // Det som ska bokas först får guldknappen; bilen bokas inte, så då är det boendet.
  const forst = steg.find((x) => x.lank || x.booking)

  return (
    <section aria-label="Vårt råd" className={`svaret${helsida ? ' hel' : ''}`}>
      <style>{CSS}</style>
      <div className="svaret-foto" aria-hidden={helsida && ort.bild ? undefined : true}>
        {helsida && ort.bild && <Image src={ort.bild.url} alt={ort.bild.alt} fill sizes="(min-width: 1000px) 100vw, 250vw" style={{ objectFit: 'cover', objectPosition: 'center 30%' }} />}
      </div>
      <div className="svaret-innehall">
        <div className="svaret-topp">
          {sokrad && (
            <div className="svaret-sokrad">
              <div>
                <p style={{ ...brod, fontWeight: 600 }}>{sokrad.resa}</p>
                <p style={{ ...brod, fontSize: 14, color: LJUS }}>{sokrad.vem}</p>
              </div>
              <button type="button" onClick={sokrad.onAndra} style={textknapp}>Ändra</button>
            </div>
          )}
          {valdtAnnat && <p style={{ ...brod, fontWeight: 600, marginBottom: 4 }}>Med {NAMN[valt]}</p>}
          <h2 style={{ fontWeight: 400, margin: 0 }}>
            <span style={{ ...brod, display: 'block', fontWeight: 600 }}>Framme i {ort.namn}{framSammaDag ? '' : ` ${vardag(dit.slut, 'Europe/Stockholm')}`} klockan{svensk ? ' (svensk tid)' : ''}</span>{' '}
            {/* Ettan har luft till vänster i typsnittet; utan indrag står den snett mot texten. */}
            <span className="svaret-tid" style={klocka(dit.slut).startsWith('1') ? { textIndent: '-0.05em' } : undefined}>{klocka(dit.slut)}</span>
          </h2>
          <p style={{ ...brod, fontWeight: 600 }}>{radMening(dit, { antal, bilar })}</p>
          {dit.satt !== 'bil' && <p style={{ ...brod, fontWeight: 600 }}>{langd(dit.min)} dörr till dörr{rad?.varfor === 'Snabbast.' && !valdtAnnat ? ', snabbast' : ''}.</p>}
          {rad?.varfor && !valdtAnnat && (rad.varfor !== 'Snabbast.' || dit.satt === 'bil') && <p style={{ ...brod, marginTop: 4 }}>{rad.varfor}</p>}
          {valdtAnnat && (
            <p style={{ ...brod, marginTop: 4 }}>
              Vårt råd är {NAMN[rad.satt]}{(rad.varfor || '').replace(/^((?:Snabbast|Billigast)[^.]*)\.|^/, (m, x) => (x ? `, som är ${x.toLowerCase()}.` : '. '))}{' '}
              <button type="button" onClick={() => onValj(rad.satt)} style={{ ...textknapp, display: 'inline-block', minHeight: 0, lineHeight: 'inherit', padding: '10px 0', margin: '-10px 0' }}>Visa {NAMN[rad.satt]} ›</button>
            </p>
          )}

          {resanKand ? (
            <div style={{ marginTop: 24 }}>
              <p className="svaret-pris">{kr(v.lag, v.hog)}</p>
              <p style={{ ...brod, marginTop: 8 }}>
                {antal === 1 ? 'för dig' : `för er ${['två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta'][antal - 2] || antal}`}
                {perPerson ? `, ${kr(v.lag, v.hog, antal)} per person` : ''}.{' '}
                {ingar}.{tillkommerText ? ` ${tillkommerText}` : ''}
                {saknas.length > 0 ? ` ${medStor(saknasText(saknas))} tillkommer.` : ''}
              </p>
            </div>
          ) : (
            <p style={{ ...brod, marginTop: 16 }}>
              Vi har inget säkert pris på resan, så den står hos bolagen. {v.lift?.vuxenKort ? `Liftkortet kostar ${kr(v.delar.find((d) => d.id === 'liftkort').lag, v.delar.find((d) => d.id === 'liftkort').hog)} för er.` : ''}
            </p>
          )}

          {forst && <div style={{ marginTop: 24 }}><Boka steg={forst} ort={ort} plats="topp" fylld /></div>}
          <div className="svaret-dator"><Dela text={delaText} lank={delaLank} /><Kredit bild={helsida ? ort.bild : null} /></div>
        </div>

        <div className="svaret-dag">
          <h3 style={dagrubrik}>{langdag(dit.start)}</h3>
          <ol aria-label="Resdagen" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {pkt.map((p, i) => (
              <Punkt key={i} p={p} sista={i === pkt.length - 1} bryt={nyDag(i + 1)} nyDag={nyDag(i) ? langdag(p.t) : null}>
                {(p.steg || []).map(stegMed).filter(Boolean).map((x) => <Bokning key={x.id} steg={x} ort={ort} harBil={harBil} />)}
              </Punkt>
            ))}
          </ol>
          {hem && !hem.saknas ? (
            <div style={{ borderTop: `1px solid ${LINJE}`, paddingTop: 24 }}>
              <h3 style={dagrubrik}>{langdag(hem.start)}</h3>
              <ol aria-label="Hemresan" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                <Punkt p={{ t: hem.start, text: `Från ${ort.namn}`, not: trAnnan ? `Flyget hem går från ${fpNamn(hemFlyg.fran?.kod, hemFlyg.fran?.namn)}. Priset gäller en biljett tur och retur som flyger hem från ${fpNamn(v.medTr.till)}, med andra tider.` : '' }} bryt={dagarSenare(hem.start, hem.slut) > 0} />
                <Punkt p={{ t: hem.slut, text: 'Hemma', not: flygbussen(hem) ? 'Med flygbussen från Arlanda' : arlandavagen(hem) ? `Med ${arlandavagen(hem).medel} från Arlanda` : '', framme: true }} nyDag={dagarSenare(hem.start, hem.slut) ? langdag(hem.slut) : null} sista />
              </ol>
            </div>
          ) : datum && hemDatum && resanKand && (
            <div style={{ borderTop: `1px solid ${LINJE}`, paddingTop: 24 }}>
              <h3 style={{ ...dagrubrik, margin: '0 0 8px' }}>{langdag(svenskTid(hemDatum, '12:00'))}</h3>
              <p style={{ ...brod, color: DOV }}>{`${dit.satt === 'flyg' ? 'Flyget hem' : 'Hemresan'} ingår i priset. Tiden väljer du när du bokar.`}</p>
            </div>
          )}
          {rad?.orimliga?.length > 0 && !valdtAnnat && (
            <p style={{ ...brod, fontSize: 14, color: DOV, marginTop: 24 }}>
              {rad.orimliga.map((o) => `${o.satt === 'bil' ? 'Bil' : o.satt === 'tag' ? 'Tåg' : 'Flyg'}: ca ${Math.round((o.dorr || o.min) / 60)} tim${o.natt ? ' med en natt på vägen' : o.byten > 2 ? `, ${o.byten} byten` : ''}.`).join(' ')}
            </p>
          )}
          <Rakning steg={steg} v={v} perPerson={perPerson} antal={antal} harBil={harBil} />
        </div>
        <div className="svaret-mobil"><Dela text={delaText} lank={delaLank} /><Kredit bild={helsida ? ort.bild : null} /></div>
      </div>
    </section>
  )
}

/** Fotografen, med länk till källan. */
function Kredit({ bild }) {
  if (!bild?.kredit) return null
  const stil = { ...brod, display: 'inline-block', fontSize: 14, color: LJUS, textDecoration: 'none', padding: '10px 0' }
  return bild.kalla
    ? <a href={bild.kalla} target="_blank" rel="noopener noreferrer" style={stil}>{bild.kredit}</a>
    : <span style={stil}>{bild.kredit}</span>
}

/** Ett klockslag på resdagens linje. */
function Punkt({ p, sista = false, bryt = false, nyDag = null, children }) {
  return (
    <li>
      {nyDag && <h3 style={{ ...dagrubrik, margin: '0 0 24px' }}>{nyDag}</h3>}
      <div className="svaret-punkt">
        <span style={{ fontFamily: 'var(--font-heading)', fontSize: 28, lineHeight: 1, letterSpacing: '0.02em', color: p.framme ? ACCENT : TEXT }}>{p.t ? klocka(p.t) : ''}</span>
        <span aria-hidden="true" style={{ position: 'relative' }}>
          {!sista && !bryt && <span style={{ position: 'absolute', top: 14, bottom: -6, left: 7, width: 2, background: 'rgba(212,165,116,0.6)' }} />}
          <span style={{ position: 'absolute', top: 6, left: 0, width: 16, height: 16, boxSizing: 'border-box', borderRadius: '50%', background: p.framme ? ACCENT : KORT, border: `2px solid ${ACCENT}` }} />
        </span>
        <div style={{ minWidth: 0, paddingBottom: 24 }}>
          <p style={{ ...brod, fontWeight: 600, lineHeight: '28px', color: p.t ? TEXT : DOV }}>{p.text}</p>
          {p.not && <p style={{ ...brod, fontSize: 14, color: DOV }}>{p.not}</p>}
          {children}
        </div>
      </div>
    </li>
  )
}

const prisText = (d) => (d && d.hog > 0 ? (d.uppskattad ? kr(d.lag, d.hog) : `${heltal(Math.round(d.lag))}${NB}kr`) : null)
const saknasI = (s, harBil) => s.d?.saknas?.filter((x) => !(s.id === 'flyg' && /skidv|bagage|resväska/.test(x)) && (harBil || !/^parkeringen/.test(x))) || []

/** Rutan vid ett klockslag: vad som ska bokas, vad det kostar och var. */
function Bokning({ steg: s, ort, harBil }) {
  const pris = prisText(s.d)
  const saknas = pris ? saknasI(s, harBil) : []
  const not = s.kortNot ?? s.hur
  return (
    <div style={{ marginTop: 8, padding: s.lank || s.booking ? '12px 16px 4px' : '12px 16px', borderRadius: 8, background: '#2b2722' }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <span style={{ flexShrink: 0 }}><Ikon satt={s.ikon} storlek={22} /></span>
        <div style={{ minWidth: 0 }}>
          <p style={{ ...brod, fontWeight: 600 }}>{s.kort}</p>
          {(pris || (s.id !== 'boende' && s.lank)) && <p style={{ ...brod, color: LJUS }}>{pris || (s.lank.partner === 'kiwitaxi' ? 'Priset ser du hos Kiwitaxi.' : 'Priset ser du hos bolaget.')}</p>}
          {not && <p style={{ ...brod, fontSize: 14, color: DOV }}>{not}</p>}
          {saknas.length > 0 && <p style={{ ...brod, fontSize: 14, color: DOV }}>{medStor(saknas.map((x) => x.replace(/\s*\(.*$/, '')).join(', '))} tillkommer.</p>}
        </div>
      </div>
      {s.lank && <Boka steg={s} ort={ort} plats="lista" />}
      {s.booking && <Boka steg={{ ...s, lank: null }} ort={ort} plats="lista" />}
    </div>
  )
}

/** Länken till den som säljer. Guldknappen säger vad som bokas (`topp`); i rutorna räcker det med var. */
function Boka({ steg: s, ort, plats, fylld = false }) {
  const sid = `resa-${plats}-${ort.slug}`
  const stil = fylld ? { ...knapp(true), minHeight: 56 } : radlank
  const markningStyle = fylld ? { marginBottom: 6, color: LJUS } : { marginTop: 8, marginBottom: -8 }
  return s.lank ? (
    <Partnerlank partner={s.lank.partner} sid={sid} sok={s.lank.url ? { url: s.lank.url } : {}} markning={s.lank.partner === 'direkt' ? null : undefined} style={stil} markningStyle={markningStyle}>
      <span>{(fylld && s.lank.topp) || s.lank.text}</span><span aria-hidden="true">›</span>
    </Partnerlank>
  ) : (
    <Partnerlank sid={sid} sok={s.booking} style={stil} markningStyle={markningStyle}>
      <span>{fylld ? `Hitta boende i ${ort.namn}` : 'Sök på Booking'}</span><span aria-hidden="true">›</span>
    </Partnerlank>
  )
}

/** Hopfällt: varje del av priset, vad den gäller och varifrån den kommer. */
function Rakning({ steg, v, perPerson, antal, harBil }) {
  return (
    <details className="svaret-rakning">
      <summary>Så har vi räknat priset</summary>
      <ul style={{ listStyle: 'none', padding: 0, margin: '4px 0 0' }}>
        {steg.map((s) => {
          const saknas = saknasI(s, harBil)
          return (
            <li key={s.id} style={{ padding: '12px 0', borderTop: `1px solid ${LINJE}` }}>
              <p style={{ ...brod, fontWeight: 600, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span>{s.vad}</span><span style={{ whiteSpace: 'nowrap' }}>{prisText(s.d) || (s.id === 'boende' ? '' : 'pris hos bolaget')}</span>
              </p>
              {perPerson && s.d?.hog > 0 && <p style={{ ...brod, fontSize: 14, color: DOV, textAlign: 'right' }}>{kr(s.d.lag, s.d.hog, antal)} per person</p>}
              <p style={{ ...brod, fontSize: 14, color: DOV, marginTop: 4 }}>{s.hur}</p>
              {saknas.length > 0 && s.d?.hog > 0 && <p style={{ ...brod, fontSize: 14, color: DOV, marginTop: 4 }}>Utan pris här: {saknas.map((x) => x.replace(/\s*\(.*$/, '')).join(', ')}.</p>}
            </li>
          )
        })}
      </ul>
      {v.resa.hog > 0 && (
        <p style={{ ...brod, fontWeight: 600, padding: '12px 0 0', borderTop: `1px solid ${LINJE}`, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <span>{v.delar.some((d) => d.id === 'boende') ? 'Totalt' : 'Totalt, utan boende'}</span><span style={{ whiteSpace: 'nowrap' }}>{kr(v.lag, v.hog)}</span>
        </p>
      )}
    </details>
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
    <button type="button" onClick={dela} className="svaret-dela" style={{ ...knapp(false), justifyContent: 'center', background: BG, minHeight: 56 }}>
      <Ikon satt="dela" storlek={20} />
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

/** Ett steg per sak att boka, i den ordning de bör bokas. */
function bokningssteg({ ort, ortZon, dit, hem, v, antal, barn, alder, datum, hemDatum, natter: nattAntal, boende, boendeLive, harBil, unga }) {
  const del = (id) => v.delar.find((d) => d.id === id)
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
      const fb = flygbussen({ etapper: fore })
      const hd = del('hemma')
      steg.push({
        id: 'hemma',
        ikon: arlanda ? 'buss' : forsta.typ,
        kort: arlanda ? 'Flygbuss till Arlanda och hem' : arBil && harBil && !(hd?.hog > 0) ? 'Parkering vid flygplatsen' : 'Till och från flygplatsen',
        kortNot: fb ? `Från ${fb.fran?.namn || 'Cityterminalen'} senast ${klocka(fb.start)}. Köp biljetten när flyget är bokat.`
          : arlanda && vag ? `Bussen går från Cityterminalen, senast ${klocka(vag.senastBuss)}. Tiden ovan gäller ${vag.medel}.`
          : arBil && !harBil ? `Tiden är räknad med bil eller skjuts, ca ${langd(forsta.min)}.` : '',
        vad: `Till ${fpNamn(flygE.fran?.kod, flygE.fran?.namn)}`,
        hur: arlanda
          ? `Flygbussarna från Cityterminalen är billigast av de tre: 129 kr per vuxen och väg, ca 45 min.${fb ? ` Tiden hemifrån är räknad med den.` : vag ? ` Ta en buss som går senast ${klocka(vag.senastBuss)}. Tiden hemifrån ovan gäller ${vag.medel}.` : ''}${hd?.hog > 0 ? ' Priset här är dit och hem för er alla.' : ''} Pendeltåget kostar ca 200 kr med Arlandas avgift, Arlanda Express 199–349 kr.`
          : arBil ? (harBil ? `Bil till flygplatsen, ${langd(forsta.min)}. Parkeringen tillkommer.` : `Tåg eller buss till flygplatsen, eller skjuts. Tiden ovan räknar med bil, ca ${langd(forsta.min)}.`) : `${forsta.linje && !/^\d+$/.test(forsta.linje) ? forsta.linje : forsta.bolag || 'Tåg'} från ${forsta.fran?.namn}, dit och hem.`,
        d: del('hemma'),
        lank: arlanda ? { partner: 'direkt', url: 'https://www.flygbussarna.se/', text: 'Köp hos Flygbussarna' } : !arBil && forsta.lank ? { partner: 'direkt', url: forsta.lank, text: `Köp hos ${forsta.bolag}` } : (arBil && harBil && flygE.fran?.kod === 'ARN' ? { partner: 'lindskrog', text: 'Parkering vid Arlanda' } : null),
      })
    }
    const f = dit.flyget
    const d = del('flyg')
    steg.push({
      id: 'flyg',
      ikon: 'flyg',
      kort: 'Flyg dit och hem',
      kortNot: d?.saknas?.some((x) => /skidv|bagage/.test(x)) ? 'Lägg till skidväskan när du bokar.' : '',
      vad: 'Flyget',
      hur: `${f?.bolag || flygE.bolag || ''} ${flygE.fran?.kod}–${flygE.till?.kod}${v.medTr ? `, tur och retur${v.medTr.till && v.medTr.till !== flygE.till?.kod ? ` (biljetten ${v.medTr.fran || flygE.fran?.kod}–${v.medTr.till})` : ''}` : ', dit och hem'}${flygE.byten ? `, byte i ${(flygE.delar || []).slice(0, -1).map((x) => fpNamn(x.till)).join(' och ')}` : ''}.${d?.saknas?.some((s) => /skidv|bagage/.test(s)) ? ' Lägg till skidväskan när du bokar om biljetten saknar incheckat bagage.' : ''}`.trim(),
      d,
      lank: { partner: 'aviasales', url: medResenarer(v.medTr?.lank || f?.lank || flygE.lank, antal, barn), text: 'Boka hos Aviasales', topp: 'Boka flyget hos Aviasales' },
      fylld: true,
    })
    // Från flygplatsen till orten.
    const vd = del('vidare')
    const kollektivt = dit.vidare?.valt === 'kollektivt'
    const tp = transferPris(ort.slug, flygE.till?.kod, null)
    const hemKoll = hem && !hem.saknas && hem.satt === 'flyg' ? hem.vidare?.valt === 'kollektivt' : kollektivt
    const forstaKoll = dit.etapper.slice(iFlyg + 1).find((e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag)
    steg.push({
      id: 'vidare',
      ikon: kollektivt ? (forstaKoll?.typ || 'tag') : 'transfer',
      kort: hemKoll !== kollektivt ? `Mellan ${fpNamn(flygE.till?.kod, flygE.till?.namn)} och ${ort.namn}` : `${kollektivt ? medStor(efterFlyget(dit)) : 'Transfer'} till ${ort.namn} och tillbaka`,
      kortNot: kollektivt ? '' : `Bokas i förväg.${antal > 4 ? ` Ni är ${antal}, så välj minibuss eller ${Math.ceil(antal / 4)} bilar.` : ''}`,
      vad: `Från ${fpNamn(flygE.till?.kod, flygE.till?.namn)} till ${ort.namn}`,
      hur: kollektivt
        ? `${forstaKoll?.typ === 'buss' ? 'Buss' : 'Tåg'}${forstaKoll?.bolag ? ` med ${forstaKoll.bolag}` : ''}${dit.vidare?.kollektivt?.min ? `, ${langd(dit.vidare.kollektivt.min)}` : ''}.`
        : `${[30, 60].includes(dit.vidare?.taxiExtra) ? 'Delad transfer' : 'Taxi eller transfer'}${dit.vidare?.taxi?.min ? `, ca ${langd(dit.vidare.taxi.min)}` : ''}. Bokas i förväg${antal > 4 ? `; ni är ${antal}, så boka minibuss eller ${Math.ceil(antal / 4)} bilar` : ''}.`,
      d: vd,
      lank: kollektivt
        ? (forstaKoll?.lank ? { partner: 'direkt', url: forstaKoll.lank, text: `Köp hos ${forstaKoll.bolag}` } : null)
        : tp && tp.bolag !== 'Kiwitaxi' ? { partner: 'direkt', url: tp.url, text: `Boka hos ${tp.bolag}` } : { partner: 'kiwitaxi', text: 'Boka hos Kiwitaxi', topp: 'Boka transfer hos Kiwitaxi' },
    })
  } else if (dit.satt === 'bil') {
    const d = del('bil')
    steg.push({
      id: 'bil',
      ikon: 'bil',
      kort: `${v.k.rader.length > 1 ? 'Bränsle och avgifter' : 'Bränsle'} dit och hem`,
      kortNot: '',
      vad: v.k.bilar > 1 ? `Bilresan, ${v.k.bilar} bilar` : 'Bilresan',
      hur: `${heltal(dit.km)} km åt varje håll. Bränsle${v.k.rader.length > 1 ? ' och avgifter' : ''} dit och hem.`,
      d,
      lank: null,
    })
  } else {
    const tag = huvud(dit).filter((e) => e.typ === 'tag' || e.typ === 'buss')
    // Biljetten gäller det längsta åket, inte pendeltåget dit.
    const storst = langsta(tag)
    const bokas = storst?.lank ? storst : langsta(tag.filter((e) => e.lank))
    steg.push({
      id: 'tag',
      ikon: tag.some((e) => e.typ === 'tag') ? 'tag' : 'buss',
      kort: `${tag.some((e) => e.typ === 'tag') ? 'Tåg' : 'Buss'} dit och hem`,
      kortNot: '',
      vad: tag.some((e) => e.typ === 'tag') ? 'Tåget' : 'Bussen',
      hur: `${[...new Set(tag.map((e) => e.bolag).filter(Boolean))].join(', ')}, dit och hem.`,
      d: del('tag'),
      lank: bokas ? { partner: 'direkt', url: bokas.lank, text: `Boka hos ${bokas.bolag}`, topp: `Boka ${bokas.typ === 'buss' ? 'bussen' : 'tåget'} hos ${bokas.bolag}` } : null,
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
      ikon: 'boende',
      kort: datum ? `Boende, ${n} ${n === 1 ? 'natt' : 'nätter'}` : 'Boende',
      // Utan pris behövs förklaringen direkt; med pris räcker det viktigaste.
      kortNot: !bd?.info ? null : [bd.info.antal <= 2 && bd.info.enhet === 'fyra' ? 'Priset gäller ett boende för fyra.' : '', /fullbokat/i.test(bd.info.stiger || '') ? 'Nästan fullbokat.' : '', /st för/.test(bd.info.enhet) ? `${medStor(bd.info.enhet.replace(/^(\d+) st för fyra$/, (m, x) => `${['två', 'tre', 'fyra', 'fem'][x - 2] || x} boenden för fyra`))}.` : ''].filter(Boolean).join(' '),
      vad: 'Boendet',
      hur: datum
        ? `${n} ${n === 1 ? 'natt' : 'nätter'}, ${antal} ${antal === 1 ? 'person' : 'personer'}. ${bd?.info ? boendeText(bd.info) : lage.fullt ? `Nästan allt hos SkiStar är redan bokat i ${ort.namn} den här veckan, så vi har inget pris för ${antal <= 2 ? 'två' : 'er'}.${altText} Det som är kvar ser du hos SkiStar.` : `Vi har inget pris för boende i ${ort.namn} den här veckan, så det ingår inte i totalen. Priset ser du hos Booking.`}`
        : 'Priset ser du hos Booking.',
      lank: bd?.info?.skistar || lage.skistar ? { partner: 'direkt', url: `https://www.skistar.com/sv/boka-online/boende/${ort.slug}/`, text: 'Boka hos SkiStar', topp: 'Boende hos SkiStar' } : null,
      d: bd || null,
      booking: { destination: boende, ...(datum ? { checkin, checkout: hemDatum } : {}), vuxna, barn, alder },
    })
  }
  const lift = del('liftkort')
  if (lift) {
    const l = v.lift
    steg.push({
      id: 'liftkort',
      ikon: 'liftkort',
      kort: `Liftkort, ${['en dag', 'två dagar', 'tre dagar', 'fyra dagar', 'fem dagar', 'sex dagar'][l.dagar - 1] || `${l.dagar} dagar`}`,
      // Med barn säger raden vem som betalar och vem som åker gratis.
      kortNot: barn ? medStor(`${vuxna} ${vuxna === 1 ? 'vuxen' : 'vuxna'}${barnLift(l, barn)}.`) : unga ? 'Under 26 kan få ett lägre pris hos orten.' : '',
      vad: 'Liftkortet',
      hur: `${['En dag', 'Två dagar', 'Tre dagar', 'Fyra dagar', 'Fem dagar', 'Sex dagar'][l.dagar - 1] || `${l.dagar} dagar`}, ${vuxna} ${vuxna === 1 ? 'vuxen' : 'vuxna'}${l.sen ? `, varav ${l.sen} med seniorpris` : ''}${barnLift(l, barn)}. Säsongen ${l.sasong}.${unga ? ' Under 26 kan få ett lägre pris hos orten; summan räknar med vuxenpris.' : ''}`,
      d: lift,
      lank: l.regler?.kalla ? { partner: 'direkt', url: l.regler.kalla, text: `Köp hos ${saljare(l.regler.kalla)}` } : null,
    })
  }
  const hyra = del('hyra')
  if (hyra && v.hyr) steg.push({ id: 'hyra', ikon: 'liftkort', kort: 'Skidhyra', vad: 'Skidhyran', hur: `Från ${heltal(v.hyr.kr)} kr per vuxen hos ${v.hyr.bolag}.`, d: hyra, lank: { partner: 'direkt', url: v.hyr.kalla, text: `Hyr hos ${v.hyr.bolag}` } })

  // Bokningens ordning: det som tar slut först (flyg, boende), sedan transfer och
  // liftkort; tåget eller bussen till flygplatsen går att köpa sist.
  const ORDNING = ['flyg', 'bil', 'tag', 'boende', 'vidare', 'liftkort', 'hyra', 'hemma']
  steg.sort((a, b) => ORDNING.indexOf(a.id) - ORDNING.indexOf(b.id))
  return steg
}
