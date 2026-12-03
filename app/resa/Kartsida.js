'use client'

// Kartan först. Alla orter ligger på kartan; läsaren väljer en, byter med
// ‹ › eller på kartan och lägger upp till tre i jämförelsen. Med en adress
// räknas resan dit med bil, tåg och flyg, men bara för den valda orten och
// de jämförda, så att Googles kvot inte går åt till orter ingen tittar på.
//
// Google laddas först när läsaren trycker Visa kartan eller klickar i
// adressfältet, som integritetspolicyn lovar. Valet minns i webbläsaren,
// så att kartan visas direkt nästa gång.
//
// Allt läsaren valt står i adressen (?ort=, &jamfor=, &fran=, &dag=, &hem=,
// &antal=, &land=), så att en länk visar samma sak för den som får den.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { bibliotek, KARTSTIL, KARTGRANS } from './google'
import { planeraBil, planeraTag, planeraFlyg } from './planera'
import { AdressFalt, Ikon, CSS } from './Reseplanerare'
import { Kalender, Zoom, datumSpann, Valjare, fokuseraValjare } from './Kontroller'
import { nastaLordag, plusDagar, svenskTid, langd, heltal, dag as visaDag } from '../../lib/resa/resvag'
import { avstandKm } from '../../lib/resa/flygplatser'
import { giltigtDatum, snabbastSatt, kanTas } from '../../lib/resa/val'
import { kostnad } from '../../lib/resa/kostnad'
import { nattag } from '../../lib/resa/nattag'
import { land as landNamn } from '../../lib/countries'

const GULD = '#D4A574'
const TEXT = '#f0ece4'
const DOV = 'rgba(240,236,228,0.55)'
const LINJE = 'rgba(240,236,228,0.1)'
const SATT = ['bil', 'tag', 'flyg']
const SATTNAMN = { bil: 'Bil', tag: 'Tåg och buss', flyg: 'Flyg' }
const AVRESA = '07:00'
const MAX_JAMFOR = 3
const MINNE = 'alpkoll-karta'

const ALPLANDER = ['Austria', 'Switzerland', 'France', 'Italy', 'Germany']
const ALLA = '__alla'

const idagSv = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
// I länken står bara orten och läget med två decimaler (ungefär en
// kilometer), inte gatan och numret, så att en delad länk eller sidans
// statistik inte pekar ut ett hus. Restiden blir i stort sett densamma.
//
// Orten är den del av adressen som hade postnummer ("753 21 Uppsala"),
// annars den sista delen före landet. "Uppsala Centralstation, Olof Palmes
// plats, Uppsala" blev tidigare "Olof Palmes plats", som finns i flera städer.
const LANDNAMN = /^(sverige|sweden|schweden|norge|norway|norwegen|danmark|denmark|dänemark|finland|suomi|finnland|tyskland|germany|deutschland|österrike|austria|österreich|schweiz|switzerland|frankrike|france|frankreich|italien|italy)$/i
export function ortFor(h) {
  if (!h || h.namn === 'Din position') return h?.namn || 'Din adress'
  const delar = String(h.adress || '').split(',').map((d) => d.trim()).filter(Boolean)
  const medPostnummer = delar.find((d) => /^\d{3}\s?\d{2}\s+\S/.test(d) || /^\d{4}\s+\S/.test(d))
  if (medPostnummer) return medPostnummer.replace(/^\d{3}\s?\d{2}\s+|^\d{4}\s+/, '')
  const utanLand = delar.filter((d) => !LANDNAMN.test(d))
  if (utanLand.length >= 2) return utanLand[utanLand.length - 1]
  return utanLand[0] || h.namn
}
const franParam = (h) => `${h.lat.toFixed(2)},${h.lng.toFixed(2)},${ortFor(h)}`
const nyckelFor = (slug, hem, dit) => hem ? `${slug}|${hem.lat.toFixed(4)},${hem.lng.toFixed(4)}|${dit}` : null

/** "13 tim 20 min", och över ett dygn "1 dygn 4 tim". */
function restid(min) {
  if (!Number.isFinite(min)) return ''
  if (min < 24 * 60) return langd(min)
  const d = Math.floor(min / 1440)
  const t = Math.round((min % 1440) / 60)
  return `${d} dygn${t ? ` ${t} tim` : ''}`
}
/** Kort restid för tabellen: "5 t 40", och över ett dygn hela timmar. */
const kort = (min) => { const m = Math.round(min); if (m >= 1440) return `${Math.round(m / 60)} t`; const t = Math.floor(m / 60); const r = m % 60; return t ? `${t} t${r ? ` ${String(r).padStart(2, '0')}` : ''}` : `${r} min` }

/** Filterknapparna: Alla, de nordiska länderna, Alperna och övriga länder var för sig. */
/** Bottenpanelens höjd på mobilen, som andel av kartan. */
const LAGEN = { lag: 0.3, mitt: 0.55, hog: 0.9 }

function filterFor(orter) {
  const finns = new Set(orter.map((o) => o.land))
  const f = [[ALLA, 'Alla']]
  // Ett land per knapp: Alperna som en enda knapp gav över 30 orter (Fabian 2026-11-26).
  const ordning = ['Sweden', 'Norway', 'Finland', 'Austria', 'Switzerland', 'France', 'Italy', 'Germany']
  for (const l of ordning) if (finns.has(l)) f.push([l, landNamn(l)])
  for (const l of [...finns].filter((l) => !ordning.includes(l)).sort()) f.push([l, landNamn(l)])
  return f
}
const passar = (filter, o) => filter === ALLA || (filter === 'alperna' ? ALPLANDER.includes(o.land) : o.land === filter)

function lasMinne() {
  try { return window.localStorage.getItem(MINNE) === 'ja' } catch { return false }
}
function glomKartan() {
  try { window.localStorage.removeItem(MINNE) } catch { /* inget sparat */ }
  window.location.reload()
}
function sparaMinne() {
  try { window.localStorage.setItem(MINNE, 'ja') } catch { /* privat läge: frågar igen nästa gång */ }
}

export default function Kartsida({ orter, kurser }) {
  const perSlug = useMemo(() => Object.fromEntries(orter.map((o) => [o.slug, o])), [orter])
  const filterLista = useMemo(() => filterFor(orter), [orter])

  const [lib, setLib] = useState(null)
  const [laddar, setLaddar] = useState(false)
  const [googleFel, setGoogleFel] = useState(null)
  const [hem, setHem] = useState(null)
  const [dit, setDit] = useState(() => nastaLordag())
  // Resan räknas först när läsaren valt datum själv (eller länken har ett),
  // så att ingen får restider för en dag hen aldrig valt.
  const [datumValt, setDatumValt] = useState(false)
  const [hemDag, setHemDag] = useState(null)
  const [antal, setAntal] = useState(2)
  const [filter, setFilter] = useState(ALLA)
  // Ingen ort är förvald: läsaren väljer på kartan, i listan eller via länken.
  const [vald, setVald] = useState(null)
  const [fasta, setFasta] = useState([])
  const [kalender, setKalender] = useState(false)
  // Bottenpanelen på mobilen: låg (mest karta), mitten eller hög (mest resa).
  const [lage, setLage] = useState('mitt')
  const [svar, setSvar] = useState({}) // nyckel -> { bil, tag, flyg }; undefined = räknas
  const [last, setLast] = useState(false)
  const [adressNr, setAdressNr] = useState(0)
  const [andrar, setAndrar] = useState(false)

  const hemresa = hemDag && hemDag > dit ? hemDag : plusDagar(dit, 7)
  const ort = perSlug[vald]

  // ── Google, först när läsaren ber om det ─────────────────────────────
  const laddning = useRef(null)
  const starta = useCallback(() => {
    if (laddning.current) return laddning.current
    setLaddar(true)
    setGoogleFel(null)
    laddning.current = bibliotek().then((l) => {
      sparaMinne()
      setLib(l)
      return l
    }).catch((e) => {
      laddning.current = null
      setGoogleFel('Kartan gick inte att ladda. Kontrollera uppkopplingen och försök igen.')
      throw e
    }).finally(() => setLaddar(false))
    return laddning.current
  }, [])

  // ── Läs länken och minnet en gång ────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search)
      const o = q.get('ort')
      if (o && perSlug[o]) setVald(o)
      const j = (q.get('jamfor') || '').split(',').filter((s) => perSlug[s]).slice(0, MAX_JAMFOR)
      if (j.length) setFasta(j)
      const l = q.get('land')
      // Gamla länkar med land=alperna fungerar kvar, fast knappen är borta.
      if (l && (l === 'alperna' || filterLista.some(([k]) => k === l))) setFilter(l)
      const n = Number(q.get('antal'))
      if (Number.isInteger(n) && n >= 1 && n <= 9) setAntal(n)
      const idag = idagSv()
      const d = q.get('dag')
      const lankDag = giltigtDatum(d) && d >= idag ? d : null
      if (lankDag) { setDit(lankDag); setDatumValt(true) }
      if (lankDag && giltigtDatum(q.get('hem'))) setHemDag(q.get('hem'))
      const [lat, lng, ...namn] = (q.get('fran') || '').split(',')
      const p = { lat: Number(lat), lng: Number(lng), namn: namn.join(',') || 'Din adress' }
      if (lat && lng && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180) {
        setHem({ ...p, adress: p.namn })
        setAdressNr((x) => x + 1)
      }
      if (lasMinne()) starta().catch(() => {})
      setLast(true)
    }, 0)
    return () => clearTimeout(t)
  }, [perSlug, filterLista, starta])

  // ── Skriv tillståndet i adressen ─────────────────────────────────────
  useEffect(() => {
    if (!last) return
    const q = new URLSearchParams()
    if (vald) q.set('ort', vald)
    if (fasta.length) q.set('jamfor', fasta.join(','))
    if (filter !== ALLA) q.set('land', filter)
    if (hem) q.set('fran', franParam(hem))
    if (datumValt) q.set('dag', dit)
    if (datumValt && hemDag) q.set('hem', hemresa)
    if (antal !== 2) q.set('antal', String(antal))
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`)
  }, [last, vald, fasta, filter, hem, dit, datumValt, hemDag, hemresa, antal])

  // ── Räkna resan för vald och jämförda orter ──────────────────────────
  const paborjade = useRef(new Set())
  const [forsok, setForsok] = useState(0)
  // Försök igen räknar om bara den valda orten, och bara efter ett fel.
  const forsokIgen = () => {
    const n = nyckelFor(vald, hem, dit)
    paborjade.current.delete(n)
    setSvar((f) => { const k = { ...f }; delete k[n]; return k })
    setForsok((x) => x + 1)
  }
  useEffect(() => {
    if (!hem || !lib || !datumValt) return
    // En och en halv sekunds paus: den som bläddrar med ‹ › räknar bara orten den stannar vid.
    const t = setTimeout(() => {
      const startMs = svenskTid(dit, AVRESA)
      for (const slug of [...new Set([vald, ...fasta].filter(Boolean))]) {
        const n = nyckelFor(slug, hem, dit)
        if (paborjade.current.has(n)) continue
        paborjade.current.add(n)
        const o = perSlug[slug]
        const mal = { namn: o.namn, lat: o.lat, lng: o.lng }
        const klar = (s) => (r) => setSvar((f) => ({ ...f, [n]: { ...f[n], [s]: r } }))
        // Ett fel sparas inte: nästa gång orten väljs räknas den om.
        const fel = (s) => () => klar(s)({ satt: s, saknas: 'Något gick fel när resan räknades ut.', fel: true })
        setSvar((f) => ({ ...f, [n]: f[n] || {} }))
        planeraBil(lib, hem, mal, startMs).then(klar('bil'), fel('bil'))
        planeraTag(lib, hem, mal, startMs, { slug }).then(klar('tag'), fel('tag'))
        planeraFlyg(lib, hem, mal, o, startMs, dit).then(klar('flyg'), fel('flyg'))
      }
    }, 1500)
    return () => clearTimeout(t)
  }, [hem, lib, dit, datumValt, vald, fasta, perSlug, forsok])

  const resorFor = useCallback((slug) => svar[nyckelFor(slug, hem, dit)] || null, [svar, hem, dit])
  const snabbastFor = useCallback((slug) => {
    const r = resorFor(slug)
    if (!r || SATT.some((s) => r[s] === undefined)) return null
    const s = snabbastSatt(r, SATT)
    return s ? { satt: s, min: r[s].min } : null
  }, [resorFor])

  // Orterna i filtret: närmast först när adressen finns, annars i samma ordning som sidan fick dem (getResorts sorterar på svenska).
  const synliga = useMemo(() => {
    const l = orter.filter((o) => passar(filter, o))
    if (!hem) return l
    return l.map((o) => ({ ...o, km: avstandKm(hem, o) })).sort((a, b) => a.km - b.km)
  }, [orter, filter, hem])

  // ── Kartan ───────────────────────────────────────────────────────────
  const ruta = useRef(null)
  const karta = useRef(null)
  const nalar = useRef({})
  const hemNal = useRef(null)
  const linje = useRef(null)
  const [kartaKlar, setKartaKlar] = useState(0)

  useEffect(() => {
    if (!lib || !ruta.current || karta.current) return
    const g = lib.google
    const m = new lib.maps.Map(ruta.current, {
      center: { lat: 55, lng: 12 }, zoom: 4, styles: KARTSTIL, backgroundColor: '#121110',
      // Utan gräns kunde kartan visa rutor norr om världskartans kant, där
      // Google skriver "Vi har tyvärr inga bilder här".
      restriction: { latLngBounds: KARTGRANS, strictBounds: true },
      disableDefaultUI: true, zoomControl: false, gestureHandling: 'greedy', clickableIcons: false,
    })
    karta.current = m
    m.addListener('zoom_changed', () => ruta.current?.classList.toggle('kf-nara', m.getZoom() >= 9))
    const Nal = nalKlass(g, (slug) => { setVald(slug); setLage('mitt') })
    orter.forEach((o) => { const n = new Nal(o); n.setMap(m); nalar.current[o.slug] = n })
    hemNal.current = (p) => { const n = new Nal(p, true); n.setMap(m); return n }
    g.maps.event.addListenerOnce(m, 'idle', () => setKartaKlar((k) => k + 1))
  }, [lib, orter])

  // Nålarna: namnet alltid för vald och jämförda, och restiden när den är räknad.
  useEffect(() => {
    Object.values(nalar.current).forEach((n) => {
      const s = n.o.slug
      const snabb = snabbastFor(s)
      n.el.classList.toggle('vald', s === vald)
      n.el.classList.toggle('fast', fasta.includes(s))
      n.el.style.display = passar(filter, n.o) || s === vald || fasta.includes(s) ? '' : 'none'
      n.el.setAttribute('aria-label', `${n.o.namn}${snabb ? `, ${restid(snabb.min)}` : ''}`)
      n.el.setAttribute('aria-pressed', String(s === vald))
      n.el.innerHTML = ''
      const b = document.createElement('b')
      b.textContent = n.o.namn
      n.el.appendChild(b)
      if (snabb) {
        const t = document.createElement('span')
        t.textContent = kort(snabb.min)
        n.el.appendChild(t)
      }
    })
  }, [vald, fasta, filter, kartaKlar, snabbastFor])

  // Hemmet och en streckad linje till den valda orten.
  const hemNalObj = useRef(null)
  useEffect(() => {
    const g = lib?.google
    const m = karta.current
    if (!g || !m) return
    hemNalObj.current?.setMap(null)
    linje.current?.setMap(null)
    hemNalObj.current = null
    linje.current = null
    if (!hem) return
    hemNalObj.current = hemNal.current({ lat: hem.lat, lng: hem.lng, slug: '__hem', namn: 'Hem' })
    if (ort) {
      linje.current = new g.maps.Polyline({
        map: m, path: [hem, { lat: ort.lat, lng: ort.lng }], geodesic: true, strokeOpacity: 0, zIndex: 1, clickable: false,
        icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.7, strokeColor: GULD, scale: 2 }, offset: '0', repeat: '12px' }],
      })
    }
  }, [lib, hem, ort, kartaKlar])

  // Kartan visar orterna i filtret, och hemmet om det finns.
  const mobil = useRef(false)
  const lageNu = useRef('mitt')
  useEffect(() => { lageNu.current = lage }, [lage])
  const nedre = (extra) => Math.round(ruta.current.clientHeight * LAGEN[lageNu.current]) + extra
  useEffect(() => {
    const m = karta.current
    const g = lib?.google
    if (!m || !g) return
    mobil.current = window.matchMedia('(max-width: 899px)').matches
    const b = new g.maps.LatLngBounds()
    orter.filter((o) => passar(filter, o)).forEach((o) => b.extend(o))
    if (hem) b.extend(hem)
    m.fitBounds(b, mobil.current ? { top: 64, bottom: nedre(16), left: 20, right: 56 } : 50)
  }, [filter, hem, kartaKlar, lib, orter])

  // På mobilen visar kartan resan: hemmet och den valda orten, ovanför panelen.
  // Det sker när hemmet sätts eller byts. Byts bara orten flyttas kartan
  // först när orten inte syns, så att den som zoomat in får behålla zoomen.
  const senastHem = useRef(null)
  useEffect(() => {
    const m = karta.current
    const g = lib?.google
    if (!m || !g || !ort) return
    const punkt = { lat: ort.lat, lng: ort.lng }
    const nyttHem = hem && hem !== senastHem.current
    senastHem.current = hem
    const b = m.getBounds()
    const syns = b && b.contains(punkt) && (!hem || b.contains(hem))
    if (mobil.current && hem && (nyttHem || !syns)) {
      const r = new g.maps.LatLngBounds()
      r.extend(hem)
      r.extend(punkt)
      m.fitBounds(r, { top: 80, bottom: nedre(30), left: 40, right: 70 })
    } else if (b && !b.contains(punkt)) m.panTo(punkt)
  }, [hem, ort, lib, kartaKlar])

  // ── Bottenpanelen går att dra ────────────────────────────────────────
  const panel = useRef(null)
  const drag = useRef(null)
  const borjaDra = (e) => {
    const el = panel.current
    if (!el || e.button !== 0 || !window.matchMedia('(max-width: 899px)').matches) return
    dragits.current = false
    drag.current = { y: e.clientY, h: el.getBoundingClientRect().height, hel: el.parentElement.getBoundingClientRect().height, flyttat: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const dra = (e) => {
    const d = drag.current
    if (!d) return
    const dy = d.y - e.clientY
    if (Math.abs(dy) > 4) d.flyttat = true
    const h = Math.min(Math.max(d.h + dy, d.hel * 0.18), d.hel * 0.94)
    panel.current.style.transition = 'none'
    panel.current.style.height = `${h}px`
  }
  // Ett tryck utan att dra växlar i onClick, som även skärmläsare skickar.
  const dragits = useRef(false)
  const vaxlaPanel = () => {
    if (dragits.current) { dragits.current = false; return }
    setLage((l) => (l === 'hog' ? 'mitt' : 'hog'))
  }
  const slutaDra = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const el = panel.current
    el.style.transition = ''
    if (!d.flyttat) { el.style.height = ''; return }
    dragits.current = true
    const andel = el.getBoundingClientRect().height / d.hel
    const narmast = Object.entries(LAGEN).sort((a, b) => Math.abs(a[1] - andel) - Math.abs(b[1] - andel))[0][0]
    el.style.height = ''
    setLage(narmast)
  }

  // ── Händelser ────────────────────────────────────────────────────────
  const fast = fasta.includes(vald)
  const vaxla = () => setFasta((f) => (fast ? f.filter((s) => s !== vald) : [...f, vald].slice(-MAX_JAMFOR)))
  const bladdra = (steg) => {
    const lista = synliga.length && (synliga.some((o) => o.slug === vald) || !vald) ? synliga : orter
    if (!lista.length) return
    const i = Math.max(lista.findIndex((o) => o.slug === vald), steg > 0 ? -1 : 0)
    setVald(lista[(i + steg + lista.length) % lista.length].slug)
  }
  // Kalendern får plats: panelen fälls upp på mobilen och rullar bara
  // själv, så att sidan under inte flyttas.
  useEffect(() => {
    if (!kalender) return
    const t = setTimeout(() => {
      const el = panel.current?.querySelector('[role="dialog"]')
      if (!el || !panel.current) return
      const p = panel.current.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      if (r.bottom > p.bottom || r.top < p.top) panel.current.scrollBy({ top: r.top - p.top - 70, behavior: 'smooth' })
    }, 320)
    return () => clearTimeout(t)
  }, [kalender])
  const oppnaKalender = () => {
    setKalender(true)
    if (window.matchMedia('(max-width: 899px)').matches) setLage('hog')
  }
  const datumKnapp = useRef(null)
  const stangKalender = useCallback(() => { setKalender(false); datumKnapp.current?.focus() }, [])
  const byttFilter = (k) => {
    setFilter(k)
    const forsta = orter.filter((o) => passar(k, o))
    if (vald && !forsta.some((o) => o.slug === vald) && forsta.length) {
      setVald(hem ? forsta.reduce((a, b) => (avstandKm(hem, a) <= avstandKm(hem, b) ? a : b)).slug : forsta[0].slug)
    }
  }

  const helaResan = (slug, nattagQ = false) => {
    const q = new URLSearchParams()
    if (hem) q.set('fran', franParam(hem))
    if (datumValt) q.set('dag', dit)
    if (datumValt && hemDag) q.set('hem', hemresa)
    if (antal !== 2) q.set('antal', String(antal))
    // Nattåget: tåg som färdsätt och avresa på kvällen.
    // Hem går SJ:s nattåg från Åre på kvällen, så hemtiden blir 19.00.
    if (nattagQ) { q.set('satt', 'tag'); q.set('tid', '21:30'); if (slug === 'are') q.set('hemtid', '19:00') }
    return `/resa/${slug}?${q}`
  }

  // ── Delar ────────────────────────────────────────────────────────────
  const Formular = (
    <div style={{ display: 'grid', gap: 10 }}>
      <AdressFalt
        key={adressNr}
        id="kf-fran"
        label="Från"
        placeholder="Din adress eller ort"
        varde={hem}
        onVal={(p) => {
          setHem(p)
          // Utan datum öppnas kalendern direkt, så att nästa steg syns.
          if (p && !datumValt) oppnaKalender()
          else if (p) setAndrar(false)
        }}
        lib={lib}
        laddaLib={starta}
        position
        rullaUpp={false}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 96px', gap: 10 }}>
        <div className="resa-falt">
          <span className="kf-etikett" id="kf-datum-etikett">Datum</span>
          <button type="button" ref={datumKnapp} className="resa-input resa-datumknapp" aria-labelledby="kf-datum-etikett kf-datum-text" aria-haspopup="dialog" aria-expanded={kalender} onClick={() => (kalender ? setKalender(false) : oppnaKalender())}>
            <span style={{ color: GULD, display: 'grid' }}><Kalenderikon /></span>
            <span id="kf-datum-text" style={datumValt ? undefined : { color: GULD }}>{datumValt ? datumSpann(dit, hemresa) : 'Välj datum'}</span>
          </button>
        </div>
        <div className="resa-falt">
          <span className="kf-etikett" id="kf-antal-etikett" onClick={fokuseraValjare}>Resenärer</span>
          <Valjare etikettId="kf-antal-etikett" value={antal} onChange={setAntal} alternativ={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: String(n) }))} />
        </div>
      </div>
      {kalender && (
        <Kalender
          dit={dit}
          hem={hemresa}
          min={idagSv()}
          onKlar={(a, b) => { setDit(a); setHemDag(b); if (!datumValt) setAndrar(true); setDatumValt(true); stangKalender() }}
          onAvbryt={stangKalender}
          rulla={false}
        />
      )}
    </div>
  )

  const resor = resorFor(vald)
  const snabbast = resor && SATT.every((s) => resor[s] !== undefined) ? snabbastSatt(resor, SATT) : null

  const rad = (s) => {
    const r = resor?.[s]
    const basta = snabbast === s && kanTas(r)
    let under = ''
    if (r && !r.saknas) {
      if (s === 'bil') {
        const k = kostnad(r, { vuxna: antal, land: ort.land }, null, kurser)
        under = `${r.pauser?.some((p) => p.natt) ? 'en natt på vägen, ' : ''}${k.rader.length > 1 ? 'bränsle och avgifter' : 'bränsle'} cirka ${heltal(Math.round(k.perPerson / 10) * 10)} kr per person enkel väg${k.bilar > 1 ? ` med ${k.bilar} bilar` : ''}`
      } else if (s === 'tag') {
        under = `${r.byten ? `${r.byten} ${r.byten === 1 ? 'byte' : 'byten'}` : 'utan byte'}, priset står hos tåg- och bussbolagen`
      } else {
        const pris = r.flyget?.pris
        under = [
          Number.isFinite(pris) ? `från ${heltal(Math.round(pris))} kr per person, enkel väg` : 'priset står hos flygbolaget',
          r.tidigare ? 'du behöver åka före 07.00' : null,
          r.flyget?.narliggande ? 'flyget går en annan dag' : null,
        ].filter(Boolean).join(', ')
      }
    }
    return (
      <div key={s} className="kf-rad">
        <span style={{ display: 'grid', placeItems: 'center', color: basta ? GULD : 'rgba(240,236,228,0.75)' }}><Ikon satt={s} storlek={18} /></span>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
            {SATTNAMN[s]}
            {basta && <span className="resa-bricka">Först framme</span>}
          </span>
          <span style={{ display: 'block', fontSize: 14, lineHeight: 1.4, color: DOV }}>
            {r === undefined ? 'Räknar …' : r.saknas ? r.saknas : under}
            {r?.fel && <> <button type="button" className="kf-textknapp" onClick={forsokIgen}>Försök igen</button></>}
          </span>
        </span>
        <span style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums', textAlign: 'right', whiteSpace: 'nowrap', color: r === undefined ? DOV : TEXT }}>
          {r === undefined ? <span className="kf-laddar" aria-hidden="true" /> : r.saknas ? '–' : restid(r.min)}
        </span>
      </div>
    )
  }

  const uppLast = !hem || !lib || !ort || !datumValt ? '' : !resor || SATT.some((k) => resor[k] === undefined) ? `Räknar resan till ${ort?.namn}.` : snabbast && kanTas(resor[snabbast]) ? `${ort?.namn}: ${SATTNAMN[snabbast].toLowerCase()} är först framme, ${restid(resor[snabbast].min)}.` : `${ort?.namn}: restiderna är klara.`

  const OrtKort = ort && (
    <section aria-labelledby="kf-ortnamn">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div className="kf-etikett">{landNamn(ort.land)}</div>
          <h2 id="kf-ortnamn" className="kf-ortnamn" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 32, lineHeight: 1.05, margin: '2px 0 0', letterSpacing: '0.02em' }}>{ort.namn}</h2>
        </div>
        <span style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button type="button" aria-label="Förra orten" onClick={() => bladdra(-1)} className="kf-runda"><Pil vanster /></button>
          <button type="button" aria-label="Nästa ort" onClick={() => bladdra(1)} className="kf-runda"><Pil /></button>
        </span>
      </div>

      <span aria-live="polite" className="kf-dold">{uppLast}</span>
      {hem && !datumValt ? (
        <p style={{ margin: '8px 0 4px', color: DOV, fontSize: 14, lineHeight: 1.55 }}>
          Välj datum ovanför, så räknas resan hit med bil, tåg och flyg.
        </p>
      ) : hem ? (
        <>
          {/* Var och när står på en rad under ortnamnet; Ändra öppnar formuläret. */}
          <button type="button" className="kf-datumrad kf-textrad" onClick={() => { setAndrar(true); setLage('hog'); if (panel.current) panel.current.scrollTop = 0 }} aria-label={`Ändra resan: från ${hem.namn}, avresa ${visaDag(svenskTid(dit, AVRESA))} klockan 07.00, ${antal} ${antal === 1 ? 'resenär' : 'resenärer'}`}>
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Från {hem.namn} · {visaDag(svenskTid(dit, AVRESA))} kl. 07.00 · {antal} {antal === 1 ? 'resenär' : 'resenärer'}</span>
            <span style={{ color: GULD, flexShrink: 0 }}>Ändra</span>
          </button>
          {nattag(ort.slug, hem, dit) && (
            <p style={{ margin: '6px 0 2px', color: DOV, fontSize: 14, lineHeight: 1.5 }}>
              Nattåg finns också: du åker på kvällen och vaknar i {ort.namn}.{' '}
              <Link href={helaResan(ort.slug, true)} style={{ color: GULD, textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>Visa resan med nattåget ›</Link>
            </p>
          )}
          {lib ? SATT.map((s) => rad(s)) : (
            <button type="button" className="resa-knapp" style={{ width: '100%', margin: '8px 0' }} onClick={() => starta().catch(() => {})} disabled={laddar}>
              {laddar ? 'Laddar …' : 'Räkna resan hit'}
            </button>
          )}
        </>
      ) : (
        <p style={{ margin: '8px 0 4px', color: DOV, fontSize: 14, lineHeight: 1.55 }}>
          Skriv var du bor, så räknas resan hit med bil, tåg och flyg.
          {ort.flygplats && <> Flyger du landar du i {ort.flygplats}{ort.transfer ? `, ungefär ${langd(ort.transfer)} från orten` : ''}.</>}
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button type="button" onClick={vaxla} aria-pressed={fast} className="kf-knapp" style={{ flex: 1, borderColor: fast ? GULD : undefined, color: fast ? GULD : TEXT }}>
          {fast ? 'Med i jämförelsen' : `Jämför${fasta.length >= MAX_JAMFOR ? ' (byter ut den första)' : ''}`}
        </button>
        <Link href={helaResan(ort.slug)} className="kf-knapp kf-guld" style={{ flex: 1.3 }}>Visa hela resan ›</Link>
      </div>
    </section>
  )

  const Jamfor = fasta.length > 0 && (
    <section aria-labelledby="kf-jamfor" style={{ marginTop: 22 }}>
      <h3 id="kf-jamfor" className="kf-etikett" style={{ margin: '0 0 8px', fontWeight: 600 }}>Jämför ({fasta.length} av {MAX_JAMFOR})</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5, fontVariantNumeric: 'tabular-nums', tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <td style={{ width: 70 }} />
            {fasta.map((s) => (
              <th key={s} scope="col" style={{ textAlign: 'left', padding: '0 4px 6px', borderBottom: `1px solid ${LINJE}`, fontWeight: 600 }}>
                <button type="button" onClick={() => setVald(s)} className="kf-namnknapp" style={{ color: s === vald ? GULD : TEXT }}>{perSlug[s].namn}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SATT.map((k) => {
            const varden = fasta.map((s) => { const r = resorFor(s)?.[k]; return r && !r.saknas ? r.min : null })
            // Guld bara för en resa man kan ta: inte ett flyg en annan dag eller före 07.00.
            const minst = Math.min(...fasta.map((s, i) => (kanTas(resorFor(s)?.[k]) ? varden[i] : null)).filter((v) => v != null))
            return (
              <tr key={k}>
                <th scope="row" style={{ textAlign: 'left', fontWeight: 400, color: DOV, padding: '8px 0', borderBottom: `1px solid ${LINJE}` }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Ikon satt={k} storlek={15} />{k === 'tag' ? 'Tåg' : SATTNAMN[k]}</span>
                </th>
                {fasta.map((s, i) => {
                  const r = resorFor(s)?.[k]
                  const v = varden[i]
                  return (
                    <td key={s} style={{ padding: '8px 4px', borderBottom: `1px solid ${LINJE}`, color: v != null && v === minst && kanTas(r) && fasta.length > 1 ? GULD : r === undefined ? DOV : TEXT }}>
                      {!hem || !lib ? '' : r === undefined ? (resorFor(s) ? '…' : '') : v == null ? '–' : `${kort(v)}${kanTas(r) ? '' : '*'}`}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!hem && <p style={{ margin: '8px 0 0', fontSize: 14, color: DOV }}>Restiderna visas när du skrivit din adress.</p>}
      {hem && fasta.some((s) => SATT.some((k) => { const r = resorFor(s)?.[k]; return r && !r.saknas && !kanTas(r) })) && (
        <p style={{ margin: '8px 0 0', fontSize: 14, color: DOV }}>* Flyget går en annan dag eller kräver att du åker före 07.00.</p>
      )}
    </section>
  )

  const Lista = (
    <section aria-labelledby="kf-lista" style={{ marginTop: 24 }}>
      <h3 id="kf-lista" className="kf-etikett" style={{ margin: '0 0 6px', fontWeight: 600 }}>{hem ? 'Närmast dig, fågelvägen' : 'Alla orter'}</h3>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {synliga.map((o) => (
          <li key={o.slug}>
            <button type="button" onClick={() => { setVald(o.slug); if (panel.current) panel.current.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-current={o.slug === vald ? 'true' : undefined} className="kf-listrad" style={{ color: o.slug === vald ? GULD : TEXT }}>
              <span>{o.namn}{fasta.includes(o.slug) && <span style={{ color: GULD }}> ·  jämförs</span>}</span>
              <span style={{ color: DOV }}>{hem ? `${heltal(Math.round(o.km / 10) * 10)} km` : landNamn(o.land)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p style={{ margin: '18px 0 0', fontSize: 14 }}>
        <Link href="/nattaget-till-alperna" style={{ color: GULD, textDecoration: 'none' }}>Nattåg till Alperna: tider och priser ›</Link>
      </p>
    </section>
  )

  const Filter = (
    <div className="kf-filter" role="group" aria-label="Visa orter i">
      {filterLista.map(([k, n]) => (
        <button key={k} type="button" onClick={() => byttFilter(k)} aria-pressed={filter === k} className={`kf-chip${filter === k ? ' vald' : ''}`}>{n}</button>
      ))}
    </div>
  )

  return (
    <main className={`kf kf-${lage}`}>
      <style>{CSS + KF_CSS}</style>
      <div className="kf-filterplats">{Filter}</div>
      <aside ref={panel} className="kf-panel" aria-label="Resan">
        <button
          type="button"
          className="kf-handtag"
          onPointerDown={borjaDra}
          onPointerMove={dra}
          onPointerUp={slutaDra}
          onPointerCancel={slutaDra}
          onClick={vaxlaPanel}
          aria-label={lage === 'hog' ? 'Visa mer av kartan' : 'Visa mer av resan'}
          aria-expanded={lage === 'hog'}
        >
          <span />
        </button>
        <h1 className="kf-rubrik">Resan till skidorten</h1>
        <p className="kf-ingress">Välj ort på kartan, skriv var du bor och jämför bil, tåg och flyg till upp till tre orter.</p>
        {hem && datumValt && !andrar ? null : Formular}
        {hem && datumValt && andrar && !kalender && <button type="button" className="resa-lank" onClick={() => setAndrar(false)}>Klar ›</button>}
        {(!hem || !datumValt || andrar) && <div style={{ height: 22 }} />}
        {OrtKort || (
          <section aria-labelledby="kf-ingen-ort">
            <h2 id="kf-ingen-ort" style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 26, lineHeight: 1.1, margin: 0, letterSpacing: '0.02em' }}>Välj skidort</h2>
            <p style={{ margin: '6px 0 0', color: DOV, fontSize: 14, lineHeight: 1.55 }}>
              Tryck på en ort på kartan eller i listan nedanför{hem ? ', närmast dig först' : ''}.
            </p>
          </section>
        )}
        {Jamfor}
        {Lista}
        <p style={{ margin: '22px 0 0', fontSize: 11.5, lineHeight: 1.6, color: 'rgba(240,236,228,0.4)' }}>
          Vägar, tåg och bussar: Google Maps. Flyg: Ignav och Aviasales via Travelpayouts. Restiden räknas dörr till dörr med avresa 07.00.
          {lib && <> <button type="button" onClick={glomKartan} className="kf-textknapp" style={{ color: 'inherit' }}>Visa inte kartan direkt nästa gång</button></>}
        </p>
      </aside>
      <div className="kf-karta">
        <div ref={ruta} style={{ position: 'absolute', inset: 0 }} />
        {!lib && (
          <div className="kf-tom">
            <div style={{ maxWidth: 320, textAlign: 'center' }}>
              <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.55, color: DOV }}>
                Kartan kommer från Google, som kan sätta kakor när den laddas. Valet sparas i den här webbläsaren, så att kartan visas direkt nästa gång.
              </p>
              <button type="button" className="resa-knapp" onClick={() => starta().catch(() => {})} disabled={laddar}>{laddar ? 'Laddar kartan …' : 'Visa kartan'}</button>
              {googleFel && <p role="alert" style={{ margin: '12px 0 0', fontSize: 14, color: '#e8a0a0' }}>{googleFel}</p>}
            </div>
          </div>
        )}
        {lib && <div className="kf-zoom"><Zoom karta={karta} /></div>}
      </div>

    </main>
  )
}

/** Nålarna är egna knappar ovanpå Googles karta, i Alpkolls färger. */
function nalKlass(g, valj) {
  return class extends g.maps.OverlayView {
    constructor(o, hemma) {
      super()
      this.o = o
      this.el = document.createElement(hemma ? 'div' : 'button')
      this.el.className = hemma ? 'kf-hem' : 'kf-nal'
      if (hemma) {
        this.el.textContent = 'Hem'
        this.el.setAttribute('aria-hidden', 'true')
      } else {
        this.el.type = 'button'
        this.el.onclick = (e) => { e.stopPropagation(); valj(o.slug) }
      }
    }
    onAdd() { this.getPanes().overlayMouseTarget.appendChild(this.el) }
    draw() {
      const p = this.getProjection()?.fromLatLngToDivPixel(new g.maps.LatLng(this.o.lat, this.o.lng))
      if (!p) return
      this.el.style.left = `${p.x}px`
      this.el.style.top = `${p.y}px`
    }
    onRemove() { this.el.remove() }
  }
}

function Kalenderikon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
}
function Pil({ vanster = false }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={vanster ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
}

const KF_CSS = `
.kf { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 440px; height: calc(100vh - 84px); margin-top: 84px; font-family: var(--font-body); color: #f0ece4; }
.kf-karta { position: relative; overflow: hidden; background: #121110; order: 1; }
.kf-panel { order: 2; }
.kf-tom { position: absolute; inset: 0; display: grid; place-items: center; padding: 24px; z-index: 2;
  background: radial-gradient(ellipse at 50% 40%, rgba(212,165,116,0.08), transparent 60%), #121110; }
.kf-filterplats { position: absolute; top: 16px; left: 16px; right: 456px; z-index: 6; pointer-events: none; }
.kf-textknapp { background: none; border: 0; padding: 0; font: inherit; color: #D4A574; text-decoration: underline; cursor: pointer; }
.kf-textknapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.kf-filter { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; pointer-events: auto; width: max-content; max-width: 100%; }
@media (max-width: 420px) { .kf-filter { padding-right: 28px; -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent); } }
.kf-filter::-webkit-scrollbar { display: none; }
.kf-chip { flex-shrink: 0; border: 1px solid rgba(240,236,228,0.16); background: rgba(28,26,23,0.94); color: #f0ece4; border-radius: 999px; padding: 8px 13px; font: 500 13px var(--font-body); cursor: pointer; white-space: nowrap; }
.kf-chip.vald { background: #f0ece4; color: #121110; border-color: #f0ece4; }
.kf-chip:focus-visible, .kf-knapp:focus-visible, .kf-runda:focus-visible, .kf-listrad:focus-visible, .kf-namnknapp:focus-visible, .kf-handtag:focus-visible, .kf-nal:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.kf-zoom { position: absolute; right: 20px; bottom: 44px; width: 42px; height: 82px; z-index: 5; }
.kf-panel { background: #151412; border-left: 1px solid rgba(240,236,228,0.08); padding: 22px 24px 28px; overflow-y: auto; overscroll-behavior: contain; }
.kf-handtag { display: none; }
.kf-textrad { all: unset; box-sizing: border-box; width: 100%; display: flex; justify-content: space-between; gap: 10px; cursor: pointer; margin: 6px 0 6px; font-size: 13.5px; color: rgba(240,236,228,0.55); }
.kf-textrad:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.kf-dold { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.kf-rubrik { font-family: var(--font-heading); font-weight: 400; font-size: 15px; letter-spacing: .14em; text-transform: uppercase; color: #D4A574; margin: 0 0 4px; }
.kf-ingress { margin: 0 0 16px; font-size: 13.5px; line-height: 1.55; color: rgba(240,236,228,0.55); }
.kf-etikett { font-family: var(--font-body); font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
.kf-rad { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid rgba(240,236,228,0.1); }
.kf-runda { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 999px; border: 1px solid rgba(240,236,228,0.18); background: none; color: #f0ece4; cursor: pointer; }
.kf-knapp { height: 44px; display: grid; place-items: center; border-radius: 8px; border: 1px solid rgba(240,236,228,0.25); background: none; color: #f0ece4; font: 600 14px var(--font-body); cursor: pointer; text-decoration: none; padding: 0 10px; text-align: center; }
.kf-guld { background: #D4A574; border-color: #D4A574; color: #121110 !important; }
.kf-namnknapp { all: unset; cursor: pointer; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kf-listrad { all: unset; box-sizing: border-box; width: 100%; cursor: pointer; display: flex; justify-content: space-between; gap: 10px; padding: 9px 0; border-top: 1px solid rgba(240,236,228,0.08); font-size: 14px; }
.kf-listrad:hover { color: #D4A574 !important; }
.kf-laddar { display: inline-block; width: 56px; height: 12px; border-radius: 6px; background: linear-gradient(90deg, rgba(240,236,228,0.06), rgba(240,236,228,0.16), rgba(240,236,228,0.06)); background-size: 200% 100%; animation: kf-glans 1.2s linear infinite; }
@keyframes kf-glans { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .kf-laddar { animation: none; } }

.kf-nal { position: absolute; transform: translate(-50%, -50%); display: flex; gap: 6px; align-items: center; white-space: nowrap; padding: 0; width: 12px; height: 12px; border-radius: 999px; border: 2px solid #121110; background: #D4A574; color: #f0ece4; font: 500 12px var(--font-body); cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.5); }
.kf-nal::before { content: ''; position: absolute; inset: -12px; }
.kf-nal b, .kf-nal span { display: none; font-weight: 500; }
.kf-nal span { color: #D4A574; font-variant-numeric: tabular-nums; }
.kf-nal:hover, .kf-nal:focus-visible, .kf-nal.fast, .kf-nal.vald, .kf-nara .kf-nal { width: auto; height: auto; padding: 5px 9px; background: #1c1a17; border: 1px solid rgba(240,236,228,.18); transform: translate(-50%, -100%); z-index: 4; }
.kf-nal:hover b, .kf-nal:hover span, .kf-nal:focus-visible b, .kf-nal:focus-visible span, .kf-nal.fast b, .kf-nal.fast span, .kf-nal.vald b, .kf-nal.vald span, .kf-nara .kf-nal b, .kf-nara .kf-nal span { display: inline; }
.kf-nal.fast { border-color: #D4A574; z-index: 6; }
.kf-nal.vald { background: #D4A574; color: #121110; z-index: 10; }
.kf-nal.vald span { color: #121110; }
.kf-hem { position: absolute; transform: translate(-50%, -50%); padding: 4px 8px; border-radius: 999px; background: #f0ece4; color: #121110; font: 600 11px var(--font-body); letter-spacing: .04em; box-shadow: 0 2px 8px rgba(0,0,0,.5); pointer-events: none; }

@media (max-width: 899px) {
  .kf { display: block; position: relative; height: calc(100dvh - 84px - 72px); min-height: 480px; }
  .kf-karta { position: absolute; inset: 0; }
  .kf-filterplats { top: 10px; left: 12px; right: 12px; z-index: 9; }
  .kf-hog .kf-filterplats { display: none; }
  .kf-zoom { right: 12px; top: 56px; bottom: auto; }
  .kf-panel { position: absolute; left: 0; right: 0; bottom: 0; height: 55%; z-index: 8; border-left: 0; border-radius: 18px 18px 0 0; padding: 0 18px 24px; box-shadow: 0 -10px 30px rgba(0,0,0,.5); transition: height .25s ease; }
  .kf-lag .kf-panel { height: 30%; }
  .kf-hog .kf-panel { height: 90%; }
  .kf-handtag { display: block; position: sticky; top: 0; z-index: 3; width: calc(100% + 36px); margin: 0 -18px 4px; height: 30px; border: 0; background: #151412; cursor: grab; touch-action: none; }
  .kf-handtag span { display: block; width: 40px; height: 4px; border-radius: 2px; background: rgba(240,236,228,.3); margin: 0 auto; }
  .kf-tom { bottom: 55%; }
  .kf-lag .kf-tom { bottom: 30%; }
  .kf-hog .kf-tom { bottom: 90%; }
  .kf-ortnamn { font-size: 26px !important; }
  .kf-datumrad { font-size: 12.5px !important; margin: 2px 0 4px !important; }
  .kf-rad { padding: 8px 0; gap: 10px; }
  .kf-rad > span:nth-child(2) > span:last-child { font-size: 12.5px !important; }
  .kf-runda { width: 34px; height: 34px; }
  .kf-rubrik, .kf-ingress { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
}
@media (max-width: 899px) and (prefers-reduced-motion: reduce) { .kf-panel { transition: none; } }
`
