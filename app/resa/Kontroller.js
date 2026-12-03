'use client'
// Egna kontroller i Alpkolls stil för kartan och datumen: zoomknappar i
// stället för Googles vita och en svensk datumväljare i stället för
// webbläsarens. Används av reseplaneraren och kartsidan.

import { useEffect, useId, useRef, useState } from 'react'

const GULD = '#D4A574'
const TEXT = '#f0ece4'
const DOV = 'rgba(240,236,228,0.55)'

const MANADER = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
const MAN_KORT = ['jan', 'feb', 'mars', 'apr', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec']
const VECKODAG = ['sön', 'mån', 'tis', 'ons', 'tors', 'fre', 'lör']
const dagNr = (d) => Number(d.slice(8, 10))
const manNr = (d) => Number(d.slice(5, 7)) - 1
const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)
const veckodag = (d) => VECKODAG[new Date(`${d}T12:00:00Z`).getUTCDay()]

/** "lör 20 feb", eller kort "20 feb". */
export function datumKort(d, medDag = true) {
  return `${medDag ? `${veckodag(d)} ` : ''}${dagNr(d)} ${MAN_KORT[manNr(d)]}`
}

/** ISO-veckans nummer för ett datum i UTC. */
function veckonummer(t) {
  const d = new Date(t)
  const tor = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)))
  const forstaTor = new Date(Date.UTC(tor.getUTCFullYear(), 0, 4))
  return 1 + Math.round(((tor - forstaTor) / 86400000 - 3 + ((forstaTor.getUTCDay() + 6) % 7)) / 7)
}

/** Månaden som rader med veckonummer: [{ nr, dagar: [null, null, 1, 2, …] }]. */
function veckor(ar, man, tomma, antal) {
  const celler = [...Array(tomma).fill(null), ...Array.from({ length: antal }, (_, i) => i + 1)]
  while (celler.length % 7) celler.push(null)
  const rader = []
  for (let i = 0; i < celler.length; i += 7) {
    const dagar = celler.slice(i, i + 7)
    rader.push({ nr: veckonummer(Date.UTC(ar, man, dagar.find(Boolean))), dagar })
  }
  return rader
}

/** "lör 20 – lör 27 feb" eller över månadsskifte "fre 26 feb – fre 5 mars". */
export function datumSpann(a, b) {
  if (!b) return datumKort(a)
  return manNr(a) === manNr(b) ? `${veckodag(a)} ${dagNr(a)} – ${datumKort(b)}` : `${datumKort(a)} – ${datumKort(b)}`
}

/** Zoomknappar för en Google-karta, i Alpkolls mörka stil. */
export function Zoom({ karta, style }) {
  const steg = (n) => { const m = karta.current; if (m) m.setZoom(m.getZoom() + n) }
  const k = { width: 40, height: 40, display: 'grid', placeItems: 'center', background: 'rgba(28,26,23,0.94)', color: TEXT, border: 0, cursor: 'pointer', padding: 0 }
  const ikon = (plus) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14" />{plus && <path d="M12 5v14" />}
    </svg>
  )
  return (
    <div style={{ position: 'absolute', zIndex: 5, display: 'grid', borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(240,236,228,0.16)', boxShadow: '0 4px 14px rgba(0,0,0,.45)', ...style }}>
      <button type="button" aria-label="Zooma in" onClick={() => steg(1)} style={{ ...k, borderBottom: '1px solid rgba(240,236,228,0.1)' }}>{ikon(true)}</button>
      <button type="button" aria-label="Zooma ut" onClick={() => steg(-1)} style={k}>{ikon(false)}</button>
    </div>
  )
}

/**
 * Svensk datumväljare för avresa och hemresa. En månad i taget, veckan
 * börjar på måndag. Första trycket väljer avresan, andra hemresan, och
 * dagarna emellan markeras. Valet gäller först när läsaren trycker Klar;
 * Esc stänger utan att ändra något.
 */
/** Skidsäsongens månader, december till april (0 = januari). */
const SASONG = [11, 0, 1, 2, 3]

export function Kalender({ dit, hem, min, onKlar, onAvbryt, rulla = true }) {
  // Står sidan öppen över midnatt kan avresan ha passerat. Då börjar valet
  // på i dag och läsaren väljer hemresan på nytt, i stället för att resan
  // tyst blir kortare.
  const passerad = min && dit < min
  const start = passerad ? min : dit
  const [a, setA] = useState(start)
  const [b, setB] = useState(!passerad && hem && hem > start ? hem : null)
  const [valjer, setValjer] = useState(passerad ? 'hem' : 'dit')
  const [visa, setVisa] = useState(() => ({ y: Number(start.slice(0, 4)), m: manNr(start) }))
  const ruta = useRef(null)

  useEffect(() => {
    // Hela kalendern ska synas, även ovanför bottenmenyn på mobilen.
    if (rulla) ruta.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    ruta.current?.querySelector('[data-dag][aria-pressed="true"]')?.focus({ preventScroll: true })
    // Esc stänger bara när fokus är i kalendern (eller ingenstans), inte
    // när läsaren trycker Esc i ett annat fält.
    const esc = (e) => {
      const f = document.activeElement
      if (e.key === 'Escape' && (!f || f === document.body || ruta.current?.contains(f))) onAvbryt()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onAvbryt, rulla])

  const forsta = new Date(Date.UTC(visa.y, visa.m, 1))
  const tomma = (forsta.getUTCDay() + 6) % 7
  const antal = new Date(Date.UTC(visa.y, visa.m + 1, 0)).getUTCDate()
  const flytta = (n) => setVisa(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }))
  const forstaManad = min && visa.y * 12 + visa.m <= Number(min.slice(0, 4)) * 12 + manNr(min)
  const valj = (d) => {
    if (valjer === 'dit' || d <= a) { setA(d); setB(null); setValjer('hem') } else { setB(d); setValjer('dit') }
  }
  const natter = b ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) : 0
  const pil = (bak) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={bak ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
  const runda = { width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: 999, border: '1px solid rgba(240,236,228,0.16)', background: 'none', color: TEXT, cursor: 'pointer', padding: 0 }

  return (
    <div ref={ruta} role="dialog" aria-label="Välj datum för avresa och hemresa" style={{ scrollMarginBottom: 96, background: '#151412', border: '1px solid rgba(240,236,228,0.14)', borderRadius: 16, padding: '14px 14px 12px', boxShadow: '0 12px 32px rgba(0,0,0,.55)', maxWidth: 420, fontFamily: 'var(--font-body)', color: TEXT }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {[['dit', 'Avresa', a], ['hem', 'Hemresa', b]].map(([k, n, v]) => (
          <button key={k} type="button" onClick={() => setValjer(k)} aria-pressed={valjer === k}
            style={{ flex: 1, textAlign: 'left', padding: '7px 10px', borderRadius: 10, cursor: 'pointer', background: valjer === k ? 'rgba(212,165,116,0.12)' : 'none', border: `1px solid ${valjer === k ? GULD : 'rgba(240,236,228,0.12)'}`, color: TEXT, fontFamily: 'inherit' }}>
            <span style={{ display: 'block', fontSize: 10.5, letterSpacing: '0.1em', color: DOV }}>{n.toUpperCase()}</span>
            <span style={{ fontSize: 14 }}>{v ? datumKort(v) : 'Välj dag'}</span>
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <button type="button" aria-label="Förra månaden" onClick={() => flytta(-1)} disabled={forstaManad} style={{ ...runda, opacity: forstaManad ? 0.3 : 1 }}>{pil(true)}</button>
        <span aria-live="polite" style={{ fontSize: 15, fontWeight: 600 }}>{MANADER[visa.m].replace(/^./, (c) => c.toUpperCase())} {visa.y}</span>
        <button type="button" aria-label="Nästa månad" onClick={() => flytta(1)} style={runda}>{pil(false)}</button>
      </div>
      {/* Skidsäsongen ligger ofta några månader bort: ett tryck i stället för många pilklick. */}
      <div role="group" aria-label="Gå till månad" style={{ display: 'flex', gap: 4, margin: '0 0 10px', width: 0, minWidth: '100%' }}>
        {SASONG.map((m) => {
          const ar = min ? Number(min.slice(0, 4)) + (m < manNr(min) ? 1 : 0) : visa.y
          const har = visa.y === ar && visa.m === m
          return (
            <button key={m} type="button" onClick={() => setVisa({ y: ar, m })} aria-pressed={har}
              style={{ flex: '1 1 0', minWidth: 0, minHeight: 36, padding: 0, borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, background: har ? 'rgba(212,165,116,0.12)' : 'none', border: `1px solid ${har ? GULD : 'rgba(240,236,228,0.16)'}`, color: har ? GULD : TEXT }}>
              {MANADER[m].slice(0, 3).replace(/^./, (c) => c.toUpperCase())}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '24px repeat(7, minmax(0, 1fr))', rowGap: 2, textAlign: 'center' }}>
        <span aria-hidden="true" style={{ fontSize: 10.5, color: DOV, padding: '4px 0' }}>v.</span>
        {['M', 'T', 'O', 'T', 'F', 'L', 'S'].map((d, i) => <span key={i} aria-hidden="true" style={{ fontSize: 12, color: DOV, padding: '4px 0', letterSpacing: '0.06em' }}>{d}</span>)}
        {veckor(visa.y, visa.m, tomma, antal).flatMap(({ nr, dagar }) => [
          // Veckonumret står först på raden: sportlovet sägs i veckor.
          <span key={`v${nr}-${dagar.find(Boolean)}`} aria-hidden="true" style={{ display: 'grid', placeItems: 'center', fontSize: 12, color: DOV, fontVariantNumeric: 'tabular-nums' }}>{nr}</span>,
          ...dagar.map((dagNr, i) => {
            if (!dagNr) return <span key={`t${nr}-${i}`} />
            const d = iso(visa.y, visa.m, dagNr)
            const ande = d === a || d === b
            const mellan = b && d > a && d < b
            const forbi = min && d < min
            return (
              <span key={d} style={{ display: 'grid', placeItems: 'center', background: mellan || (ande && b) ? 'rgba(212,165,116,0.14)' : 'none', borderRadius: b && d === a ? '999px 0 0 999px' : d === b ? '0 999px 999px 0' : 0 }}>
                <button type="button" data-dag disabled={forbi} onClick={() => valj(d)} aria-pressed={ande} aria-label={`${datumKort(d)} ${visa.y}, vecka ${nr}`}
                  style={{ width: '100%', maxWidth: 44, height: 44, minWidth: 0, borderRadius: 999, border: 0, padding: 0, cursor: forbi ? 'default' : 'pointer', fontSize: 16, fontFamily: 'inherit', fontVariantNumeric: 'tabular-nums', background: ande ? GULD : 'none', color: ande ? '#121110' : forbi ? 'rgba(240,236,228,0.3)' : TEXT, fontWeight: ande ? 600 : 400 }}>
                  {dagNr}
                </button>
              </span>
            )
          }),
        ])}
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 14.5, color: DOV }}>
        Sportlov? <a href="/sportlov" target="_blank" rel="noopener" style={{ color: GULD, textDecoration: 'none' }}>Se vilken vecka din kommun har ›</a>
      </p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10 }}>
        <span style={{ fontSize: 14.5, color: DOV }}>{b ? `${natter} ${natter === 1 ? 'natt' : 'nätter'}` : 'Välj dagen du åker hem'}</span>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" onClick={onAvbryt} style={{ height: 44, padding: '0 16px', borderRadius: 8, border: '1px solid rgba(240,236,228,0.16)', background: 'none', color: TEXT, cursor: 'pointer', fontFamily: 'inherit' }}>Avbryt</button>
          <button type="button" onClick={() => onKlar(a, b)} disabled={!b} style={{ height: 44, padding: '0 22px', borderRadius: 8, border: 0, background: b ? GULD : 'rgba(212,165,116,0.3)', color: '#121110', fontWeight: 600, cursor: b ? 'pointer' : 'default', fontFamily: 'inherit' }}>Klar</button>
        </span>
      </div>
    </div>
  )
}

/**
 * En lista i Alpkolls stil i stället för webbläsarens <select> och
 * tidsväljare (Fabian 2026-12-03: Windows visade en blå klockruta och en vit
 * lista med fel typsnitt). Byggd som en "select-only combobox" enligt WAI-ARIA:
 * fokus stannar på knappen, pilar/Home/End/PageUp/PageDown flyttar, Enter
 * eller mellanslag väljer, Escape stänger, och skriver man "07" hoppar den
 * till 07.00, som en vanlig lista.
 */
export function Valjare({ value, alternativ, onChange, etikett, etikettId, className = '', disabled = false, ikon = null }) {
  const id = useId()
  const [oppen, setOppen] = useState(false)
  // Listan öppnas uppåt när det inte får plats under knappen, t.ex. längst ner i kartpanelen.
  const [lage, setLage] = useState({ upp: false, max: 264 })
  const valtIndex = alternativ.findIndex((a) => a.value === value)
  const [aktiv, setAktiv] = useState(Math.max(0, valtIndex))
  const knapp = useRef(null)
  const lista = useRef(null)
  const ruta = useRef(null)
  const centrera = useRef(false)
  const sokord = useRef({ text: '', tid: 0 })

  if (process.env.NODE_ENV !== 'production' && !etikett && !etikettId) console.warn('Valjare saknar etikett eller etikettId')

  useEffect(() => {
    if (!oppen) return
    const ute = (e) => { if (!ruta.current?.contains(e.target)) setOppen(false) }
    const stang = () => setOppen(false)
    document.addEventListener('pointerdown', ute)
    window.addEventListener('resize', stang)
    return () => { document.removeEventListener('pointerdown', ute); window.removeEventListener('resize', stang) }
  }, [oppen])

  useEffect(() => {
    if (!oppen) return
    const el = lista.current?.querySelector(`[data-i="${aktiv}"]`)
    if (el) el.scrollIntoView({ block: centrera.current ? 'center' : 'nearest' })
    centrera.current = false
  }, [oppen, aktiv])

  const oppna = (start = Math.max(0, valtIndex)) => {
    const r = knapp.current?.getBoundingClientRect()
    if (r) {
      // Räkna med den närmaste rutan som klipper innehållet (kartpanelen på
      // mobilen), annars med det synliga fönstret minus menyerna.
      const hojd = window.visualViewport?.height || window.innerHeight
      const nedreMeny = [...document.querySelectorAll('nav')].find((n) => getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().top > hojd / 2)
      let topp = 76
      let botten = nedreMeny ? nedreMeny.getBoundingClientRect().top : hojd
      for (let el = knapp.current.parentElement; el && el !== document.body; el = el.parentElement) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(el).overflowY)) {
          const b = el.getBoundingClientRect()
          topp = Math.max(topp, b.top + 8)
          botten = Math.min(botten, b.bottom - 8)
          break
        }
      }
      const under = botten - r.bottom - 8
      const over = r.top - topp - 8
      const upp = under < 220 && over > under
      setLage({ upp, max: Math.max(120, Math.min(264, upp ? over : under)) })
    }
    centrera.current = true
    setAktiv(start)
    setOppen(true)
  }
  const valj = (i) => { const a = alternativ[i]; if (a && a.value !== value) onChange(a.value); setOppen(false); knapp.current?.focus() }

  const hoppaTill = (tecken, fran) => {
    const nu = Date.now()
    const s = sokord.current
    s.text = nu - s.tid > 600 ? tecken : s.text + tecken
    s.tid = nu
    const borjar = (n) => alternativ[n].label.toLowerCase().startsWith(s.text)
    // Flera tecken ("07") söker från början; ett tecken går vidare till nästa träff.
    const fore = s.text.length > 1 ? -1 : fran
    const i = alternativ.findIndex((_, n) => n > fore && borjar(n))
    return i >= 0 ? i : alternativ.findIndex((_, n) => borjar(n))
  }

  const tangent = (e) => {
    if (disabled) return
    const sist = alternativ.length - 1
    const nu = oppen ? aktiv : Math.max(0, valtIndex)
    const flytta = (i) => { e.preventDefault(); if (oppen) setAktiv(i); else oppna(i) }
    if (e.key === 'ArrowDown') { if (e.altKey && !oppen) { e.preventDefault(); oppna() } else flytta(oppen ? Math.min(sist, nu + 1) : nu) }
    else if (e.key === 'ArrowUp') { if (e.altKey && oppen) { e.preventDefault(); valj(aktiv) } else flytta(oppen ? Math.max(0, nu - 1) : nu) }
    else if (e.key === 'Home') flytta(0)
    else if (e.key === 'End') flytta(sist)
    else if (e.key === 'PageDown') flytta(Math.min(sist, nu + 4))
    else if (e.key === 'PageUp') flytta(Math.max(0, nu - 4))
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (oppen) valj(aktiv); else oppna() }
    else if (e.key === 'Escape') { if (oppen) { e.preventDefault(); setOppen(false) } }
    else if (e.key === 'Tab') { if (oppen) { valj(aktiv) } }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const i = hoppaTill(e.key.toLowerCase(), nu)
      if (i >= 0) flytta(i)
    }
  }

  const vald = alternativ[valtIndex]
  return (
    <div className="valj-ruta" ref={ruta}>
      <button
        type="button"
        id={`${id}-knapp`}
        ref={knapp}
        role="combobox"
        className={`resa-input valj-knapp ${className}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={oppen}
        aria-controls={`${id}-lista`}
        aria-activedescendant={oppen ? `${id}-${aktiv}` : undefined}
        aria-label={etikett ? `${etikett}: ${vald?.label ?? ''}` : undefined}
        aria-labelledby={etikett ? undefined : `${etikettId} ${id}-text`}
        onClick={() => (oppen ? setOppen(false) : oppna())}
        onKeyDown={tangent}
      >
        {ikon && <span className="valj-ikon" aria-hidden="true">{ikon}</span>}
        <span id={`${id}-text`} className="valj-text">{vald?.label ?? 'Välj'}</span>
        <svg className="valj-pil" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <ul
        ref={lista}
        id={`${id}-lista`}
        role="listbox"
        tabIndex={-1}
        hidden={!oppen}
        className={`valj-lista${lage.upp ? ' upp' : ''}`}
        style={{ maxHeight: lage.max }}
        aria-label={etikett}
        aria-labelledby={etikett ? undefined : etikettId}
      >
        {oppen && alternativ.map((a, i) => (
          <li
            key={String(a.value)}
            id={`${id}-${i}`}
            data-i={i}
            role="option"
            aria-selected={i === valtIndex}
            className={`valj-rad${i === aktiv ? ' aktiv' : ''}${i === valtIndex ? ' vald' : ''}`}
            onPointerMove={(e) => { if (e.pointerType === 'mouse' && aktiv !== i) setAktiv(i) }}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => valj(i)}
          >
            {a.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Gör så att ett klick på en etikett (span) fokuserar väljaren under den, som <label> gör. */
export function fokuseraValjare(e) {
  e.currentTarget.parentElement?.querySelector('.valj-knapp')?.focus()
}

/** Klockslag var kvart, "07.00", för Valjare. */
export const KVARTAR = Array.from({ length: 96 }, (_, i) => {
  const t = `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`
  return { value: t, label: t.replace(':', '.') }
})

export const VALJ_CSS = `
.valj-ruta { position: relative; min-width: 0; }
.valj-knapp { display: flex; align-items: center; gap: 10px; text-align: left; cursor: pointer; }
.valj-knapp:disabled { cursor: default; opacity: .55; }
.valj-knapp[aria-expanded="true"] { border-color: ${GULD}; }
.valj-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.valj-ikon { display: grid; color: ${GULD}; }
.valj-pil { flex: none; color: ${DOV}; transition: transform .15s; }
.valj-knapp[aria-expanded="true"] .valj-pil { transform: rotate(180deg); color: ${GULD}; }
.valj-lista {
  position: absolute; z-index: 30; top: calc(100% + 6px); left: 0; min-width: 100%; max-height: 264px; overflow-y: auto;
  margin: 0; padding: 6px; list-style: none; box-sizing: border-box; outline: none;
  background: #1c1a17; border: 1px solid rgba(212,165,116,0.35); border-radius: 10px; box-shadow: 0 14px 34px rgba(0,0,0,0.5);
  font-family: var(--font-body); font-size: 15px; color: ${TEXT};
}
.valj-lista[hidden] { display: none; }
@media (max-width: 480px) { .valj-lista { max-width: calc(100vw - 32px); } .valj-rad { white-space: normal; } }
.valj-lista.upp { top: auto; bottom: calc(100% + 6px); }
.valj-rad { padding: 10px 12px; border-radius: 6px; cursor: pointer; white-space: nowrap; min-height: 22px; }
.valj-rad.aktiv { background: rgba(212,165,116,0.16); outline: 2px solid transparent; }
@media (forced-colors: active) { .valj-rad.aktiv { outline-color: Highlight; } .valj-rad.vald { text-decoration: underline; } }
.valj-rad.vald { color: ${GULD}; font-weight: 600; }
`
