'use client'

import { Ikon } from './Ikon'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { bibliotek, harNyckel } from './google'
import { planeraBil, planeraTag, planeraFlyg, byggFlygresa, stoppLangsVagen, bilMedPauser, bastaPlats, BILVAL, MAX_STOPP } from './planera'
import ResKarta from './ResKarta'
import { SemboPlanerare } from '../SemboBoende'
import Partnerlank from '../Partnerlank'
import { Kalender, datumSpann, Valjare, KVARTAR, VALJ_CSS, fokuseraValjare } from './Kontroller'
import { giltigtDatum, rimligt, medResenarer, kanTas, snabbastSatt } from '../../lib/resa/val'
import {
  FARG, TYPNAMN, FLYGPLATS_FORE, klocka, dag, dagarSenare, langd, heltal, nastaLordag, svenskTid, plusDagar, datumFor,
} from '../../lib/resa/resvag'
import { FLYGPLATSER, flygplats } from '../../lib/resa/flygplatser'
import { transferPris } from '../../lib/resa/transferpris'
import { KOLLAT, FRAN_FLYGPLATSEN, TILL_ORTEN } from '../../lib/resa/kollektivpris'
import { SKIDHYRA } from '../../lib/resa/skidhyra'
import { kostnad, ditOchHem, bilarFor, STANDARD_FORBRUKNING, STANDARD_LITERPRIS } from '../../lib/resa/kostnad'
import { veckan } from '../../lib/resa/veckan'
import { boendeDagar } from '../../lib/resa/boende'
import { typpris, medLive } from '../../lib/resa/boendepris'
import { SKISTAR_ORTER, sondag } from '../../lib/resa/skistarlive'
import { radet } from '../../lib/resa/rad'
import Svaret from './Svaret'
import { nattag } from '../../lib/resa/nattag'
import { salentaget, KALLA as SALENTAGET_KALLA, SKIDOR as SALENTAGET_SKIDOR, MORA_FRAMME, MORA_AVGANG } from '../../lib/resa/salentaget'

// Reseplaneraren: från din dörr till stugan, med bil, tåg och flyg.
//
// Läsaren skriver sin adress, och de tre resorna räknas fram samtidigt. Ett
// kort per färdsätt visar hela restiden dörr till dörr; det valda kortet
// ritas på kartan och skrivs ut steg för steg under den. Bilresan får
// pauser med lunchställen utan att läsaren behöver be om dem.

const ACCENT = '#D4A574'
const TEXT = '#f0ece4'
const KORT = '#1c1a17'
const SATT = ['bil', 'tag', 'flyg']
// Ett färdsättskort går att välja när resan är klar och finns.
const kanValjas = (r) => r !== undefined && !r?.saknas
const SALLSKAP = [
  { id: 'en', namn: 'Jag själv' },
  { id: 'tva', namn: 'Vi två' },
  { id: 'gang', namn: 'Kompisgäng' },
  { id: 'familj', namn: 'Familj med barn' },
  { id: 'senior', namn: '65+' },
]

/** Ett antal med minus och plus, stora nog för tummen. */
function Raknare({ id, etikett, value, min, max, onChange }) {
  // aria-disabled i stället för disabled, så att fokus stannar på knappen vid gränsen.
  return (
    <div className="resa-raknare" role="group" aria-labelledby={id}>
      <span id={id}>{etikett}</span>
      <button type="button" aria-label="Färre" aria-disabled={value <= min} onClick={() => value > min && onChange(value - 1)}>–</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label="Fler" aria-disabled={value >= max} onClick={() => value < max && onChange(value + 1)}>+</button>
    </div>
  )
}

const RESENARER = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: `${n} ${n === 1 ? 'person' : 'personer'}` }))
const HEMTIDER = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00']
const SATTNAMN = { bil: 'Bil', tag: 'Tåg och buss', flyg: 'Flyg' }

/** Ett tåg som går på kvällen och är framme nästa dag är nattåget. */
// Ett tåg som går på kvällen och kommer fram nästa dag, dit som hem
// (SJ:s tåg 71 går från Åre 19.59 och är i Uppsala 04.09).
const arNattag = (r) => r?.satt === 'tag' && (r.etapper || []).some((e) => e.typ === 'tag' && !e.slag && Number.isFinite(e.start) && Number.isFinite(e.slut)
  && Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(e.start))) >= 19
  && dagarSenare(e.start, e.slut))
const sattNamn = (r) => (arNattag(r) ? 'Nattåg' : r?.satt === 'tag' ? kollektivNamn(r) : SATTNAMN[r?.satt] || '')
// Tåg, Buss eller Tåg och buss efter fordonen; spårvagn och tunnelbana i stan räknas inte.
function kollektivNamn(r) {
  const f = new Set((r?.etapper || []).filter((e) => (e.typ === 'tag' || e.typ === 'buss') && !e.slag).map((e) => e.typ))
  return f.size === 1 ? (f.has('tag') ? 'Tåg' : 'Buss') : 'Tåg och buss'
}

const etikett = {
  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
  textTransform: 'uppercase', color: 'rgba(240,236,228,0.66)',
}

export default function Reseplanerare({ ort, kurser, boende = null, helsida = false }) {
  // Ortens klocka: finska orter ligger en timme före svensk tid.
  const ortZon = ort.land === 'Finland' ? 'Europe/Helsinki' : 'Europe/Stockholm'
  const [lib, setLib] = useState(null)
  const [laddarGoogle, setLaddarGoogle] = useState(false)
  const [googleFel, setGoogleFel] = useState(null)

  const [hem, setHem] = useState(null)
  const [stuga, setStuga] = useState(null)
  const [visaStuga, setVisaStuga] = useState(false)
  const [datum, setDatum] = useState(() => nastaLordag())
  // Resan räknas först när läsaren valt datum själv, eller länken har ett.
  const [datumValt, setDatumValt] = useState(false)
  // En länk från kartsidan eller en delad länk visar resan direkt, om
  // läsaren redan har sagt ja till Googles karta i den här webbläsaren.
  const [autoSok, setAutoSok] = useState(false)
  const [delad, setDelad] = useState(false)
  const [tid, setTid] = useState('07:00')
  const [antal, setAntal] = useState(2)
  const [barnVal, setBarn] = useState(0)
  // Barnens ålder, en per barn; Booking räknar pris och rum efter den.
  const [alderVal, setAlder] = useState([])
  const barn = Math.min(barnVal, antal - 1)
  // Tät lista, en plats per barn: en gles lista skulle ge age=undefined.
  const alder = Array.from({ length: barn }, (_, i) => (Number.isInteger(alderVal[i]) ? alderVal[i] : null))
  // Åldrarna skickas bara när alla barn har en.
  const alderKlar = barn > 0 && alder.length === barn && alder.every((x) => Number.isInteger(x)) ? alder : null
  // Bilens inställningar delas av korten och kostnadsrutan, och kan komma
  // från en delad länk.
  const [egnaSkidor, setEgnaSkidorState] = useState(true)
  // Alla i sällskapet under 26: ungdomsrabatt på tåget där bolagen har en.
  const [unga, setUngaState] = useState(false)
  // Under 26 och 65+ kan inte gälla samma sällskap: det ena nollar det andra.
  const setUnga = (v) => { setUngaState(v); skrivParam('unga', v ? '1' : null); if (v) { setSeniorerState(0); skrivParam('senior', null) } }
  const setEgnaSkidor = (v) => { setEgnaSkidorState(v); skrivParam('skidor', v ? null : 'hyr') }
  // Utan bil föreslås aldrig bilen (lib/resa/rad.js).
  const [harBil, setHarBilState] = useState(true)
  const setHarBil = (v) => { setHarBilState(v); skrivParam('bil', v ? null : '0') }
  // Hur många av de vuxna som är 65 eller äldre: ortens seniorpris på liftkortet.
  const [seniorerVal, setSeniorerState] = useState(0)
  const setSeniorer = (n) => { setSeniorerState(n); skrivParam('senior', n ? String(n) : null); if (n) { setUngaState(false); skrivParam('unga', null) } }
  const seniorer = Math.min(seniorerVal, antal - barn)
  // Sällskapet väljs med en knapp; följdfrågorna visas bara för det valda.
  const harledd = barn > 0 ? 'familj' : seniorer > 0 ? 'senior' : antal === 1 ? 'en' : antal === 2 ? 'tva' : 'gang'
  const [typVal, setTyp] = useState(null)
  const typ = typVal ?? harledd
  // Sällskapet skrivs i adressen så fort läsaren ändrar det, så att en omladdning stämmer.
  const [rortSallskap, setRortSallskap] = useState(false)
  const valjTyp = (t) => {
    setTyp(t)
    setRortSallskap(true)
    if (t !== 'familj') setBarn(0)
    if (t !== 'senior') setSeniorer(0)
    if (t === 'en') setAntal(1)
    else if (t === 'tva') setAntal(2)
    else if (t === 'gang') setAntal(antal - barn >= 3 ? antal - barn : 4)
    else if (t === 'familj') { if (!barn) { setAntal(4); setBarn(2) } }
    else if (t === 'senior') { const n = Math.max(1, antal - barn); setAntal(n); setSeniorer(n) }
  }
  const [flerVal, setFlerVal] = useState(false)
  // Efter sökningen fälls formuläret ihop till en rad, och detaljerna under svaret.
  const [visaForm, setVisaForm] = useState(true)
  const [visaDetaljer, setVisaDetaljer] = useState(false)
  const [bilInst, setBilInst] = useState({ forbrukningText: String(STANDARD_FORBRUKNING), literprisText: String(STANDARD_LITERPRIS), bilar: null })
  const [hemDatumVal, setHemDatum] = useState('')
  const [riktning, setRiktning] = useState('dit')
  const sparade = useRef({})
  // Samma som sparade, som tillstånd, för det som visas: veckans summa
  // och kalenderfilen behöver resan åt andra hållet.
  const [sparat, setSparat] = useState({})
  // Nattågsknappen provas en gång per riktning och datum.
  const [nattProvat, setNattProvat] = useState(null)
  // Bookings ordning gäller alla boendeknappar, även nattågets.
  const [boendeOrdning, setBoendeOrdning] = useState('booking')
  // Färdsättet läsaren valt för resan dit; boendet räknas från den.
  const [ditSatt, setDitSatt] = useState(null)

  const pagaende = useRef(null) // { nr, rikt, samlat } för sökningen som pågår
  const [resor, setResor] = useState(null) // { bil, tag, flyg } — undefined = räknas
  const [valt, setValt] = useState(null)
  const [aktiv, setAktiv] = useState(null)
  const [stoppSvar, setStoppSvar] = useState({ for: null, lista: [] })
  const [soker, setSoker] = useState(false)
  const [aterstalld, setAterstalld] = useState(0)
  const [bilval, setBilval] = useState(BILVAL)
  // Bilvalen när ett bakgrundsräknat svar kommer, inte när det beställdes.
  const bilvalNu = useRef(bilval)
  bilvalNu.current = bilval
  const [egnaStopp, setEgnaStopp] = useState({ dit: [], hem: [] })
  const [andrar, setAndrar] = useState(null) // färdsättet som räknas om
  const [andraFel, setAndraFel] = useState(null)
  const [sokt, setSokt] = useState(null)
  // Ändras sällskapet efter sökningen följer adressen med, så att en
  // omladdning visar samma antal som sidan nyss visade.
  useEffect(() => {
    if (!sokt && !rortSallskap) return
    skrivParam('antal', String(antal))
    skrivParam('barn', barn ? String(barn) : null)
    skrivParam('alder', alderKlar ? alderKlar.join('.') : null)
  }, [sokt, rortSallskap, antal, barn, alderKlar])
  const anvandarenValde = useRef(false)
  // Färdsättet i en delad länk visas när det är klart.
  const lankSatt = useRef(null)
  const sokning = useRef(0)
  const resultat = useRef(null)
  const formular = useRef(null)
  // Räknas upp vid varje ändring, så att bara den senaste ändringens svar används.
  const andring = useRef(0)

  const mal = useMemo(() => (stuga
    ? { namn: stuga.namn, lat: stuga.lat, lng: stuga.lng }
    : { namn: ort.namn, lat: ort.lat, lng: ort.lng }), [stuga, ort])

  // Hemresan förvals en vecka efter avresan, tills läsaren väljer själv.
  const hemDatum = hemDatumVal && hemDatumVal > datum ? hemDatumVal : plusDagar(datum, 7)
  // Det sökta datumet gäller resultatet tills läsaren söker igen.
  const visDatum = sokt?.datum || datum
  const visHem = sokt?.hemDatum || hemDatum
  const [hemTid, setHemTid] = useState('10:00')
  const [kalender, setKalender] = useState(false)
  const datumKnapp = useRef(null)
  const stangKalender = useCallback(() => { setKalender(false); datumKnapp.current?.focus() }, [])

  const laddaLib = useCallback(async () => {
    if (lib) return lib
    setLaddarGoogle(true)
    try {
      const l = await bibliotek()
      setLib(l)
      return l
    } catch (e) {
      setGoogleFel('Kartan gick inte att ladda. Kontrollera uppkopplingen och försök igen.')
      throw e
    } finally {
      setLaddarGoogle(false)
    }
  }, [lib])

  // Dit räknas när läsaren trycker på Visa resan; hem först när läsaren
  // väljer hemresan, så att Googles kvot inte går åt i onödan. Båda sparas
  // tills formuläret ändras.
  const sok = useCallback(async (e, rikt = 'dit', nyHemTid = null) => {
    e?.preventDefault?.()
    if (!hem) return
    if (e && !datumValt) { setKalender(true); return }
    const l = await laddaLib().catch(() => null)
    if (!l) return
    const nr = ++sokning.current
    if (e) { sparade.current = {}; setSparat({}) }
    setRiktning(rikt)
    setAndraFel(null)
    if (e) {
      setVisaForm(false)
      setVisaDetaljer(false)
      setSokt({ datum, hemDatum, tid, hem, mal })
      // Adressen följer sökningen, så att en omladdning visar samma resa.
      try {
        const u = new URL(window.location.href)
        const ny = resansParam({ hem, datum, tid, hemDatum, hemTid, antal, barn, stuga })
        if (u.searchParams.get('ort')) ny.set('ort', u.searchParams.get('ort'))
        u.search = ny.toString()
        window.history.replaceState(window.history.state, '', u)
        window.sessionStorage.setItem('alpkoll-sokt', u.pathname)
      } catch { /* adressen kan inte ändras här */ }
    }
    // Byte av flik behåller färdsättet läsaren har valt, om det finns åt det hållet.
    const behall = !e ? valt : null
    anvandarenValde.current = false
    setValt(null)
    setAktiv(null)
    if (sparade.current[rikt]) {
      const r = sparade.current[rikt]
      setResor(r)
      if (behall && r[behall] && !r[behall].saknas) { anvandarenValde.current = true; setValt(behall) }
      return
    }
    if (behall && !lankSatt.current) lankSatt.current = behall
    setSoker(true)
    setResor({})

    const hemat = rikt === 'hem'
    const [fran, till] = hemat ? [mal, hem] : [hem, mal]
    // Hemresan från fliken använder datumen från den senaste sökningen.
    const dag = hemat ? (e ? hemDatum : visHem) : (e ? datum : visDatum)
    const startMs = svenskTid(dag, hemat ? nyHemTid || hemTid : (e ? tid : sokt?.tid || tid))
    const samlat = {}
    pagaende.current = { nr, rikt, samlat }
    const klar = (satt) => (r) => {
      if (nr !== sokning.current) return
      samlat[satt] = r
      setResor((f) => ({ ...f, [satt]: r }))
      if (lankSatt.current === satt) {
        // Önskat färdsätt gäller bara den här sökningen, också när det saknas.
        lankSatt.current = null
        if (!r.saknas) { anvandarenValde.current = true; setValt(satt) }
      } else if (!anvandarenValde.current && !r.saknas) {
        setValt((v) => v || satt)
      }
    }
    const fel = (satt) => () => klar(satt)({ satt, saknas: 'Något gick fel när resan räknades ut.' })

    // En ny sökning från formuläret börjar utan egna stopp.
    if (e) setEgnaStopp({ dit: [], hem: [] })
    const bil = planeraBil(l, fran, till, startMs, { ...bilval, egnaStopp: e ? [] : egnaStopp[rikt] }).then(klar('bil'), fel('bil'))
    const tag = planeraTag(l, fran, till, startMs, { slug: ort.slug, hemat }).then(klar('tag'), fel('tag'))
    const flyg = planeraFlyg(l, fran, till, ort, startMs, dag, { hemat }).then(klar('flyg'), fel('flyg'))
    await Promise.all([bil, tag, flyg])
    if (nr === sokning.current) {
      sparade.current[rikt] = samlat
      setSparat({ ...sparade.current })
      setSoker(false)
      if (!hemat) setTimeout(() => resultat.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
    // Hemresan räknas direkt efter en ny sökning, i bakgrunden, så att
    // veckans summa och kalendern är desamma på båda flikarna. Flyget hem
    // söks bara när det fanns flyg dit.
    if (!hemat && e && nr === sokning.current && giltigtDatum(hemDatum)) {
      const hemStart = svenskTid(hemDatum, hemTid)
      const bak = {}
      // Ett fel sparas inte, så att fliken Hem söker igen.
      const tyst = (satt) => [(r) => { bak[satt] = r?.bilvag ? bilMedPauser(r.bilvag, { ...bilvalNu.current, egnaStopp: [] }) : r }, () => {}]
      await Promise.all([
        planeraBil(l, till, fran, hemStart, { ...bilval, egnaStopp: [] }).then(...tyst('bil')),
        planeraTag(l, till, fran, hemStart, { slug: ort.slug, hemat: true }).then(...tyst('tag')),
        samlat.flyg && !samlat.flyg.saknas
          ? planeraFlyg(l, till, fran, ort, hemStart, hemDatum, { hemat: true }).then(...tyst('flyg'))
          : Promise.resolve().then(() => { if (samlat.flyg) bak.flyg = { satt: 'flyg', saknas: 'Planeraren hittade inget flyg dit, och söker därför inte flyg hem.' } }),
      ])
      if (nr === sokning.current && !sparade.current.hem) {
        // Komplett blir det fliken Hems svar; annars bara underlag för summan.
        if (SATT.every((x) => bak[x])) sparade.current.hem = bak
        else sparade.current.hemFor = bak
        setSparat({ ...sparade.current })
      }
    }
  }, [hem, mal, ort, datum, datumValt, tid, hemDatum, laddaLib, bilval, egnaStopp, visDatum, visHem, sokt, hemTid, antal, barn, stuga, valt])

  // En delad länk fyller i formuläret. Google laddas först när läsaren
  // trycker på Visa resan, som utan länk.
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search)
      const plats = (v) => {
        const [lat, lng, ...namn] = (v || '').split(',')
        // Äldre länkar bytte kommatecken mot mellanslag; två mellanslag var ett kommatecken.
        const p = { lat: Number(lat), lng: Number(lng), namn: namn.join(',').replace(/ {2}/g, ', ') || 'Delad adress' }
        return Number.isFinite(p.lat) && Number.isFinite(p.lng) && v ? { ...p, adress: p.namn } : null
      }
      // Antalet resenärer gäller även utan adress, t.ex. ?antal=4 från en familjesida.
      const n = Number(q.get('antal'))
      if (Number.isInteger(n) && n >= 1 && n <= 9) setAntal(n)
      if (SATT.includes(q.get('satt'))) lankSatt.current = q.get('satt')
      if (q.get('skidor') === 'hyr') setEgnaSkidorState(false)
      if (q.get('unga') === '1') setUngaState(true)
      if (q.get('bil') === '0') setHarBilState(false)
      const sn = Number(q.get('senior'))
      if (Number.isInteger(sn) && sn >= 1 && sn <= 9 && q.get('unga') !== '1') setSeniorerState(sn)
      const md = Number(q.get('maxdag')), pv = Number(q.get('paus'))
      const bv = {}
      if (Number.isInteger(md) && md >= 0 && md <= 1440 && q.get('maxdag') !== null) bv.maxDag = md
      if (Number.isInteger(pv) && pv >= 60 && pv <= 360) bv.pausVar = pv
      if (['kort', 'vanlig', 'lang'].includes(q.get('pauslangd'))) bv.pauslangd = q.get('pauslangd')
      if (Object.keys(bv).length) setBilval((b) => ({ ...b, ...bv }))
      if (BILPARAM.some((n) => q.get(n))) {
        setBilInst((i) => ({
          forbrukningText: q.get('lpm') || i.forbrukningText,
          literprisText: q.get('lpris') || i.literprisText,
          bilar: [1, 2, 3, 4].includes(Number(q.get('bilar'))) ? Number(q.get('bilar')) : null,
        }))
      }
      const b = Number(q.get('barn'))
      if (Number.isInteger(b) && b >= 1 && b <= 8) setBarn(b)
      const al = (q.get('alder') || '').split('.').map(Number)
      if (al.length && al.every((x) => Number.isInteger(x) && x >= 2 && x <= 11)) setAlder(al)
      const f = plats(q.get('fran'))
      if (!f) return
      setHem(f)
      const st = plats(q.get('stuga'))
      if (st) { setStuga(st); setVisaStuga(true) }
      // En gammal länk med ett datum som passerat får nästa lördag i stället.
      const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
      const lankDag = giltigtDatum(q.get('dag')) && q.get('dag') >= idag ? q.get('dag') : null
      if (lankDag) { setDatum(lankDag); setDatumValt(true) }
      if (/^\d{2}:\d{2}$/.test(q.get('tid') || '')) setTid(q.get('tid'))
      if (lankDag && giltigtDatum(q.get('hem'))) setHemDatum(q.get('hem'))
      if (HEMTIDER.includes(q.get('hemtid'))) setHemTid(q.get('hemtid'))
      // Nattåget dit (från kartan): kvällståget hem som förval.
      else if (q.get('satt') === 'tag' && (q.get('tid') || '') >= '20:00') setHemTid('16:00')
      setAterstalld((n) => n + 1)
      let minns = false
      try {
        minns = window.localStorage.getItem('alpkoll-karta') === 'ja'
          // Samma flik som sökte förut: en omladdning visar resan igen.
          || window.sessionStorage.getItem('alpkoll-sokt') === window.location.pathname
      } catch { /* privat läge */ }
      if (lankDag && minns) setAutoSok(true)
      else if (lankDag) setDelad(true)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // Bara i utvecklingsläge: sparade resor (testdata i window.__resaFixtur)
  // visas utan Google, så att svaret går att ta skärmbilder av lokalt.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    const f = window.__resaFixtur
    if (!f?.dit || !hem) return
    sparade.current = { dit: f.dit, hem: f.hem }
    setSparat({ dit: f.dit, hem: f.hem })
    setSokt({ datum, hemDatum, tid, hem, mal })
    setRiktning('dit')
    setResor(f.dit)
    setVisaForm(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aterstalld])

  useEffect(() => {
    if (!autoSok || !hem || !datumValt) return
    setAutoSok(false)
    sok({ preventDefault() {} })
  }, [autoSok, hem, datumValt, sok])

  // Pauserna längs bilvägen hämtas av sig själva när bilresan är klar.
  const bilresa = resor?.bil
  // Förslagen gäller bara den bilresa de hämtades för; ändras pauserna
  // visas pauserna utan förslag tills de nya har kommit.
  // Matställena hämtas per pausplats, så att en ändrad pauslängd inte
  // frågar Google igen när platserna är desamma.
  const platsNyckel = (p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`
  const nyckel = (bilresa?.pauser || []).filter((p) => !p.egen).map(platsNyckel).join('|')
  const stopp = useMemo(() => {
    if (!bilresa?.pauser?.length) return []
    // Bara egna stopp: inga matställen att hämta.
    if (!nyckel) return bilresa.pauser
    if (stoppSvar.for !== nyckel) return []
    const svar = new Map(stoppSvar.lista.map((s) => [platsNyckel(s), s]))
    return bilresa.pauser.map((p) => {
      const s = !p.egen && svar.get(platsNyckel(p))
      return s ? { ...p, ort: s.ort, platser: s.platser } : p
    })
  }, [bilresa, stoppSvar, nyckel])
  useEffect(() => {
    if (!lib || !nyckel) return
    let aktuell = true
    const punkter = nyckel.split('|').map((x) => { const [lat, lng] = x.split(',').map(Number); return { lat, lng } })
    // Ett misslyckat försök görs om en gång efter en stund innan pauserna visas utan restauranger.
    const hamta = () => stoppLangsVagen(lib, punkter)
    hamta()
      .catch(() => new Promise((ok) => setTimeout(ok, 4000)).then(() => (aktuell ? hamta() : Promise.reject())))
      .then((s) => aktuell && setStoppSvar({ for: nyckel, lista: s }))
      .catch(() => aktuell && setStoppSvar({ for: nyckel, lista: [] }))
    return () => { aktuell = false }
  }, [lib, nyckel])

  const hemat = riktning === 'hem'
  const [franPunkt, tillPunkt] = hemat ? [mal, hem] : [hem, mal]
  useEffect(() => { if (!hemat && valt) setDitSatt(valt) }, [hemat, valt])

  const andraHallet = (satt) => hemat ? sparat.dit?.[satt] : (sparat.hem?.[satt] || sparat.hemFor?.[satt])

  // Sparar en omräknad resa både på skärmen och i minnet för riktningen.
  // Ett svar som kommer efter en ny sökning eller ett byte av riktning
  // (sokning har räknats upp) kastas.
  const uppdatera = useCallback((satt, r, nr, rikt = riktning) => {
    if (nr !== sokning.current) return false
    // Läsaren har ändrat i resan, så vyn ska inte hoppa till ett annat färdsätt.
    anvandarenValde.current = true
    if (sparade.current[rikt]) { sparade.current[rikt] = { ...sparade.current[rikt], [satt]: r }; setSparat({ ...sparade.current }) }
    if (rikt === riktning) setResor((x) => ({ ...x, [satt]: r }))
    return true
  }, [riktning])

  // Nytt flyg, nytt sätt mellan flygplatsen och orten, en annan avgång
  // eller en annan restid för taxin. Ett nytt flyg börjar om från första
  // avgången och Googles restid.
  const valjFlyg = useCallback(async (f, vidare, andra = {}) => {
    const r = resor?.flyg
    if (!lib || !r?.bilDit) return
    const fl = f || r.flyget
    const val = vidare || r.vidareValt || 'auto'
    const inst = { ...(f ? {} : r.vidareInst || {}), ...andra }
    const nr = sokning.current
    const min = ++andring.current
    setAndrar('flyg')
    setAndraFel(null)
    const ny = await byggFlygresa(lib, franPunkt, tillPunkt, fl, r.bilDit[fl.fran], r.bilFran[fl.till], { hemat, vidare: val, ...inst }).catch(() => null)
    if (min !== andring.current) return
    setAndrar(null)
    // En annan avgång ska finnas, samma dag, med tåg eller buss, och åt
    // rätt håll: tidigare hemåt, senare dit.
    if (andra.kollTid) {
      const forra = r.vidare?.kollektivt
      const k = ny?.vidare?.kollektivt
      const ratt = forra && k && (hemat ? k.start < forra.start : k.start > forra.start)
      if (!k || ny.vidare.valt !== 'kollektivt' || (forra && (datumFor(k.start) !== datumFor(forra.start) || !ratt))) {
        if (nr === sokning.current) setAndraFel({ satt: 'flyg', text: hemat ? 'Google hittade ingen tidigare avgång samma dag.' : 'Google hittade ingen senare avgång samma dag.' })
        return
      }
    }
    if (!ny) { if (nr === sokning.current) setAndraFel({ satt: 'flyg', text: 'Något gick fel. Prova igen.' }); return }
    if (ny && uppdatera('flyg', { ...r, ...ny, tidigare: f ? false : r.tidigare, vidareValt: val, vidareInst: inst }, nr) !== false) {
      // Valet följer med i adressen, så att en delad länk visar samma resa.
      const rikt = hemat ? 'hem' : 'dit'
      skrivParam(`flyg${rikt}`, flygNyckel(fl))
      skrivParam(`vidare${rikt}`, val === 'auto' ? null : `${val}${inst.taxiExtra ? `-${inst.taxiExtra}` : ''}`)
    }
  }, [lib, resor, franPunkt, tillPunkt, hemat, uppdatera])

  // En delad länk med valt flyg och val efter landningen: visa samma resa,
  // en gång per sökning och riktning, när flyget finns bland dagens.
  const fran_lank = useRef({})
  useEffect(() => {
    const r = resor?.flyg
    if (!r || r.saknas || !r.flyget || andrar) return
    const rikt = hemat ? 'hem' : 'dit'
    const fk = lasParam(`flyg${rikt}`)
    const vk = lasParam(`vidare${rikt}`)
    const nyckel = `${sokning.current}-${rikt}`
    if ((!fk && !vk) || fran_lank.current[nyckel]) return
    fran_lank.current[nyckel] = true
    const f = fk ? [r.flyget, ...(r.alternativ || [])].find((x) => flygNyckel(x) === fk) : null
    if (fk && !f) return
    const [val, extra] = (vk || '').split('-')
    const sammaFlyg = !f || flygNyckel(r.flyget) === fk
    const sammaVal = !val || ((r.vidareValt || 'auto') === val && Number(r.vidareInst?.taxiExtra || 0) === Number(extra || 0))
    if (sammaFlyg && sammaVal) return
    valjFlyg(sammaFlyg ? null : f, val || undefined, extra ? { taxiExtra: Number(extra) } : {})
  }, [resor, hemat, andrar, valjFlyg])

  // Pauserna ändras utan ny fråga till Google, för båda riktningarna.
  const andraBilval = useCallback((andring) => {
    const ny = { ...bilval, ...andring }
    setBilval(ny)
    // Valen följer med i adressen, så att en delad länk visar samma bilplan.
    skrivParam('maxdag', ny.maxDag === BILVAL.maxDag ? null : String(ny.maxDag))
    skrivParam('paus', ny.pausVar === BILVAL.pausVar ? null : String(ny.pausVar))
    skrivParam('pauslangd', ny.pauslangd === BILVAL.pauslangd ? null : ny.pauslangd)
    for (const rikt of ['dit', 'hem']) {
      const b = rikt === riktning ? resor?.bil : sparade.current[rikt]?.bil
      if (b?.bilvag) uppdatera('bil', bilMedPauser(b.bilvag, { ...ny, egnaStopp: b.bilval?.egnaStopp || [] }), sokning.current, rikt)
    }
  }, [bilval, riktning, resor, uppdatera])

  // Nya, flyttade eller borttagna stopp ger en ny väg, så den frågas Google
  // om. Stoppen sparas bara om Google hittar en väg via dem. En ändrad
  // stopptid räknas om direkt, utan Google.
  const andraEgnaStopp = useCallback(async (lista, { sammaVag = false } = {}) => {
    const b = resor?.bil
    if (!lib || !b || b.saknas) return false
    const nr = sokning.current
    setAndraFel(null)
    if (sammaVag && b.bilvag) {
      if (!uppdatera('bil', bilMedPauser(b.bilvag, { ...bilval, egnaStopp: lista }), nr)) return false
      setEgnaStopp((x) => ({ ...x, [riktning]: lista }))
      return true
    }
    const min = ++andring.current
    setAndrar('bil')
    const ny = await planeraBil(lib, franPunkt, tillPunkt, b.start, { ...bilval, egnaStopp: lista }).catch(() => null)
    if (min !== andring.current) return false
    setAndrar(null)
    if (!ny || ny.saknas) {
      if (nr === sokning.current) setAndraFel({ satt: 'bil', text: lista.length > (b.bilval?.egnaStopp?.length || 0) ? 'Google hittade ingen bilväg via den platsen. Prova en annan.' : 'Något gick fel. Prova igen.' })
      return false
    }
    if (!uppdatera('bil', ny, nr)) return false
    setEgnaStopp((x) => ({ ...x, [riktning]: lista }))
    return true
  }, [lib, resor, franPunkt, tillPunkt, bilval, riktning, uppdatera])

  // Tidigare eller senare tågresa samma dag.
  const flyttaTag = useCallback(async (hur) => {
    const r = resor?.tag
    if (!lib || !r || r.saknas) return
    const nr = sokning.current
    const min = ++andring.current
    setAndrar('tag')
    setAndraFel(null)
    const ny = await (hur === 'senare'
      ? planeraTag(lib, franPunkt, tillPunkt, r.start + 15 * 60000)
      : planeraTag(lib, franPunkt, tillPunkt, r.start, { ankomstMs: r.slut - 60000 })).catch(() => null)
    if (min !== andring.current) return
    setAndrar(null)
    // Tidigare ska gå tidigare och senare gå senare, samma dag.
    const ok = ny && !ny.saknas && (hur === 'senare' ? ny.start > r.start : ny.start < r.start) && datumFor(ny.start) === datumFor(r.start)
    if (!ok) {
      if (nr === sokning.current) setAndraFel({ satt: 'tag', text: hur === 'senare' ? 'Google hittade ingen senare resa samma dag.' : 'Google hittade ingen tidigare resa samma dag.' })
      return
    }
    // Snälltåget som alternativ följer med när Googles resa flyttas.
    uppdatera('tag', { ...ny, alternativ: r.alternativ ?? null }, nr)
  }, [lib, resor, franPunkt, tillPunkt, uppdatera])

  const vald = valt && resor?.[valt] && !resor[valt].saknas ? resor[valt] : null
  // Tur och retur för utresans flygplatser, på båda flikarna.
  const ditFlyg = (hemat ? sparat.dit?.flyg : resor?.flyg)?.flyget
  const turRetur = useTurRetur(ditFlyg && !ditFlyg.narliggande && datumValt ? ditFlyg : null, visDatum, visHem)
  const snabbast = resor && snabbastSatt(resor, SATT, { hemat })

  // Hela veckan per färdsätt (lib/resa/veckan.js) och rådet (lib/resa/rad.js).
  // Svaret gäller alltid resan dit, också när läsaren tittar på fliken Hem.
  const ditResor = hemat ? sparat.dit : resor
  const ditKlar = !!ditResor && SATT.every((s) => ditResor[s] !== undefined)
  const hemResor = hemat ? resor : (sparat.hem || sparat.hemFor || null)
  const natterNu = Math.max(1, Math.round((Date.parse(visHem) - Date.parse(visDatum)) / 86400000) || 7)
  // Boendet: ortens typpris för veckan och sällskapet (lib/resa/boendepris.js).
  // Nätterna räknas per färdsätt från dagen resan är framme (natt på vägen, nattåg).
  // SkiStar-orterna: senaste läsningen av SkiStars lediga stugor (var sjätte timme) går före.
  const boendeLive = useBoendeLive(datumValt && SKISTAR_ORTER.includes(ort.slug) ? ort.slug : null, visDatum, antal)
  const boendeFor = (r) => {
    const d = datumValt ? boendeDagar(r, visDatum, visHem, ortZon) : null
    if (!d) return null
    // Läsningen gäller veckan för avresedagen; framme en dag senare kan vara en annan vecka.
    if (boendeLive && sondag(d.checkin) === boendeLive.ankomst) return medLive(ort.slug, d.checkin, d.natter, antal, boendeLive) || (boendeLive.fullt ? null : typpris(ort.slug, d.checkin, d.natter, antal, antal - barn))
    return typpris(ort.slug, d.checkin, d.natter, antal, antal - barn)
  }
  const veckaFor = (s) => (ditResor?.[s] && !ditResor[s].saknas
    ? veckan({ resa: ditResor[s], andra: hemResor?.[s] || null, personer: { vuxna: antal - barn, barn, alder: alderKlar, seniorer, unga, egnaSkidor }, ort: { slug: ort.slug, land: ort.land, liftkort: ort.liftkort, alder: ort.alder }, natter: natterNu, bil: bilTal(bilInst, antal), kurser, turRetur: s === 'flyg' ? turRetur : null, boende: boendeFor(ditResor[s]) })
    : null)
  const rad = ditKlar ? radet(ditResor, Object.fromEntries(SATT.map((s) => { const w = veckaFor(s); return [s, w && w.resa.hog > 0 ? w.resa : null] })), { harBil, antal }) : null
  const svarSatt = hemat ? ditSatt : valt
  const svarVecka = svarSatt ? veckaFor(svarSatt) : null

  // När alla tre är klara väljs rådet (dit) eller den snabbaste (hem), om läsaren inte valt själv.
  useEffect(() => {
    if (!resor || anvandarenValde.current) return
    if (SATT.some((s) => resor[s] === undefined)) return
    if (riktning === 'dit' && rad?.satt) { setValt(rad.satt); return }
    // Utan bil och utan råd: föreslå inte bilen ändå.
    if (riktning === 'dit' && !harBil) return
    const forst = snabbastSatt(resor, SATT, { hemat: riktning === 'hem' })
    if (forst) setValt(forst)
  }, [resor, riktning, rad?.satt, harBil])
  const valjRad = (s) => {
    anvandarenValde.current = true
    lankSatt.current = null
    if (hemat) setDitSatt(s)
    else { setValt(s); setAktiv(null); setAndraFel(null) }
    skrivParam('satt', s)
  }
  // Priset per person på korten, så att färdsätten går att jämföra utan
  // att öppna vart och ett. Samma räkning som kostnadsrutan.
  // Samma länk som Dela resan: resan som den visas, med färdsättet.
  // Snälltåget eller Googles väg: läsarens val gäller båda hållen.
  const tagVal = useRef(null)
  const bytTag = (r = resor, auto = false) => {
    const t = r?.tag
    if (!t?.alternativ) return
    const ny = { ...t.alternativ, alternativ: { ...t, alternativ: null } }
    if (!auto) tagVal.current = !!ny.snalltaget
    setResor((x) => ({ ...x, tag: ny }))
    if (sparade.current[riktning]) sparade.current[riktning] = { ...sparade.current[riktning], tag: ny }
    // Pågår sökningen fortfarande sparas bytet när den blir klar.
    const p = pagaende.current
    if (p && p.nr === sokning.current && p.rikt === riktning) p.samlat.tag = ny
    setSparat({ ...sparade.current })
    if (!auto) {
      anvandarenValde.current = true
      setValt('tag')
      setAktiv(null)
    }
  }
  const tagAuto = useRef({})
  useEffect(() => {
    const t = resor?.tag
    if (tagVal.current == null || !t?.alternativ || !!t.snalltaget === tagVal.current) return
    const nyckel = `${sokning.current}-${riktning}`
    if (tagAuto.current[nyckel]) return
    tagAuto.current[nyckel] = true
    bytTag(resor, true)
  })

  const delaLank = (satt) => {
    const q = resansParam({ hem: sokt?.hem || hem, datum: visDatum, tid: sokt?.tid || tid, hemDatum: visHem, hemTid, antal, barn, stuga, satt })
    if (lasParam('ort')) q.set('ort', lasParam('ort'))
    return `${window.location.origin}${window.location.pathname}?${q}#resan-hit`
  }
  const kortPris = (r) => {
    if (!r || r.saknas || r.min == null) return null
    const k = kostnad(r, { vuxna: antal - barn, barn, land: ort.land, slug: ort.slug, egnaSkidor, unga, hemat }, bilTal(bilInst, antal), kurser)
    const tio = (x) => heltal(Math.round(x / k.antal / 10) * 10)
    if (k.ofullstandig) return 'pris hos bolagen'
    if (k.spann.length) return `${k.spannLag === k.spannHog ? `ca ${tio(k.summa + k.spannLag)}` : `ca ${tio(k.summa + k.spannLag)}–${tio(k.summa + k.spannHog)}`} kr/person, enkel väg`
    if (r.satt === 'tag') return 'pris hos bolagen'
    return k.summa ? `ca ${heltal(Math.round(k.perPerson / 10) * 10)} kr/person, enkel väg${r.satt === 'bil' ? ', bränsle' : ''}` : null
  }

  // Formuläret öppnas ovanför svaret, och webbläsaren håller annars svaret stilla.
  const andraSokningen = () => {
    setVisaForm(true)
    setTimeout(() => {
      formular.current?.scrollIntoView({ block: 'start' })
      formular.current?.focus({ preventScroll: true })
    }, 0)
  }

  const svarKlart = ditKlar && !!svarSatt && !!ditResor[svarSatt] && !ditResor[svarSatt].saknas
  const sokResa = `${(sokt?.hem || hem)?.namn?.split(',')[0] || 'Hemifrån'} till ${stuga ? stuga.namn : ort.namn}`
  const sokVem = `${datumSpann(visDatum, visHem)} · ${barn ? `${antal - barn} vuxna och ${barn} barn` : `${antal} ${antal === 1 ? 'person' : antal === 2 ? 'vuxna' : 'personer'}`}${!harBil ? ' · ingen bil' : ''}${unga ? ' · under 26' : ''}`

  return (
    <div className="resa">
      <style>{CSS}</style>

      {resor && !visaForm ? (
        // När svaret är klart står raden på fotot i stället (Svaret.js).
        <div className="resa-sokrad" hidden={svarKlart}>
          <p>{sokResa} · {sokVem}</p>
          <button type="button" className="resa-lank" onClick={andraSokningen}>Ändra</button>
        </div>
      ) : (
      <form ref={formular} tabIndex={-1} onSubmit={sok} className="resa-form" style={{ scrollMarginTop: helsida ? 260 : 90, outline: 'none', background: KORT, border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 'clamp(18px, 3vw, 28px)' }}>
        <div className="resa-falt-rad">
          <AdressFalt
            key={`fran-${aterstalld}`}
            id="resa-fran"
            label="Från"
            placeholder="Din adress, t.ex. Götgatan 12, Stockholm"
            varde={hem}
            onVal={setHem}
            lib={lib}
            laddaLib={laddaLib}
            position
          />
          <div className="resa-till">
            <span style={etikett}>Till</span>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 26, letterSpacing: '0.04em', color: TEXT, lineHeight: 1.2, marginTop: 6 }}>
              {stuga ? stuga.namn : ort.namn}
            </div>
          </div>
        </div>

        {visaStuga && (
          <div style={{ marginTop: 14 }}>
            <AdressFalt
              key={`stuga-${aterstalld}`}
              id="resa-stuga"
              label="Stugan eller hotellet"
              placeholder={`Adress eller namn i ${ort.namn}`}
              varde={stuga}
              onVal={setStuga}
              lib={lib}
              laddaLib={laddaLib}
              nara={{ lat: ort.lat, lng: ort.lng }}
            />
          </div>
        )}

        <div className="resa-falt-rad resa-tid" style={{ marginTop: 14 }}>
          <div className="resa-falt resa-datumfalt">
            <span style={etikett} id="resa-datum-etikett">Datum</span>
            <button type="button" className="resa-input resa-datumknapp" ref={datumKnapp} aria-labelledby="resa-datum-etikett resa-datum-text" aria-haspopup="dialog" aria-expanded={kalender} onClick={() => setKalender((k) => !k)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
              <span id="resa-datum-text" style={datumValt ? undefined : { color: ACCENT }}>{datumValt ? datumSpann(datum, hemDatum) : 'Välj datum'}</span>
            </button>
          </div>
          {kalender && (
            <div className="resa-kalrad">
              <Kalender
                dit={datum}
                hem={hemDatum}
                min={new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })}
                onKlar={(a, b) => { setDatum(a); setHemDatum(b); setDatumValt(true); stangKalender() }}
                onAvbryt={stangKalender}
              />
            </div>
          )}
          {hemDatumVal && hemDatumVal <= datum && (
            <p role="status" style={{ gridColumn: '1 / -1', order: 9, fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.66)', margin: 0 }}>
              Hemresan måste vara efter avresan, så vi räknar med {dag(svenskTid(hemDatum, '10:00'))}.
            </p>
          )}
          <div className="resa-sallskap">
            <span style={etikett} id="resa-vilka">Vilka åker?</span>
            <div className="resa-chips" role="radiogroup" aria-labelledby="resa-vilka">
              {SALLSKAP.map((x) => (
                <button type="button" role="radio" key={x.id} className="resa-chip" aria-checked={typ === x.id} onClick={() => valjTyp(x.id)}>{x.namn}</button>
              ))}
            </div>
            <div className="resa-foljd">
              {typ === 'gang' && <Raknare id="resa-r-gang" etikett="Hur många" value={antal} min={3} max={9} onChange={(n) => { setRortSallskap(true); setAntal(n) }} />}
              {typ === 'senior' && (
                <>
                  <Raknare id="resa-r-alla" etikett="Hur många" value={antal} min={1} max={9} onChange={(n) => { setRortSallskap(true); setAntal(n); setSeniorer(Math.min(seniorer, n) || n) }} />
                  {antal > 1 && <Raknare id="resa-r-sen" etikett="Varav 65+" value={seniorer} min={1} max={antal} onChange={(n) => { setRortSallskap(true); setSeniorer(n) }} />}
                </>
              )}
              {typ === 'familj' && (
                <>
                  <Raknare id="resa-r-vuxna" etikett="Vuxna" value={antal - barn} min={1} max={9 - barn} onChange={(n) => { setRortSallskap(true); setAntal(n + barn); if (seniorer > n) setSeniorer(n) }} />
                  <Raknare id="resa-r-barn" etikett="Barn 2–11 år" value={barn} min={1} max={9 - (antal - barn)} onChange={(n) => { setRortSallskap(true); setAntal(antal - barn + n); setBarn(n) }} />
                  {seniorer > 0 && <Raknare id="resa-r-fsen" etikett="Varav 65+" value={seniorer} min={0} max={antal - barn} onChange={(n) => { setRortSallskap(true); setSeniorer(n) }} />}
                </>
              )}
            </div>
            {typ === 'familj' && (
              <div className="resa-alder">
            {barn > 0 && Array.from({ length: barn }, (_, i) => (
              <div className="resa-falt" key={`alder-${i}`}>
                <span style={etikett} id={`resa-alder-${i}`} onClick={fokuseraValjare}>{barn === 1 ? 'Barnets ålder' : `Barn ${i + 1}, ålder`}</span>
                <Valjare etikettId={`resa-alder-${i}`} value={alder[i] ?? ''} alternativ={[{ value: '', label: 'Välj ålder' }, ...Array.from({ length: 10 }, (_, a) => ({ value: a + 2, label: `${a + 2} år` }))]} onChange={(v) => { const ny = [...alder]; ny[i] = v === '' ? null : Number(v); setAlder(ny); skrivParam('alder', ny.every((x) => Number.isInteger(x)) ? ny.join('.') : null) }} />
              </div>
            ))}
              </div>
            )}
            <div className="resa-chips">
              {typ !== 'senior' && (
                <button type="button" className="resa-chip" aria-pressed={unga} onClick={() => setUnga(!unga)}>{unga && <span aria-hidden="true">✓ </span>}{antal === 1 ? 'Jag är under 26' : typ === 'tva' ? 'Båda under 26' : typ === 'familj' ? 'De vuxna är under 26' : 'Alla under 26'}</button>
              )}
              <button type="button" className="resa-chip" aria-pressed={harBil} onClick={() => setHarBil(!harBil)}>{harBil && <span aria-hidden="true">✓ </span>}{antal === 1 ? 'Jag har bil' : 'Vi har bil'}</button>
            </div>
          </div>
          <div className="resa-fler">
            <button type="button" className="resa-lank" aria-expanded={flerVal} onClick={() => setFlerVal((v) => !v)}>
              {flerVal ? 'Färre val' : `Fler val: avresetid${tid !== '07:00' ? ` (${tid.replace(':', '.')})` : ''}, stugans adress`} {flerVal ? '‹' : '›'}
            </button>
            {flerVal && (
              <div className="resa-fler-innehall">
              <div className="resa-falt">
                <span style={etikett} id="resa-tid-etikett" onClick={fokuseraValjare}>Åk tidigast</span>
                <Valjare
                  etikettId="resa-tid-etikett"
                  value={tid}
                  alternativ={KVARTAR.some((k) => k.value === tid) ? KVARTAR : [...KVARTAR, { value: tid, label: tid.replace(':', '.') }].sort((a, b) => a.value.localeCompare(b.value))}
                  onChange={setTid}
                  ikon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>}
                />
              </div>
                {!visaStuga && (
                  <button type="button" className="resa-lank" onClick={() => { setVisaStuga(true); setTimeout(() => { const e = document.getElementById('resa-stuga'); e?.scrollIntoView({ block: 'center' }); e?.focus() }, 50) }}>
                    + Lägg till stugans eller hotellets adress
                  </button>
                )}
              </div>
            )}
          </div>
          {delad && !resor && (
            <p className="resa-notis" style={{ gridColumn: '1 / -1', margin: 0 }}>
              Resan är ifylld. Tryck på Visa resan.
            </p>
          )}
          <button type="submit" disabled={!hem || soker} className="resa-knapp">
            {soker ? 'Räknar ut resan …' : datumValt || !hem ? 'Visa resan' : 'Välj datum ›'}
          </button>
        </div>

        <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '14px 0 0', lineHeight: 1.6 }}>
          {laddarGoogle ? 'Laddar kartan från Google …' : 'Adressökningen och kartan kommer från Google och laddas när du klickar i fältet. Adressen sparas inte av Alpkoll.'}
          {googleFel && <span style={{ color: '#e8a0a0', display: 'block' }}>{googleFel}</span>}
          {!harNyckel() && <span style={{ color: '#e8a0a0', display: 'block' }}>Planeraren saknar Google-nyckel i den här miljön.</span>}
        </p>
      </form>
      )}

      {resor && (
        <div ref={resultat} style={{ scrollMarginTop: 90 }}>
          {svarKlart ? (
            <Svaret
              helsida={helsida}
              sokrad={visaForm ? null : { resa: sokResa, vem: sokVem, onAndra: andraSokningen }}
              ort={ort}
              ortZon={ortZon}
              dit={ditResor[svarSatt]}
              hem={hemResor?.[svarSatt] || null}
              v={svarVecka}
              rad={rad}
              harBil={harBil}
              unga={unga}
              valt={svarSatt}
              onValj={valjRad}
              antal={antal}
              barn={barn}
              alder={alderKlar}
              datum={datumValt ? visDatum : null}
              hemDatum={datumValt ? visHem : null}
              boende={boende}
              boendeLive={boendeLive}
              bilar={bilTal(bilInst, antal).bilar}
              rubrik={`${ort.namn} ${kortDatum(visDatum)}–${kortDatum(visHem)}`}
              delaLank={() => delaLank(svarSatt)}
            />
          ) : (
            <p className="resa-notis" role="status" style={{ marginTop: 18 }}>
              {ditKlar && !rad ? 'Vi hittade ingen resa att föreslå. Öppna detaljerna nedanför och se vad som gick.' : 'Räknar ut resan med bil, tåg och flyg …'}
            </p>
          )}
          <button type="button" className="resa-detaljknapp" aria-expanded={visaDetaljer} onClick={() => setVisaDetaljer((x) => !x)}>
            <span>{visaDetaljer ? 'Dölj detaljerna' : 'Karta och andra sätt att åka'}</span>
            <span aria-hidden="true">{visaDetaljer ? '−' : '+'}</span>
          </button>
          {visaDetaljer && (
          <>
          <div className="resa-riktning" role="tablist" aria-label="Dit eller hem" onKeyDown={pilar}>
            {[['dit', `Dit · ${dag(svenskTid(visDatum, sokt?.tid || tid))}`], ['hem', `Hem · ${dag(svenskTid(visHem, hemTid))}`]].map(([r, text]) => (
              <button
                key={r}
                type="button"
                role="tab"
                id={`resa-flik-${r}`}
                aria-controls="resa-panel"
                aria-selected={riktning === r}
                tabIndex={riktning === r ? 0 : -1}
                className={`resa-riktknapp${riktning === r ? ' vald' : ''}`}
                disabled={(soker || !!andrar) && riktning !== r}
                onClick={() => riktning !== r && sok(null, r)}
              >
                {versal(text)}
              </button>
            ))}
          </div>
          {hemat && (
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.66)', margin: '10px 0 0' }}>
              Hemresan räknas från klockan{' '}
              <Valjare
                etikett="Hemresan börjar"
                className="valj-liten"
                value={hemTid}
                alternativ={HEMTIDER.map((t) => ({ value: t, label: t.replace(':', '.') }))}
                disabled={soker || !!andrar}
                onChange={(t) => {
                  setHemTid(t)
                  // Med nattåget dit är 16.00 förvalt, så då skrivs även 10.00 ut.
                  skrivParam('hemtid', t === '10:00' && !(vald?.satt === 'tag' && tid >= '20:00') ? null : t)
                  delete sparade.current.hem
                  delete sparade.current.hemFor
                  sok(null, 'hem', t)
                }}
              />
              {hemTid === '10:00' && <span style={{ display: 'block', marginTop: 4 }}>Klockan 10 checkar de flesta boenden ut.</span>}
            </div>
          )}
          <Nattaget ort={ort} hem={sokt?.hem || hem} datum={visDatum} hemDatum={visHem} hemat={hemat} antal={antal} barn={barn} alder={alderKlar} boende={boende} tagStart={resor?.tag?.start} soker={soker} provat={nattProvat === (hemat ? `hem-${visHem}-${hemTid}` : `dit-${visDatum}-${sokt?.tid}`)} ordning={boendeOrdning} onVisa={(kl = '16:00') => {
            setNattProvat(hemat ? `hem-${visHem}-${kl}` : `dit-${visDatum}-21:30`)
            if (hemat) {
              // Kvällstågen hem går efter klockan 16, SJ:s nattåg efter 19.
              setHemTid(kl)
              skrivParam('hemtid', kl)
              delete sparade.current.hem
              delete sparade.current.hemFor
              lankSatt.current = 'tag'
              sok(null, 'hem', kl)
              return
            }
            // Sökningen gäller resan på skärmen, inte ändringar i formuläret som inte är sökta.
            if (sokt) { setDatum(sokt.datum); setHemDatum(sokt.hemDatum); setHem(sokt.hem) }
            setTid('21:30'); lankSatt.current = 'tag'; setAutoSok(true)
            // Med nattåget dit är nattåget hem förvalt (SJ:s tåg 71 från Åre), annars kvällståget.
            if (hemTid === '10:00') { const kl = ort.slug === 'are' ? '19:00' : '16:00'; setHemTid(kl); skrivParam('hemtid', kl); delete sparade.current.hem; delete sparade.current.hemFor }
          }} />
          <div className="resa-kort-rad" role="tablist" aria-label="Färdsätt" onKeyDown={pilar}>
            {SATT.map((s) => (
              <Sattkort
                key={s}
                satt={s}
                r={resor[s]}
                vald={valt === s}
                fokus={valt && kanValjas(resor[valt]) ? valt === s : s === SATT.find((x) => kanValjas(resor[x]))}
                snabbast={snabbast === s && kanTas(resor[s]) && !(s === 'flyg' && tidigareFlyg(resor[s])) ? (SATT.some((x) => x !== s && kanTas(resor[x]) && resor[x].slut < resor[s].slut) ? 'dagtid' : true) : false}
                pris={kortPris(resor[s])}
                onClick={() => { anvandarenValde.current = true; lankSatt.current = null; setValt(s); setAktiv(null); setAndraFel(null); skrivParam('satt', s) }}
              />
            ))}
          </div>

          <Jamforelse resor={resor} andra={andraHallet} hemat={hemat} antal={antal} barn={barn} land={ort.land} slug={ort.slug} egnaSkidor={egnaSkidor} unga={unga} bilInst={bilInst} kurser={kurser} />

          <Salentaget ort={ort} hem={sokt?.hem || hem} mal={sokt?.mal || mal} datum={hemat ? visHem : visDatum} hemat={hemat} utresa={visDatum} tag={resor?.tag} onByt={() => bytTag()} />

          <div className="resa-yta" id="resa-panel" role="tabpanel" aria-labelledby={`resa-flik-${riktning}${valt ? ` resa-satt-${valt}` : ''}`}>
            <div className="resa-karta">
              <ResKarta
                lib={lib}
                resa={vald}
                hem={hem}
                mal={mal}
                stopp={valt === 'bil' ? stopp : []}
                aktiv={aktiv}
                onValjEtapp={setAktiv}
              />
              <Teckenforklaring resa={vald} />
            </div>

            <div className="resa-steg">
              {vald ? (
                <Tidslinje
                  kurser={kurser}
                  resa={vald}
                  antal={antal}
                  barn={barn}
                  ort={ort}
                  mal={tillPunkt}
                  hemat={hemat}
                  aktiv={aktiv}
                  setAktiv={setAktiv}
                  stopp={valt === 'bil' ? stopp : []}
                  onValjFlyg={valjFlyg}
                  andrar={!!andrar || soker}
                  andraFel={andraFel?.satt === valt ? andraFel.text : null}
                  bilval={bilval}
                  onBilval={andraBilval}
                  egnaStopp={egnaStopp[riktning]}
                  onEgnaStopp={andraEgnaStopp}
                  fran={franPunkt}
                  onFlyttaTag={flyttaTag}
                  lib={lib}
                  laddaLib={laddaLib}
                />
              ) : null}
              {vald ? (
                <>
                  <Kostnad resa={vald} nattOrter={vald?.satt === 'bil' ? stopp.filter((p) => p.natt).map((p) => p.ort || p.namn).filter(Boolean) : []} antal={antal} barn={barn} alder={alderKlar} kurser={kurser} hemat={hemat} land={ort.land} slug={ort.slug} liftkort={ort.liftkort} alderRegler={ort.alder} rubrik={`${ort.namn} ${kortDatum(visDatum)}–${kortDatum(visHem)}`} natter={Math.round((Date.parse(visHem) - Date.parse(visDatum)) / 86400000)} delaLank={() => delaLank(vald.satt)} andraHallet={andraHallet(vald.satt)} egnaSkidor={egnaSkidor} setEgnaSkidor={setEgnaSkidor} unga={unga} setUnga={setUnga} bilInst={bilInst} setBilInst={setBilInst} flygTurRetur={vald.satt === 'flyg' ? turRetur : null} seniorer={seniorer} setSeniorer={setSeniorer} />
                  {vald.satt === 'flyg' && !hemat && turRetur && (
                    <TurRetur tr={turRetur} datum={visDatum} retur={visHem} ort={ort} antal={antal} barn={barn} />
                  )}
                  <Spara resa={vald} andra={andraHallet(vald.satt)} hemat={hemat} hem={hem} stuga={stuga} fran={franPunkt} till={tillPunkt} ort={ort} datum={visDatum} tid={sokt?.tid || tid} hemDatum={visHem} hemTid={hemTid} antal={antal} barn={barn} />
                </>
              ) : (
                <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)', margin: 0 }}>
                  {soker ? 'Räknar ut resorna …' : 'Välj ett färdsätt ovanför.'}
                </p>
              )}
            </div>
          </div>
          </>
          )}
        </div>
      )}

      {boende && (visaDetaljer || (helsida && !resor)) && (
        <Boende ort={ort} boende={boende} alder={alderKlar} framme={boendeFran(hemat ? sparat.dit?.[ditSatt] : vald, ortZon) || (!vald && datumValt && tid >= '20:00' && hem && nattag(ort.slug, hem, datum) ? plusDagar(datum, 1) : null)} sen={sentFramme(hemat ? sparat.dit?.[ditSatt] : vald, ortZon)} datum={datumValt ? (sokt?.datum || datum) : null} hemDatum={datumValt ? (sokt?.hemDatum || hemDatum) : null} antal={antal} barn={barn} ordning={boendeOrdning} setOrdning={setBoendeOrdning} />
      )}
    </div>
  )
}

// ── Boendet ─────────────────────────────────────────────────────────────

/**
 * Dagen boendet behövs från enligt resan dit. Framme före klockan sex har
 * man inte sovit någon annanstans, så då gäller avresedagens natt.
 */
function boendeFran(dit, zon = 'Europe/Stockholm') {
  if (!dit || dit.saknas || !Number.isFinite(dit.slut)) return null
  const t = Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: zon }).format(new Date(dit.slut)))
  return t >= 6 ? datumFor(dit.slut) : null
}

/** "Dit: lör 20 feb 07.00, framme 22.21, natt i Sveg" för sammanfattningen. */
function resTid(r, namn, orter = []) {
  if (!r || r.saknas || !Number.isFinite(r.start)) return null
  const SATTNAMN = { bil: 'bil', tag: 'tåg och buss', flyg: 'flyg' }
  const natt = r.pauser?.filter((p) => p.natt) || []
  const nattText = natt.length ? `, ${natt.length === 1 ? 'en natt' : `${natt.length} nätter`} på vägen${orter.length ? ` (${orter.join(', ')})` : ''}` : ''
  const fram = dagarSenare(r.start, r.slut) ? `${dag(r.slut).replace(/ \d+ \S+$/, '')} ${klocka(r.slut)}` : klocka(r.slut)
  const satt = arNattag(r) ? 'nattåg' : r.satt === 'tag' ? kollektivNamn(r).toLowerCase() : SATTNAMN[r.satt] || r.satt
  // Framme mellan midnatt och fem på bilen: säg det, så att ingen missar nattkörningen.
  const t = Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(r.slut)))
  const sent = r.satt === 'bil' && t < 5 ? ', körning in på natten' : ''
  // Flygnummer och tider, så att gruppen kan boka samma flyg.
  const flyg = r.satt === 'flyg' ? r.etapper.filter((e) => e.typ === 'flyg').map((e) => {
    const delar = e.delar?.length && e.delar.every((d) => d.nummer && d.avgang) ? e.delar : null
    return delar
      ? delar.map((d) => `${d.nummer} ${d.fran}–${d.till} ${klocka(Date.parse(d.avgang))}`).join(', byte, ')
      : `${e.linje ? `${e.linje} ` : ''}${e.fran.kod || e.fran.namn}–${e.till.kod || e.till.namn} ${klocka(e.start)}`
  }).join(', ') : ''
  return `${namn}: ${satt}, ${dag(r.start)} ${klocka(r.start)}, ${namn === 'Hem' ? 'hemma' : 'framme'} ${fram}${nattText}${sent}.${flyg ? ` Flyg: ${flyg}.` : ''}`
}

/** En post under Ingår inte, skriven så att dit och hem blir samma rad. */
function somTillkommer(t) {
  const x = t.replace(/ \(.*\)$/, '').replace(/, för hela resan$/, '')
  if (/^tåg eller buss (hem från flygplatsen|till flygplatsen hemma)$/.test(x)) return 'tåg eller buss mellan hemmet och flygplatsen'
  if (/^tåg eller buss (till|från) flygplatsen$/.test(x)) return 'tåg eller buss mellan flygplatsen och orten'
  if (/^transfer (till|från) flygplatsen$/.test(x)) return 'transfer mellan flygplatsen och orten'
  return x
}

/** Klockslaget om resan dit är framme sent (efter 22 eller före sex). */
function sentFramme(dit, zon = 'Europe/Stockholm') {
  if (!dit || dit.saknas || !Number.isFinite(dit.slut)) return null
  const d = new Date(dit.slut)
  const t = Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: zon }).format(d))
  if (t >= 6 && t < 22) return null
  return new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: zon }).format(d).replace(':', '.')
}

/** Rolfs färdiga skidresor (flyg, hotell, transfer), sidorna lästa 2026-12-03. */
const ROLFS = {
  engelberg: { namn: 'Engelberg', url: 'https://www.rolfsbuss.se/flyg/skidorengelberg' },
  'bad-gastein': { namn: 'Gasteinertal (Bad Hofgastein)', url: 'https://www.rolfsbuss.se/flyg/skidorgastein' },
  saalbach: { namn: 'Saalbach', url: 'https://www.rolfsbuss.se/flyg/skidorsaalbach' },
}

/** Booking-sökningen med läsarens datum och sällskap, när de är valda. */
function Boende({ ort, boende, alder = null, sen = null, framme: framDag, datum: avresa, hemDatum, antal, barn, ordning, setOrdning }) {
  // Kommer resan fram en senare dag (nattåget, en natt på vägen) börjar
  // boendet den dagen, så att ingen natt betalas i onödan.
  const senare = avresa && hemDatum && framDag && framDag > avresa && framDag < hemDatum
  const datum = senare ? framDag : avresa
  const natter = datum && hemDatum ? Math.round((Date.parse(hemDatum) - Date.parse(datum)) / 86400000) : 0
  const vuxna = antal - barn
  // Stora sällskap får välja mellan ett boende för alla och flera hotellrum.
  const [rumVal, setRum] = useState(1)
  const rumAlt = antal >= 5 && vuxna >= 2
    ? [{ value: 1, label: 'Ett boende för alla' }, ...Array.from({ length: Math.min(vuxna, 5) - 1 }, (_, i) => ({ value: i + 2, label: `${i + 2} rum` }))]
    : null
  // Ett dolt val skickas inte vidare.
  const rum = rumAlt ? Math.min(rumVal, rumAlt.length) : 1
  return (
    <section style={{ marginTop: 34, background: KORT, border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 'clamp(18px, 3vw, 26px)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
      <div style={{ minWidth: 0, flex: '1 1 320px' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: 26, letterSpacing: '0.03em', margin: '0 0 4px', color: TEXT }}>Boende i {ort.namn}</h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.55, color: 'rgba(240,236,228,0.65)', margin: 0 }}>
          {datum
            ? `${senare ? `Resan du valt är framme ${dag(svenskTid(framDag, '12:00'))}, så sökningen börjar då. ` : ''}Sökningen gäller ${kortDatum(datum)}–${kortDatum(hemDatum)}, ${natter} ${natter === 1 ? 'natt' : 'nätter'}, ${antal} ${antal === 1 ? 'person' : 'personer'}${barn ? `, varav ${barn} barn${alder ? ` (${alder.join(' och ')} år)` : ' (välj barnens ålder ovanför, annars frågar Booking)'}` : ''}. `
            : 'Välj datum ovanför, så söker Booking på just dina nätter. '}
          {sen ? `${antal === 1 ? 'Du' : 'Ni'} är framme först ${sen}, så kolla att boendet tar emot sen incheckning. ` : ''}
          Har du redan bokat? Lägg till adressen ovanför, så går resan ända fram.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px', marginTop: 12 }}>
          {rumAlt && (
            <div style={{ display: 'grid', gap: 4, fontSize: 14, color: 'rgba(240,236,228,0.7)' }}>
              <span id="boende-rum-etikett" onClick={fokuseraValjare}>Rum</span>
              <Valjare etikettId="boende-rum-etikett" value={rum} alternativ={rumAlt} onChange={setRum} />
            </div>
          )}
          <div style={{ display: 'grid', gap: 4, fontSize: 14, color: 'rgba(240,236,228,0.7)' }}>
            <span id="boende-ordning-etikett" onClick={fokuseraValjare}>Ordning</span>
            <Valjare etikettId="boende-ordning-etikett" value={ordning} alternativ={[{ value: 'booking', label: 'Bookings förslag' }, { value: 'pris', label: 'Lägst pris först' }]} onChange={setOrdning} />
          </div>
        </div>
        {rumAlt && (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.55, color: 'rgba(240,236,228,0.65)', margin: '8px 0 0' }}>
            {rum === 1
              ? 'Ett boende för alla ger mest stugor och lägenheter. Vill ni bo på hotell, välj hur många rum ni behöver.'
              : `Booking söker ${rum} rum för ${antal} personer och fördelar er själv; ni kan ändra det på Bookings sida.`}
          </p>
        )}
      </div>
      <div>
        <Partnerlank sid={`resa-boende-${ort.slug}`} sok={{ destination: boende, ...(datum ? { checkin: datum, checkout: hemDatum } : {}), vuxna, barn, alder, rum, ordning }} style={{ display: 'inline-block', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#121110', background: ACCENT, borderRadius: 8, padding: '12px 18px', textDecoration: 'none' }}>
          {datum ? 'Se lediga boenden för dina datum på Booking ›' : 'Sök boende på Booking ›'}
        </Partnerlank>
        {/* Rolfs har redan raden om flyg och hotell där båda finns. */}
        {!ROLFS[ort.slug] && <SemboPlanerare slug={ort.slug} namn={ort.namn} />}
        {ROLFS[ort.slug] && (
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '12px 0 0', lineHeight: 1.5 }}>
            Hellre allt i ett? Rolfs säljer skidresor till {ROLFS[ort.slug].namn} med flyg, hotell och transfer.{' '}
            <Partnerlank partner="rolfs" sid={`resa-paket-${ort.slug}`} sok={{ url: ROLFS[ort.slug].url }} markningStyle={{ margin: '6px 0 2px' }} style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap' }}>Se resan hos Rolfs ›</Partnerlank>
          </div>
        )}
      </div>
    </section>
  )
}

// ── Jämförelsen ─────────────────────────────────────────────────────────

/**
 * Bil, tåg och flyg sida vid sida: resan dit och hem för hela sällskapet,
 * räknad på samma sätt som under Vad kostar resan, utan liftkort och boende.
 */
function Jamforelse({ resor, andra, hemat, antal, barn, land, slug, egnaSkidor, unga = false, bilInst, kurser }) {
  const vuxna = antal - barn
  const bil = bilTal(bilInst, antal)
  const rader = SATT.filter((s) => resor?.[s] && !resor[s].saknas && Number.isFinite(resor[s].start)).map((s) => {
    const r = resor[s]
    const a = andra(s)
    const k = kostnad(r, { vuxna, barn, land, slug, egnaSkidor, unga, hemat }, bil, kurser)
    const ak = a && !a.saknas ? kostnad(a, { vuxna, barn, land, slug, egnaSkidor, unga, hemat: !hemat }, bil, kurser) : null
    const t = ditOchHem(k, ak, s === 'bil')
    const lista = [...new Set([...k.ovrigt, ...(ak?.ovrigt || [])].map(somTillkommer))]
    return { s, r, ...t, tillkommer: lista.length, forsta: lista[0] }
  })
  if (rader.length < 2) return null
  const tio = (x) => heltal(Math.round(x / 10) * 10)
  const belopp = (x, y, del = 1) => (Math.round(x / del / 10) === Math.round(y / del / 10) ? `ca ${tio(x / del)} kr` : `${tio(x / del)}–${tio(y / del)} kr`)
  return (
    <section style={{ margin: '14px 0 0', padding: '12px 16px', background: '#1c1a17', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, fontFamily: 'var(--font-body)' }}>
      <h3 style={{ ...etikett, margin: '0 0 8px' }}>Resan dit och hem för {antal === 1 ? 'dig' : `er ${antal}`}</h3>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 14px', fontSize: 15, lineHeight: 1.4 }}>
        {rader.map((x) => (
          <div key={x.s} style={{ display: 'contents' }}>
            <dt style={{ color: TEXT, fontWeight: 600 }}>{sattNamn(x.r)}</dt>
            <dd style={{ margin: 0, color: 'rgba(240,236,228,0.85)', fontVariantNumeric: 'tabular-nums' }}>
              {x.hog > 0 ? belopp(x.lag, x.hog) : 'pris hos bolagen'}
              {x.hog > 0 && antal > 1 && <span style={{ color: 'rgba(240,236,228,0.66)' }}>{` (${belopp(x.lag, x.hog, antal)} per person)`}</span>}
              {x.hog > 0 && x.tillkommer > 0 && <span style={{ color: 'rgba(240,236,228,0.66)' }}>{x.tillkommer === 1 ? ` + ${x.forsta}, som inte är räknat` : ` + ${x.tillkommer} saker utan pris`}</span>}
              {x.hog > 0 && x.gissadHem && <span style={{ color: 'rgba(240,236,228,0.66)' }}>{hemat ? ', utresan räknad som hemresan' : ', hemresan räknad som utresan'}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <p style={{ margin: '8px 0 0', fontSize: 14, color: 'rgba(240,236,228,0.66)', lineHeight: 1.5 }}>
        Utan liftkort och boende. Det som saknar pris står under Vad kostar resan för varje färdsätt.
      </p>
    </section>
  )
}

// ── Snälltågets Sälentåg ────────────────────────────────────────────────

/**
 * Google visar inte transferbussen från Mora, så tåget till Sälen läggs
 * fram här när det kör den lördag läsaren reser, eller en lördag nära den.
 * Tiderna kommer från lib/resa/salentaget.js.
 */
function Salentaget({ ort, hem, mal, datum, hemat, utresa, tag, onByt }) {
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const t = salentaget(ort.slug, hem, mal, datum, { hemat, efter: hemat ? (utresa > idag ? utresa : idag) : idag })
  if (!t) return null
  const lank = (
    <Partnerlank partner="direkt" sid={`resa-salentag-${ort.slug}`} sok={{ url: SALENTAGET_KALLA }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>
      Snälltågets sida ›
    </Partnerlank>
  )
  if (!t.kor) {
    const vag = hemat ? `från Mora till ${t.station}` : `från ${t.station} till Mora`
    const kort = (d) => dag(svenskTid(d, '12:00')).replace(/^\S+ /, '')
    const lista = t.dagar && t.dagar.length > 1
      ? `${t.dagar.slice(0, -1).map(kort).join(', ')} och ${kort(t.dagar.at(-1))}`
      : null
    return (
      <p className="resa-notis" style={{ margin: '14px 0 0' }}>
        <strong>Tåg och buss {hemat ? 'hem från' : 'till'} Sälen.</strong>{' '}
        {t.annanVag
          ? `Den här lördagen går Snälltåget ${t.annanVag} och inte förbi ${t.station}. `
          : `Snälltåget går vissa lördagar ${vag}, med en buss ${hemat ? 'från Sälen till Mora' : 'vidare till Sälen'} som Google inte visar. `}
        Närmaste lördag med tåg {hemat ? 'hem till' : 'från'} {t.station} är {dag(svenskTid(t.nasta, '12:00'))}.
        {lista && ` Tåget går ${hemat ? 'till' : 'från'} ${t.station} lördagarna ${lista}.`}
        {hemat && ' Flyttar du hemresan kan resten av veckan behöva flyttas också.'} {lank}
      </p>
    )
  }
  return (
    <div className="resa-notis" style={{ margin: '14px 0 0' }}>
      <strong>{hemat ? 'Snälltåget och bussen går hem från Sälen den här lördagen.' : 'Snälltåget och bussen går till Sälen den här lördagen.'}</strong>{' '}
      {hemat
        ? <>Bussen går från {t.torg.namn} {t.torg.tid} och är i Mora {t.buss.mora}. Tåget från Mora {MORA_AVGANG} är i {t.station} {t.tid}.</>
        : <>Tåget går från {t.station} {t.tid} och är i Mora {MORA_FRAMME}. Bussen från Mora {t.buss.mora} är vid {t.torg.namn} {t.torg.tid}.</>}
      {' '}Bussen läggs till när du bokar tåget till en hållplats i Sälen, och priset ser du när du söker. Skidor kostar {SALENTAGET_SKIDOR}. {tag?.snalltaget
        ? 'Tågkortet ovanför visar den här resan. '
        : tag?.alternativ?.snalltaget ? 'Tågkortet ovanför visar en annan väg som Google hittade. ' : ''}Tiderna är preliminära. {lank}
      {tag?.alternativ && !tag.saknas && (
        <div style={{ marginTop: 10 }}>
          <button type="button" onClick={onByt} style={{ background: 'none', border: `1px solid ${ACCENT}`, color: ACCENT, borderRadius: 8, padding: '10px 14px', fontSize: 15, fontWeight: 600, cursor: 'pointer', minHeight: 44 }}>
            {tag.snalltaget ? 'Visa Googles väg i stället' : 'Visa Snälltåget i stället'}
          </button>
        </div>
      )}
      <details style={{ marginTop: 8 }}>
        <summary style={{ cursor: 'pointer', color: 'rgba(240,236,228,0.7)', fontSize: 14.5 }}>Alla hållplatser för bussen</summary>
        <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 14.5, color: 'rgba(240,236,228,0.75)' }}>
          {hemat && t.buss.torg.map((x) => <li key={x.namn}>{x.namn} {x.tid}</li>)}
          <li>Mora {t.buss.mora}{hemat ? ' (framme)' : ' (avgång)'}</li>
          {!hemat && t.buss.torg.map((x) => <li key={x.namn}>{x.namn} {x.tid}</li>)}
        </ul>
      </details>
    </div>
  )
}

// ── Nattåget ─────────────────────────────────────────────────────────────

/** Google visar inte nattågen till fjällen, så de läggs fram här. */
function Nattaget({ ort, hem, datum, hemDatum, hemat, antal, barn = 0, alder = null, boende, tagStart, soker, provat, onVisa, ordning }) {
  const n = nattag(ort.slug, hem, hemat ? hemDatum : datum)
  if (!n) return null
  const morgon = plusDagar(datum, 1)
  // Visar tågkortet redan en kvällsavgång är det nattåget (hem: kvällståget).
  const timme = Number.isFinite(tagStart) ? Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(tagStart))) : -1
  const visar = timme >= (hemat ? 16 : 20)
  const knapp = !visar && onVisa && !provat
  // Hem visar kortet ofta eftermiddagståget; SJ:s nattåg går senare på kvällen.
  const sjHem = hemat && visar && timme < 19 && onVisa && !provat && n.tag.some((t) => t.bolag === 'SJ')
  const misslyckat = provat && !soker && !visar
  return (
    <div className="resa-notis" style={{ margin: '0 0 14px' }}>
      <strong>{hemat ? `Tågen hem från ${n.station}.` : `Nattåget till ${n.station}.`}</strong>{' '}
      {hemat
        ? (visar ? 'Tågkortet nedanför visar en eftermiddags- eller kvällsavgång hem; jämför med tiderna hos bolagen.' : misslyckat ? 'Planeraren hittade ingen kvällsavgång den dagen; se tiderna hos bolagen nedanför.' : 'Tågkortet nedanför visar den resa kartan hittar från klockan du valt, och det är inte kvällståget.')
        : `Med nattåget åker du på kvällen ${dag(svenskTid(datum, '12:00'))} och vaknar i ${n.station}. ${visar ? 'Tågkortet nedanför visar kvällsavgången med tider från din station.' : misslyckat ? 'Planeraren hittade ingen kvällsavgång den dagen; se tiderna hos bolagen nedanför.' : 'Tågkortet nedanför visar den resa kartan hittar från din tid, och det är inte nattåget.'}`}
      {knapp && (
        <button type="button" className="resa-sparknapp" onClick={onVisa} disabled={soker} style={{ marginTop: 10, display: 'flex' }}>
          {hemat ? 'Visa kvällståget hem i planeraren' : 'Visa nattåget i planeraren'}
        </button>
      )}
      {sjHem && (
        <button type="button" className="resa-sparknapp" onClick={() => onVisa('19:00')} disabled={soker} style={{ marginTop: 10, display: 'flex' }}>
          Visa SJ:s nattåg hem i planeraren
        </button>
      )}
      <ul style={{ margin: '8px 0 0', paddingLeft: 18, display: 'grid', gap: 6 }}>
        {n.tag.map((t) => (
          <li key={t.bolag}>
            <span style={{ fontWeight: 600, color: TEXT }}>{t.namn}.</span>{' '}
            {hemat ? t.hem : t.text}
            {!hemat && !t.kor && ' Inte den kvällen du valt.'}{' '}
            <Partnerlank partner="direkt" sok={{ url: hemat ? t.kallaHem : t.kalla }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>
              {(!hemat && t.kallaText) || `Pris och biljett hos ${t.bolag}`} ›
            </Partnerlank>
          </li>
        ))}
      </ul>
      <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'rgba(240,236,228,0.66)' }}>
        Sittplats, liggvagn och sovvagn har olika pris, och unga under 26 får rabatt hos båda bolagen. Priset ser du när du söker på datumet.
      </p>
      {!hemat && boende && hemDatum > morgon && (
        <div style={{ margin: '10px 0 0' }}>
          Med nattåget sover du första natten på tåget, så boendet behövs från {dag(svenskTid(morgon, '12:00'))}.{' '}
          <Partnerlank sid={`resa-nattag-${ort.slug}`} sok={{ destination: boende, checkin: morgon, checkout: hemDatum, vuxna: antal - barn, barn, alder, ordning }} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>
            Boende från {kortDatum(morgon)} på Booking ›
          </Partnerlank>
        </div>
      )}
    </div>
  )
}

// ── Vad resan kostar ────────────────────────────────────────────────────

/** SkiStars senaste pris och bokningsläge för veckan (app/api/boende), eller null. */
function useBoendeLive(slug, checkin, antal) {
  const [svar, setSvar] = useState(null)
  const fraga = slug && checkin && antal <= 6 ? `/api/boende?ort=${slug}&checkin=${checkin}&antal=${antal}` : null
  useEffect(() => {
    if (!fraga) return undefined
    let aktuell = true
    fetch(fraga).then((r) => r.json())
      .then((d) => aktuell && setSvar({ fraga, pris: d.pris || null }))
      .catch(() => aktuell && setSvar({ fraga, pris: null }))
    return () => { aktuell = false }
  }, [fraga])
  return fraga && svar?.fraga === fraga ? svar.pris : null
}

/**
 * Lägsta priset tur och retur för utresans flygplatser, med hemdagen.
 * Hämtas en gång per flygplatspar och datum.
 */
function useTurRetur(flyget, datum, retur) {
  const [svar, setSvar] = useState(null)
  const fraga = flyget ? `/api/flyg?fran=${flyget.fran}&till=${flyget.till}&datum=${datum}&retur=${retur}` : null
  useEffect(() => {
    if (!fraga) return undefined
    let aktuell = true
    fetch(fraga).then((r) => r.json())
      .then((d) => aktuell && setSvar({ fraga, tr: d.turRetur || null }))
      .catch(() => aktuell && setSvar({ fraga, tr: null }))
    return () => { aktuell = false }
  }, [fraga])
  const tr = fraga && svar?.fraga === fraga ? svar.tr : null
  return tr && Number.isFinite(tr.pris) ? { ...tr, fran: flyget.fran, till: flyget.till } : null
}

function TurRetur({ tr, datum, retur, ort, antal, barn }) {
  const { fran, till } = tr
  if (!tr) return null
  return (
    <section style={{ marginTop: 18, padding: '14px 16px', background: 'rgba(212,165,116,0.08)', border: '1px solid rgba(212,165,116,0.3)', borderRadius: 10 }}>
      <div style={{ ...etikett, marginBottom: 6 }}>Tur och retur {fran}–{till}, {kortDatum(datum)}–{kortDatum(retur)}</div>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: TEXT, lineHeight: 1.5 }}>
        Från <strong>{heltal(Math.round(tr.pris))} kr</strong> per vuxen, båda vägarna{tr.vaska === 'reported_included' ? ', med en incheckad väska' : tr.vaska === 'estimated' ? ', med uppskattad väskavgift' : ''}.
        {antal > 1 && <> För er {antal}: ca <strong>{heltal(Math.round(tr.pris * antal / 10) * 10)} kr</strong>.</>}
      </div>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.78)', margin: '6px 0 0', lineHeight: 1.5 }}>
        Biljetten tur och retur ersätter två enkelresor och är oftast billigare. Skidväskan och vägen mellan flygplatsen och orten tillkommer åt båda hållen, som i kostnaden ovanför.
      </p>
      <div style={{ marginTop: 10 }}>
        <Partnerlank partner="aviasales" sid={`resa-turretur-${ort.slug}`} sok={{ url: medResenarer(tr.lank, antal, barn) }} style={knappLiten} markningStyle={{ marginBottom: 6 }}>
          Se tur och retur ›
        </Partnerlank>
      </div>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.7)', margin: '8px 0 0', lineHeight: 1.5 }}>
        Dagens lägsta pris för de dagarna, med högst ett byte. Tiderna kan skilja sig från flyget ovanför, och priset hos Aviasales kan ha ändrats.
      </p>
    </section>
  )
}


const manad = (d) => new Intl.DateTimeFormat('sv-SE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))

const kortDatum = (d) => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)).replace('.', '')

/** Bilens tal ur läsarens fält; ett orimligt tal ger standardvärdet. */
const bilTal = (inst, antal) => ({
  forbrukning: rimligt(inst.forbrukningText, 0.2, 3) ?? STANDARD_FORBRUKNING,
  literpris: rimligt(inst.literprisText, 5, 50) ?? STANDARD_LITERPRIS,
  bilar: Math.min(inst.bilar || bilarFor(antal), antal),
})

function Kostnad({ resa, nattOrter = [], antal, barn = 0, alder = null, kurser, hemat, land, slug, liftkort, alderRegler = null, rubrik = null, natter = 7, delaLank = null, andraHallet = null, egnaSkidor = true, setEgnaSkidor, unga = false, setUnga, bilInst, setBilInst, flygTurRetur = null, seniorer = 0, setSeniorer }) {
  // Fälten sparar det läsaren skriver; räkningen tar standardvärdet tills
  // talet är rimligt, så att "0," går att skriva på väg mot 0,7.
  // Startvärdena kan komma från en delad länk; ändringar skrivs tillbaka
  // till adressen, så att Dela resan ger mottagaren samma siffror.
  const { forbrukningText, literprisText } = bilInst
  const setForbrukning = (v) => { setBilInst((b) => ({ ...b, forbrukningText: v })); skrivParam('lpm', rimligt(v, 0.2, 3) == null || rimligt(v, 0.2, 3) === STANDARD_FORBRUKNING ? null : String(rimligt(v, 0.2, 3))) }
  const setLiterpris = (v) => { setBilInst((b) => ({ ...b, literprisText: v })); skrivParam('lpris', rimligt(v, 5, 50) == null || rimligt(v, 5, 50) === STANDARD_LITERPRIS ? null : String(rimligt(v, 5, 50))) }
  const setBilar = (v) => { setBilInst((b) => ({ ...b, bilar: v })); skrivParam('bilar', v ? String(v) : null) }
  const { forbrukning, literpris, bilar } = bilTal(bilInst, antal)
  const flygEtapp = resa.etapper?.find((e) => e.typ === 'flyg')
  const parkeringArlanda = (hemat ? flygEtapp?.till?.kod : flygEtapp?.fran?.kod) === 'ARN'
  const k = kostnad(resa, { vuxna: antal - barn, barn, land, slug, egnaSkidor, unga, hemat }, { forbrukning, literpris, bilar }, kurser)
  const tal = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }
  const bil = resa.satt === 'bil'
  const radStil = { fontFamily: 'var(--font-body)', fontSize: 14.5 }
  const dov = 'rgba(240,236,228,0.7)'
  // Bilen kör samma väg hem, så tur och retur är dubbla summan.
  const turRetur = bil ? Math.round(k.summa * 2 - (k.engang || 0)) : null

  return (
    <section style={{ marginTop: 22 }}>
      {bil && k.krav.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <h3 style={{ ...etikett, margin: '0 0 10px' }}>Det här gäller på vägen</h3>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {k.krav.map((x) => (
              <li key={x.rubrik} style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.55, color: 'rgba(240,236,228,0.75)' }}>
                <span style={{ fontWeight: 600, color: TEXT }}>{x.rubrik}.</span> {x.text}
                {x.kalla && <> <a href={x.kalla} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap', display: 'inline-block', padding: '12px 0', margin: '-12px 0' }}>Källa ›</a></>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '14px 16px' }}>
        <h3 style={{ ...etikett, margin: '0 0 10px' }}>Vad kostar resan {hemat ? 'hem' : 'dit'}</h3>
        {bil && antal > 1 && (
          <div className="resa-falt" style={{ marginBottom: 12, maxWidth: 220 }}>
            <span style={etikett} id="resa-bilar-etikett" onClick={fokuseraValjare}>Antal bilar</span>
            <Valjare
              etikettId="resa-bilar-etikett"
              value={bilar}
              alternativ={Array.from({ length: Math.min(antal, 4) }, (_, i) => ({ value: i + 1, label: `${i + 1} ${i ? 'bilar' : 'bil'}` }))}
              onChange={setBilar}
            />
          </div>
        )}
        {k.rader.length > 0 && (
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '8px 16px', ...radStil }}>
            {k.rader.map((x) => (
              <div key={x.namn} style={{ display: 'contents' }}>
                <dt style={{ color: 'rgba(240,236,228,0.8)' }}>
                  {x.namn}
                  {x.not && <span style={{ display: 'block', fontSize: 14.5, color: 'rgba(240,236,228,0.66)' }}>{x.not}</span>}
                </dt>
                <dd style={{ margin: 0, color: TEXT, textAlign: 'right', ...tal }}>{heltal(Math.round(x.kr))} kr</dd>
              </div>
            ))}
            <dt style={{ fontWeight: 600, color: TEXT, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8 }}>
              {bil ? `${k.bilar > 1 ? `${k.bilar} bilar` : 'Bilen'}, enkel väg` : k.spann.length ? (resa.satt === 'flyg' && !k.ofullstandig && k.rader.every((x) => /^(Flyget|Skidbagage)/.test(x.namn)) ? 'Flyg och bagage' : 'Med fast pris') : k.ovrigt.length ? 'Summa med pris här' : 'Totalt'}
            </dt>
            <dd style={{ margin: 0, fontWeight: 600, color: ACCENT, textAlign: 'right', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8, ...tal }}>
              {heltal(Math.round(k.summa))} kr
            </dd>
            {bil && (
              <>
                <dt style={{ color: 'rgba(240,236,228,0.8)' }}>Tur och retur</dt>
                <dd style={{ margin: 0, color: TEXT, textAlign: 'right', ...tal }}>{heltal(Math.round(turRetur))} kr</dd>
              </>
            )}
          </dl>
        )}
        {k.rader.length > 0 && k.antal > 1 && (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: dov, margin: '6px 0 0', textAlign: 'right' }}>
            {bil
              ? `${k.bilar > 1 ? `${heltal(Math.round(k.summa / k.bilar))} kr per bil enkel väg, ${heltal(Math.round(turRetur / k.bilar))} kr tur och retur. ` : ''}${heltal(Math.round(k.perPerson))} kr per person enkel väg, ${heltal(Math.round(turRetur / k.antal))} kr tur och retur`
              : `${heltal(Math.round(k.perPerson))} kr per person, enkel väg`}
          </p>
        )}
        {k.spann.length > 0 && (
          <div style={{ marginTop: k.rader.length ? 14 : 0 }}>
            <h4 style={{ ...etikett, margin: '0 0 6px' }}>Ungefär, enligt bolagens priser {manad(KOLLAT)}</h4>
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '6px 14px', ...radStil }}>
              {k.spann.map((x) => (
                <div key={x.namn} style={{ display: 'contents' }}>
                  <dt style={{ color: 'rgba(240,236,228,0.8)' }}>
                    {x.namn}{k.antal > 1 ? `, ${k.antal} personer` : ''}
                    <span style={{ display: 'block', fontSize: 14.5, color: dov, lineHeight: 1.5 }}>
                      {x.not}.{' '}
                      <Partnerlank partner="direkt" sok={{ url: x.kalla }} markning={null} style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap', display: 'inline-block', padding: '12px 0', margin: '-12px 0' }}>Källa och dagens pris ›</Partnerlank>
                    </span>
                  </dt>
                  <dd style={{ margin: 0, color: TEXT, textAlign: 'right', ...tal }}>{x.lag === x.hog ? `ca ${heltal(x.lag)}` : `${heltal(x.lag)}–${heltal(x.hog)}`} kr</dd>
                </div>
              ))}
              {k.rader.length > 0 && !k.ofullstandig && (
                <>
                  <dt style={{ fontWeight: 600, color: TEXT, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8 }}>Totalt {hemat ? 'hem' : 'dit'}, ungefär</dt>
                  <dd style={{ margin: 0, fontWeight: 600, color: ACCENT, textAlign: 'right', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8, ...tal }}>{k.spannLag === k.spannHog ? `ca ${heltal(Math.round((k.summa + k.spannLag) / 10) * 10)}` : `${heltal(Math.round((k.summa + k.spannLag) / 10) * 10)}–${heltal(Math.round((k.summa + k.spannHog) / 10) * 10)}`} kr</dd>
                </>
              )}
            </dl>
          </div>
        )}
        {k.ovrigt.length > 0 && (
          <div style={{ marginTop: k.rader.length || k.spann.length ? 14 : 0 }}>
            <h4 style={{ ...etikett, margin: '0 0 6px' }}>{k.rader.length || k.spann.length ? 'Ingår inte' : 'Priset står hos bolagen'}</h4>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 5 }}>
              {k.ovrigt.map((t) => (
                <li key={t} style={{ ...radStil, fontSize: 14, color: 'rgba(240,236,228,0.75)', lineHeight: 1.5, display: 'flex', gap: 8 }}>
                  <span aria-hidden="true" style={{ color: dov }}>–</span>
                  <div>
                    {t.replace(/\.$/, '').replace(/^./, (c) => c.toUpperCase())}
                    {/^parkeringen vid flygplatsen/.test(t) && parkeringArlanda && (
                      <div style={{ marginTop: 4 }}>
                        <Partnerlank partner="lindskrog" sid={`resa-parkering-${slug}`} sok={{}} markningStyle={{ margin: '2px 0' }} style={{ color: ACCENT, textDecoration: 'none' }}>Parkering vid Arlanda hos Lindskrog ›</Partnerlank>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        {bil && !['Sweden', 'Norway', 'Finland'].includes(land) && (
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '12px 0 0', lineHeight: 1.5 }}>
            Färja i stället för broarna: TT-Line kör bilfärjor från Trelleborg till Tyskland. Resan blir längre men du slipper Öresundsbron och Stora Bält; tider och pris står hos TT-Line.{' '}
            <Partnerlank partner="ttline" sid={`resa-farja-${slug}`} sok={{}} markningStyle={{ margin: '6px 0 2px' }} style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap' }}>Se färjorna hos TT-Line ›</Partnerlank>
          </div>
        )}
        {resa.satt === 'tag' && TILL_ORTEN[slug]?.unga && setUnga && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, minHeight: 44, fontFamily: 'var(--font-body)', fontSize: 14.5, color: TEXT, cursor: 'pointer' }}>
            <input type="checkbox" checked={unga} onChange={(e) => setUnga(e.target.checked)} style={{ width: 24, height: 24, flexShrink: 0, accentColor: ACCENT }} />
            {barn ? 'De vuxna är under 26 (ungdomspris)' : antal === 1 ? 'Jag är under 26 (ungdomspris)' : 'Vi är alla under 26 (ungdomspris)'}
          </label>
        )}
        {(resa.satt === 'flyg' || SKIDHYRA[slug]) && setEgnaSkidor && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, minHeight: 44, fontFamily: 'var(--font-body)', fontSize: 14.5, color: TEXT, cursor: 'pointer' }}>
            <input type="checkbox" checked={egnaSkidor} onChange={(e) => setEgnaSkidor(e.target.checked)} style={{ width: 24, height: 24, flexShrink: 0, accentColor: ACCENT }} />
            {resa.satt === 'flyg' ? 'Vi tar med egna skidor (skidväska på flyget)' : 'Vi tar med egna skidor'}{SKIDHYRA[slug] ? '; annars räknas skidhyran in i veckan' : ''}
          </label>
        )}
        {bil && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, color: dov }}>
              Förbrukning
              <input type="text" inputMode="decimal" value={String(forbrukningText ?? '').replace('.', ',')} onChange={(e) => setForbrukning(e.target.value.replace(/[^\d,.]/g, ''))} onBlur={() => setForbrukning(String(forbrukning))} aria-invalid={rimligt(forbrukningText, 0.2, 3) == null} className="resa-input resa-litet" /> l/mil
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, color: dov }}>
              Literpris
              <input type="text" inputMode="decimal" value={String(literprisText ?? '').replace('.', ',')} onChange={(e) => setLiterpris(e.target.value.replace(/[^\d,.]/g, ''))} onBlur={() => setLiterpris(String(literpris))} aria-invalid={rimligt(literprisText, 5, 50) == null} className="resa-input resa-litet" /> kr
            </label>
          </div>
        )}
        {liftkort && (() => {
          const vuxna = antal - barn
          // Samma uträkning som svaret överst och bokningslistan (lib/resa/veckan.js),
          // så att samma belopp står överallt. Resan åt andra hållet räknas som
          // samma resa en gång till tills den är uträknad.
          const w = veckan({ resa, andra: andraHallet, hemat, personer: { vuxna, barn, alder, seniorer, unga, egnaSkidor }, ort: { slug, land, liftkort, alder: alderRegler }, natter, bil: { forbrukning, literpris, bilar }, kurser, turRetur: flygTurRetur })
          const andraK = w.andraK
          const { andraOk, gissadHem } = w.resa
          const resan = w.resa.hog > 0
          const { dagar, regler, seniorKr, sen, vuxenKort, barnKort, okanda, gratisAr } = w.lift
          const hyr = w.hyr
          const hyra = w.delar.find((d) => d.id === 'hyra')?.lag || 0
          const kort = vuxenKort + (barnKort || 0) + hyra
          const lag = w.resa.lag
          const hog = w.resa.hog
          const okandaText = okanda ? `${okanda.length === 1 ? 'barnet' : 'barnen'} som är ${okanda.join(' och ')} år` : ''
          const tio = (x) => heltal(Math.round(x / 10) * 10)
          const ca = (x, y, del = 1) => (Math.round(x / del / 10) === Math.round(y / del / 10) ? `ca ${tio(x / del)}` : `${tio(x / del)}–${tio(y / del)}`)
          const resNamn = bil ? (k.rader.length > 1 ? 'Bränsle och avgifter dit och hem' : 'Bränsle dit och hem') : (w.medTr ? `Resan dit och hem, med en biljett tur och retur ${w.medTr.fran}–${w.medTr.till} (${heltal(Math.round(w.medTr.pris))} kr per vuxen)` : 'Resan dit och hem')
          const tillkommer = [...new Set([...k.ovrigt, ...(andraK?.ovrigt || [])].map(somTillkommer))]
          return (
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <h4 style={{ ...etikett, margin: '0 0 6px' }}>{natter >= 6 ? 'Veckan' : 'Resan'} för {antal === 1 ? 'dig' : 'er'}, utan boende</h4>
              <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '6px 14px', ...radStil }}>
                <dt style={{ color: 'rgba(240,236,228,0.8)' }}>{resNamn}{!resan || !gissadHem ? '' : hemat ? ' (utresan räknad som hemresan)' : ' (hemresan räknad som utresan tills du öppnar Hem)'}</dt>
                <dd style={{ margin: 0, ...tal }}>{resan ? `${ca(lag, hog)} kr` : 'pris hos bolagen'}</dd>
                <dt style={{ color: 'rgba(240,236,228,0.8)' }}>Liftkort {dagar === 6 ? 'sex dagar' : `${dagar} ${dagar === 1 ? 'dag' : 'dagar'}`}, {vuxna} {vuxna === 1 ? 'vuxen' : 'vuxna'}{sen ? `, varav ${sen} med seniorpris` : ''} (säsongen {liftkort.sasong}){regler?.kalla && <>{' '}<Partnerlank partner="direkt" sid={`resa-liftkort-${slug}`} sok={{ url: regler.kalla }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, display: 'inline-block', padding: '4px 0' }}>Priser och köp hos orten ›</Partnerlank></>}</dt>
                <dd style={{ margin: 0, ...tal }}>{dagar < 6 || sen ? `ca ${tio(vuxenKort)}` : heltal(vuxenKort)} kr</dd>
                {barnKort != null && (
                  <>
                    <dt style={{ color: 'rgba(240,236,228,0.8)' }}>{(() => {
                      // Barn vars pris bara står hos orten har en egen rad nedanför.
                      const kanda = okanda ? alder.filter((x) => !okanda.includes(x)) : alder
                      const ar = kanda.length ? kanda : alder
                      const allaGratis = ar.every((x) => gratisAr.includes(x))
                      return `Liftkort för ${ar.length === 1 ? 'barnet som är' : 'barnen som är'} ${ar.join(' och ')} år${allaGratis ? ', gratis' : gratisAr.length ? `, ${gratisAr.join(' och ')} år gratis` : ''}`
                    })()}</dt>
                    <dd style={{ margin: 0, ...tal }}>{barnKort ? `ca ${tio(barnKort)} kr` : '0 kr'}</dd>
                    {okanda && (
                      <>
                        <dt style={{ color: 'rgba(240,236,228,0.8)', paddingLeft: 12 }}>
                          Liftkort för {okandaText}: pris hos orten{' '}
                          <Partnerlank partner="direkt" sok={{ url: regler.kalla }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap', display: 'inline-block', padding: '4px 0' }}>Se priset ›</Partnerlank>
                        </dt>
                        <dd style={{ margin: 0, ...tal, color: dov }}>ingår inte</dd>
                      </>
                    )}
                  </>
                )}
                {hyr && (
                  <>
                    <dt style={{ color: 'rgba(240,236,228,0.8)' }}>Skidhyra {dagar === 6 ? 'sex dagar' : `${dagar} ${dagar === 1 ? 'dag' : 'dagar'}`}, {vuxna} {vuxna === 1 ? 'vuxen' : 'vuxna'}, från {heltal(hyr.kr)} kr per person hos {hyr.bolag}{' '}<Partnerlank partner="direkt" sid={`resa-skidhyra-${slug}`} sok={{ url: hyr.kalla }} markning={null} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600, display: 'inline-block', padding: '4px 0' }}>Källa ›</Partnerlank></dt>
                    <dd style={{ margin: 0, ...tal }}>ca {tio(hyra)} kr</dd>
                  </>
                )}
                <dt style={{ fontWeight: 600, color: TEXT }}>{resan ? 'Summa' : 'Summa utan resan'}{okanda ? `, utan liftkort för ${okandaText}` : ''}</dt>
                <dd style={{ margin: 0, fontWeight: 600, color: TEXT, ...tal }}>{ca(lag + kort, hog + kort)} kr</dd>
              </dl>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: dov, margin: '6px 0 0', lineHeight: 1.5 }}>
                {barn && barnKort == null
                  ? `Barnens liftkort ingår inte${!alder ? ': välj barnens ålder ovanför, så räknas de in där priset är känt' : regler?.gratis ? `: barn under ${regler.gratis} år åker gratis, äldre barn har ett lägre pris hos orten` : ': de är billigare och står hos orten'}. `
                  : antal > 1 && resan && !okanda ? `${ca(lag + kort, hog + kort, antal).replace(/^ca /, 'Ca ')} kr per person. ` : ''}
                {barnKort != null && (okanda ? `Liftkortet för ${okandaText} ingår inte${regler?.perDatum ? ', eftersom orten inte visar ett fast veckopris' : ''}; priset står hos orten. ` : 'Barnens liftkort är ortens barnpris. ')}
                {k.spann.length > 0 && 'Tåg och buss är ungefärliga spann. '}
                {resan && andraOk && resa.satt === 'flyg' && resa.vidare && andraHallet?.vidare && (() => {
                  const satt = (v) => (v.valt === 'kollektivt' ? 'tåg eller buss' : [30, 60].includes(v.taxiExtra) ? 'delad transfer' : 'egen taxi')
                  if (satt(resa.vidare) === satt(andraHallet.vidare)) return null
                  const [dit, hem] = hemat ? [andraHallet.vidare, resa.vidare] : [resa.vidare, andraHallet.vidare]
                  return `Summan räknar med ${satt(dit)} från flygplatsen dit och ${satt(hem)} till flygplatsen hem; byt på fliken ${hemat ? 'Dit' : 'Hem'}. `
                })()}
                {dagar < 6 ? `Liftkortet är räknat som ${dagar === 1 ? 'en sjättedel' : `${dagar} sjättedelar`} av ortens veckopris; kort för färre dagar kostar oftast lite mer per dag. ` : 'Liftkortet är ortens pris för en vecka i huvudsäsong. '}
                {barn ? '' : regler?.senior?.ingen ? 'Orten har inget seniorpris. ' : seniorKr ? `Seniorer från ${regler.senior.fran} år betalar ca ${tio(seniorKr)} kr för sex dagar; välj nedanför hur många ni är. ` : regler?.senior ? `Seniorer från ${regler.senior.fran} år har ett lägre pris hos orten. ` : 'Seniorer kan ha ett annat pris. '}
                {regler?.not ? `${regler.not} ` : ''}
                Andra veckor kan ha ett annat pris. {hyr ? `Skidhyran är bolagets lägsta onlinepris för enklaste paketet och blir dyrare i högsäsong${barn ? '; barnens hyra tillkommer' : ''}. Boende tillkommer` : 'Boende och skidhyra tillkommer'}{tillkommer.length ? ', liksom det som står under Ingår inte' : ''}.
              </p>
              {seniorKr && vuxna > 0 && !barn && (
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: dov, margin: '10px 0 0', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span id="resa-senior-etikett">Varav {regler.senior.fran} år eller äldre</span>
                  <Valjare
                    etikett={`Varav ${regler.senior.fran} år eller äldre`}
                    className="valj-liten"
                    value={String(sen)}
                    alternativ={Array.from({ length: vuxna + 1 }, (_, i) => ({ value: String(i), label: i === 0 ? 'ingen' : String(i) }))}
                    onChange={(v) => setSeniorer(Number(v))}
                  />
                </div>
              )}
              {rubrik && (
                <Kopiera lank={delaLank} text={[
                  `${rubrik}, ${antal} ${antal === 1 ? 'person' : 'personer'}${bil && k.bilar > 1 ? `, ${k.bilar} bilar` : ''}:`,
                  ...[[hemat ? andraHallet : resa, 'Dit'], [hemat ? resa : andraHallet, 'Hem']].map(([r, namn]) => resTid(r, namn, r === resa ? nattOrter : [])).filter(Boolean),
                  resan ? `${resNamn} ${ca(lag, hog)} kr${antal > 1 ? ` (${bil && k.bilar > 1 ? `${ca(lag, hog, k.bilar)} kr per bil, ` : ''}${ca(lag, hog, antal)} kr per person)` : ''}.` : 'Resan: pris hos bolagen.',
                  `Liftkort ${dagar === 6 ? 'sex dagar' : `${dagar} ${dagar === 1 ? 'dag' : 'dagar'}`} ca ${tio(kort - hyra)} kr${barnKort ? `, varav barnen ${tio(barnKort)} kr` : ''}${vuxna > 1 && !sen ? ` (${tio(vuxenKort / vuxna)} kr per vuxen)` : sen ? `, varav ${sen} med seniorpris` : ''}.`,
                  hyr ? `Skidhyra ca ${tio(hyra)} kr (från ${heltal(hyr.kr)} kr per vuxen hos ${hyr.bolag}).` : '',
                  !resan ? `Totalt ca ${tio(kort)} kr, utan resan och boendet.`
                    : !barn && antal > 1 ? `Totalt ${ca(lag + kort, hog + kort, antal)} kr per person, utan boende.` : `Totalt ${ca(lag + kort, hog + kort)} kr, utan boende.`,
                  barn && barnKort == null ? 'Barnens liftkort ingår inte.' : okanda ? `Liftkortet för ${okandaText} ingår inte (pris hos orten).` : '',
                  tillkommer.length ? `Tillkommer: ${tillkommer.join(', ')}.` : '',
                ].filter(Boolean).join('\n')} />
              )}
            </div>
          )
        })()}
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)', lineHeight: 1.55, margin: '10px 0 0' }}>
          {bil && (literpris === STANDARD_LITERPRIS && forbrukning === STANDARD_FORBRUKNING ? `Literpriset ${STANDARD_LITERPRIS} kr och förbrukningen ${String(STANDARD_FORBRUKNING).replace('.', ',')} l/mil är antaganden; ändra dem till din bil. ` : `Räknat med dina tal: ${String(forbrukning).replace('.', ',')} l/mil och ${String(literpris).replace('.', ',')} kr/l. `)}
          {resa.satt === 'flyg' && (resa.flyget?.live ? `Flygpriset är dagens lägsta för det flyget${resa.etapper.some((e) => e.vaska === 'reported_included') ? ', med en incheckad väska per person,' : resa.etapper.some((e) => e.vaska === 'estimated') ? ', med uppskattad avgift för en incheckad väska,' : ''} och kan ha ändrats. ` : 'Flygpriset är det lägsta Aviasales sett nyligen och kan ha ändrats. ')}
          {k.ovrigt.length > 0 && 'Vi räknar bara in det vi har ett säkert pris på; resten står hos bolagen. '}
          {land !== 'Sweden' && 'Utländska priser räknas om till kronor med dagens kurs.'}
        </p>
      </div>
    </section>
  )
}

// ── Dela och spara ──────────────────────────────────────────────────────

// "Din position" säger mottagaren av en delad länk ingenting.
const plats = (p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${(p.namn === 'Din position' ? 'Startpunkt' : (p.adress || p.namn || ''))}`

/** Bilens inställningar i adressen, som Kostnad skriver och läser. */
const BILPARAM = ['bilar', 'lpm', 'lpris']
/** Ett flyg i adressen: ARNINN202703061140. */
const flygNyckel = (f) => (f?.avgang ? `${f.fran}${f.till}${String(f.avgang).replace(/\D/g, '').slice(0, 12)}` : '')
const lasParam = (namn) => { try { return new URLSearchParams(window.location.search).get(namn) } catch { return null } }
const skrivParam = (namn, varde) => {
  try {
    const u = new URL(window.location.href)
    if (varde == null || varde === '') u.searchParams.delete(namn)
    else u.searchParams.set(namn, varde)
    window.history.replaceState(window.history.state, '', u)
  } catch { /* adressen kan inte ändras här */ }
}

/** Resans uppgifter som adressparametrar, för delning och omladdning. */
function resansParam({ hem, datum, tid, hemDatum, hemTid, antal, barn, stuga, satt }) {
  const q = new URLSearchParams({ fran: plats(hem), dag: datum, tid, hem: hemDatum, antal: String(antal) })
  if (hemTid !== '10:00') q.set('hemtid', hemTid)
  if (barn) q.set('barn', String(barn))
  if (satt) q.set('satt', satt)
  if (stuga) q.set('stuga', plats(stuga))
  for (const n of [...BILPARAM, 'skidor', 'unga', 'bil', 'senior', 'maxdag', 'paus', 'pauslangd', 'alder', 'flygdit', 'flyghem', 'vidaredit', 'vidarehem']) { const v = lasParam(n); if (v) q.set(n, v) }
  return q
}

/** Kopierar en kort sammanfattning med länken, att klistra in i en gruppchatt. */
function Kopiera({ text, lank }) {
  const [klar, setKlar] = useState(false)
  const kopiera = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${lank ? lank() : window.location.href.split('#')[0]}`)
      setKlar(true)
      setTimeout(() => setKlar(false), 2500)
    } catch { /* urklipp saknas */ }
  }
  return (
    <button type="button" className="resa-sparknapp" onClick={kopiera} style={{ marginTop: 10 }}>
      {klar ? 'Kopierad, klistra in i chatten' : 'Kopiera sammanfattningen'}
    </button>
  )
}

function Spara({ resa, andra = null, hemat = false, hem, stuga, fran, till, ort, datum, tid, hemDatum, hemTid, antal, barn }) {
  const [kopierad, setKopierad] = useState(false)

  const lank = () => {
    const q = resansParam({ hem, datum, tid, hemDatum, hemTid, antal, barn, stuga, satt: resa.satt })
    if (lasParam('ort')) q.set('ort', lasParam('ort'))
    return `${window.location.origin}${window.location.pathname}?${q}#resan-hit`
  }

  const dela = async () => {
    const url = lank()
    const titel = `Resan till ${ort.namn}`
    try {
      if (navigator.share) { await navigator.share({ title: titel, url }); return }
      await navigator.clipboard.writeText(url)
      setKopierad(true)
      setTimeout(() => setKopierad(false), 2500)
    } catch { /* avbrutet av läsaren */ }
  }

  const kalender = () => {
    // Båda riktningarna, utresan först. Det läsaren inte har räknat ut
    // blir en påminnelse: hemresan vid utcheckningen.
    const motsatt = andra && !andra.saknas ? andra : null
    const dit = hemat ? motsatt : resa
    const hemresa = hemat ? resa : motsatt || (hemDatum ? { start: svenskTid(hemDatum, hemTid), slut: svenskTid(hemDatum, hemTid) + 3600000, paminnelse: true } : null)
    const ics = kalenderfil(dit, hemresa, ort.namn, lank())
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
    a.download = `resan-till-${ort.slug}.ics`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const lage = resa.satt === 'tag' ? 'transit' : 'driving'
  // Läsarens egna stopp och nätterna på vägen följer med som delmål på
  // bilresan, i tidsordning. Google tar högst nio delmål i en länk.
  const via = resa.satt === 'bil'
    ? (resa.pauser || []).filter((p) => (p.egen || p.natt) && Number.isFinite(p.lat) && Number.isFinite(p.lng))
      // Egna stopp går före nätterna när delmålen är fler än nio.
      .sort((a, b) => !!b.egen - !!a.egen).slice(0, 9).sort((a, b) => a.efterMin - b.efterMin)
    : []
  const maps = `https://www.google.com/maps/dir/?api=1&origin=${fran.lat},${fran.lng}&destination=${till.lat},${till.lng}&travelmode=${lage}${via.length ? `&waypoints=${via.map((v) => `${v.lat},${v.lng}`).join('%7C')}` : ''}`

  return (
    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="resa-sparknapp" onClick={dela}>{kopierad ? 'Länken är kopierad' : 'Dela resan'}</button>
        <button type="button" className="resa-sparknapp" onClick={kalender}>Lägg i kalendern</button>
        {resa.satt !== 'flyg' && (
          <a className="resa-sparknapp" href={maps} target="_blank" rel="noopener noreferrer">Öppna i Google Maps ›</a>
        )}
      </div>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.68)', margin: '8px 0 0', lineHeight: 1.5 }}>
        Länken innehåller adressen du skrev, så tänk på vem du delar den med.
      </p>
    </div>
  )
}

/** En kalenderhändelse för hela resan, med stegen i beskrivningen. */
function kalenderfil(dit, hemresa, ortnamn, url) {
  const utc = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')
  const steg = (r) => r.etapper
    .filter((e) => e.typ !== 'vanta')
    .map((e) => `${klocka(e.start)} ${e.slag === 'sparvagn' ? 'Spårvagn' : e.slag === 'tunnelbana' ? 'Tunnelbana' : TYPNAMN[e.typ] || ''}${e.linje ? ` ${e.linje}` : ''} till ${e.till?.namn || ''}`.trim())
    // Bilens pauser, luncher och nätter, i tidsordning efter avfärden.
    .concat((r.pauser || []).map((p) => `ca ${klocka(Math.round(p.startMs / 900000) * 900000)} ${p.natt ? 'Övernatta' : p.egen ? `Stopp: ${p.namn}` : pausNamn(p, p.startMs)}${p.ort ? ` i ${p.ort}` : ''}${!p.natt && p.langdMin ? ` (${langd(p.langdMin)})` : ''}`))
  const handelse = (r, rikt, titel) => [
    'BEGIN:VEVENT',
    `UID:${rikt}-${r.start}@alpkoll.se`,
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(r.start)}`,
    `DTEND:${utc(r.slut)}`,
    `SUMMARY:${esc(titel)}`,
    `DESCRIPTION:${esc([...(r.etapper ? [...steg(r), `Framme ${klocka(r.slut)}`] : ['Utcheckning. Hemresan går att räkna ut under Hem i planeraren.']), '', url].join('\n'))}`,
    `LOCATION:${esc(ortnamn)}`,
    'END:VEVENT',
  ]
  const rader = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alpkoll//Reseplaneraren//SV',
    ...(dit ? handelse(dit, 'dit', `Resan till ${ortnamn} (${sattNamn(dit).toLowerCase()})`) : []),
    ...(hemresa ? handelse(hemresa, 'hem', hemresa.paminnelse ? `Hemresan från ${ortnamn}` : `Hemresan från ${ortnamn} (${sattNamn(hemresa).toLowerCase()})`) : []),
    'END:VCALENDAR',
  ]
  // RFC 5545: rader längre än 75 byte viks, och fortsättningen börjar med mellanslag.
  const vik = (rad) => {
    const ut = []
    let del = ''
    let bytes = 0
    for (const tecken of rad) {
      const b = new TextEncoder().encode(tecken).length
      if (bytes + b > (ut.length ? 74 : 75)) { ut.push(del); del = ''; bytes = 0 }
      del += tecken
      bytes += b
    }
    ut.push(del)
    return ut.join('\r\n ')
  }
  return rader.map(vik).join('\r\n')
}

// ── Adressfältet ────────────────────────────────────────────────────────

export function AdressFalt({ id, label, placeholder, varde, onVal, lib, laddaLib, position = false, nara, regioner = ['se', 'no', 'dk', 'fi'], avstangt = false, rullaUpp = true }) {
  const [text, setText] = useState(varde?.adress || varde?.namn || '')
  const [forslag, setForslag] = useState([])
  const [oppen, setOppen] = useState(false)
  const [markerad, setMarkerad] = useState(-1)
  const [hamtarPos, setHamtarPos] = useState(false)
  const session = useRef(null)
  const timer = useRef(null)
  const senaste = useRef('')
  // Förslagen gäller den text de hämtades för. Trycker läsaren Enter innan
  // förslagen för det hen skrivit har kommit väljs det första när de kommer.
  const forslagFor = useRef('')
  const valjNar = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  const hamtaForslag = (input, l = lib) => {
    clearTimeout(timer.current)
    if (!l || input.length < 3) {
      setForslag([])
      return
    }
    timer.current = setTimeout(async () => {
      const { AutocompleteSessionToken, AutocompleteSuggestion } = l.places
      if (!session.current) session.current = new AutocompleteSessionToken()
      try {
        const fraga = { input, sessionToken: session.current, language: 'sv', region: 'se' }
        if (nara) fraga.locationBias = { center: nara, radius: 30000 }
        else fraga.includedRegionCodes = regioner
        const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions(fraga)
        if (input !== senaste.current) return
        const lista = (suggestions || []).filter((x) => x.placePrediction).slice(0, 5)
        forslagFor.current = input
        if (valjNar.current && lista.length) { valjNar.current = false; valj(lista[0]); return }
        valjNar.current = false
        setForslag(lista)
        setOppen(true)
        setMarkerad(-1)
      } catch {
        setForslag([])
      }
    }, 220)
  }

  const valj = async (s) => {
    const p = s.placePrediction
    const place = p.toPlace()
    await place.fetchFields({ fields: ['location', 'formattedAddress', 'displayName'] })
    const huvud = p.mainText?.text || place.displayName || p.text?.text
    session.current = null
    setText(p.text?.text || place.formattedAddress)
    setForslag([])
    setOppen(false)
    onVal({ namn: huvud, adress: p.text?.text || place.formattedAddress, lat: place.location.lat(), lng: place.location.lng() })
  }

  const minPosition = () => {
    if (!navigator.geolocation) return
    setHamtarPos(true)
    laddaLib().catch(() => {})
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setHamtarPos(false)
        setText('Din position')
        onVal({ namn: 'Din position', adress: 'Din position', lat: p.coords.latitude, lng: p.coords.longitude })
      },
      () => setHamtarPos(false),
      { enableHighAccuracy: false, timeout: 10000 },
    )
  }

  return (
    <div className="resa-falt" style={{ position: 'relative' }}>
      <label htmlFor={id} style={etikett}>{label}</label>
      <input
        id={id}
        className="resa-input resa-adress"
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={oppen && forslag.length > 0}
        aria-controls={`${id}-lista`}
        placeholder={placeholder}
        value={text}
        disabled={avstangt}
        onFocus={(e) => {
          // På mobilen hamnade förslagen under bottenmenyn: fältet flyttas upp
          // överst, så att listan får plats under det.
          if (rullaUpp && window.matchMedia('(max-width: 899px)').matches) {
            const el = e.currentTarget
            setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250)
          }
          // Skriver läsaren innan Google hunnit laddas hämtas förslagen när det är klart.
          laddaLib().then((l) => { if (!lib && senaste.current) hamtaForslag(senaste.current, l) }).catch(() => {})
          if (forslag.length) setOppen(true)
        }}
        onBlur={() => setTimeout(() => setOppen(false), 150)}
        onChange={(e) => { senaste.current = e.target.value; valjNar.current = false; setText(e.target.value); hamtaForslag(e.target.value); if (varde) onVal(null) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && senaste.current.length >= 3 && forslagFor.current !== senaste.current) { e.preventDefault(); valjNar.current = true; return }
          if (!oppen || !forslag.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setMarkerad((m) => Math.min(m + 1, forslag.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setMarkerad((m) => Math.max(m - 1, 0)) }
          // Enter utan markerat förslag tar det första, som man oftast menar.
          if (e.key === 'Enter') { e.preventDefault(); valj(forslag[Math.max(markerad, 0)]) }
          if (e.key === 'Escape') setOppen(false)
        }}
      />
      {varde && <span aria-hidden="true" style={{ position: 'absolute', right: 12, top: 35, color: ACCENT, fontSize: 14 }}>✓</span>}
      {oppen && forslag.length > 0 && (
        <ul id={`${id}-lista`} role="listbox" className="resa-lista">
          {forslag.map((s, i) => (
            <li
              key={s.placePrediction.placeId}
              role="option"
              aria-selected={i === markerad}
              onMouseDown={(e) => { e.preventDefault(); valj(s) }}
              className={i === markerad ? 'markerad' : ''}
            >
              <span style={{ color: TEXT }}>{s.placePrediction.mainText?.text}</span>
              <span style={{ color: 'rgba(240,236,228,0.7)', marginLeft: 8, fontSize: 14 }}>{s.placePrediction.secondaryText?.text}</span>
            </li>
          ))}
          <li className="resa-google" aria-hidden="true">Förslag från Google</li>
        </ul>
      )}
      {position && (
        <button type="button" className="resa-lank" onClick={minPosition} disabled={hamtarPos}>
          {hamtarPos ? 'Hämtar din position …' : '◎ Använd min position'}
        </button>
      )}
    </div>
  )
}

// ── Korten för bil, tåg och flyg ────────────────────────────────────────

// Ikon ligger i ./Ikon.js, så att serversidor kan använda den utan planerarens klientkod.
export { Ikon }

/**
 * Piltangenterna flyttar mellan flikarna (Home och End till första och
 * sista). Fliken väljs med Enter eller mellanslag, eftersom hemresan
 * kostar en ny sökning.
 */
function pilar(e) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const flikar = [...e.currentTarget.querySelectorAll('[role="tab"]:not([disabled])')]
  const i = flikar.indexOf(document.activeElement)
  if (i < 0 || !flikar.length) return
  e.preventDefault()
  const n = e.key === 'Home' ? 0 : e.key === 'End' ? flikar.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + flikar.length) % flikar.length
  flikar[n].focus()
}


function Sattkort({ satt, r, vald, fokus, snabbast, pris, onClick }) {
  const raknar = r === undefined
  const saknas = r?.saknas
  return (
    <button
      type="button"
      role="tab"
      id={`resa-satt-${satt}`}
      aria-controls="resa-panel"
      aria-selected={vald}
      tabIndex={fokus ? 0 : -1}
      onClick={onClick}
      disabled={raknar || !!saknas}
      className={`resa-sattkort${vald ? ' vald' : ''}`}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: vald ? ACCENT : 'rgba(240,236,228,0.75)' }}>
        <Ikon satt={satt} />
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, letterSpacing: '0.02em' }}>{r && !r.saknas ? sattNamn(r) || SATTNAMN[satt] : SATTNAMN[satt]}</span>
        {snabbast && !raknar && !saknas && <span className="resa-bricka" title={snabbast === 'dagtid' ? 'Ett annat färdsätt är framme tidigare, men mitt i natten.' : undefined}>{snabbast === 'dagtid' ? 'Först framme dagtid' : 'Först framme'}</span>}
      </span>
      {raknar && <span className="resa-skelett" aria-label="Räknas ut" />}
      {saknas && <span style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.7)', lineHeight: 1.45, textAlign: 'left' }}>{saknas}</span>}
      {!raknar && !saknas && (
        <>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 30, letterSpacing: '0.03em', color: TEXT, lineHeight: 1 }}>{langd(r.min)}</span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', whiteSpace: 'nowrap' }}>
            {r.valdStart && dagarSenare(r.valdStart, r.start) !== 0 ? `${dag(r.start).split(' ')[0]} ` : ''}{klocka(r.start)} → {klocka(r.slut)}{dagarSenare(r.start, r.slut) > 0 ? ` +${dagarSenare(r.start, r.slut)}` : ''}
          </span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.68)' }}>{underrad(r)}</span>
          {pris && <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: TEXT, fontWeight: 600 }}>{pris}</span>}
        </>
      )}
    </button>
  )
}

const versal = (t) => t.charAt(0).toUpperCase() + t.slice(1)

function underrad(r) {
  if (r.satt === 'bil') {
    const natt = r.pauser?.filter((p) => p.natt).length || 0
    const antal = (r.pauser?.length || 0) - natt
    const delar = [`${heltal(r.km)} km`]
    if (antal) delar.push(`${antal} ${antal === 1 ? 'paus' : 'pauser'}`)
    if (natt) delar.push(natt === 1 ? 'en övernattning' : `${natt} övernattningar`)
    return delar.join(' · ')
  }
  if (r.satt === 'flyg') {
    const f = r.flyget
    const delar = [f.bolag, `${f.fran}–${f.till}`, f.byten ? `${f.byten} byte` : 'direkt']
    return delar.filter(Boolean).join(' · ')
  }
  // Spårvagn och tunnelbana i stan gör inte resan till en tågresa.
  const ak = r.etapper?.filter((e) => !['gang', 'vanta'].includes(e.typ)) || []
  const fordon = new Set(ak.filter((e) => !e.slag).map((e) => e.typ))
  const vad = fordon.size === 1 && fordon.has('buss') ? (ak.length === 1 ? 'Buss hela vägen' : 'Buss') : fordon.has('tag') ? 'Tåg' + (fordon.has('buss') ? ' och buss' : '') : null
  const byten = r.byten === 0 ? 'inga byten' : r.byten === 1 ? '1 byte' : `${r.byten} byten`
  return vad ? `${vad} · ${byten}` : versal(byten)
}

function Teckenforklaring({ resa }) {
  if (!resa) return null
  const typer = [...new Set(resa.etapper.map((e) => e.typ).filter((t) => t !== 'vanta'))]
  return (
    <div className="resa-forklaring">
      {typer.map((t) => (
        <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 18, height: 0, borderTop: `3px ${t === 'gang' ? 'dotted' : t === 'flyg' || t === 'transfer' ? 'dashed' : 'solid'} ${FARG[t] || FARG.annat}` }} />
          {TYPNAMN[t]}
        </span>
      ))}
    </div>
  )
}

// ── Tidslinjen ──────────────────────────────────────────────────────────

function Tidslinje({ resa, kurser, antal, barn, ort, mal, fran, hemat, aktiv, setAktiv, stopp, onValjFlyg, andrar, andraFel, bilval, onBilval, egnaStopp, onEgnaStopp, onFlyttaTag, lib, laddaLib }) {
  const rader = []
  resa.etapper.forEach((e, i) => {
    const forra = resa.etapper[i - 1]
    if (forra && e.typ !== 'vanta' && forra.typ !== 'vanta' && e.start - forra.slut >= 5 * 60000) {
      rader.push({ vant: true, plats: forra.till?.namn, min: (e.start - forra.slut) / 60000, start: forra.slut, key: `v${i}` })
    }
    rader.push({ e, i, key: `e${i}` })
    // Bilresans pauser står i tidslinjen, på ungefär den tid du är där.
    if (e.typ === 'bil' && resa.satt === 'bil') {
      ;(stopp.length ? stopp : resa.pauser || []).forEach((p, j) => {
        rader.push({ paus: true, p, nr: j + 1, start: p.startMs ?? e.start + p.efterMin * 60000, laddar: !stopp.length, key: `p${i}-${j}` })
      })
    }
  })

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 14px', marginBottom: 18 }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 30, letterSpacing: '0.03em', color: TEXT, margin: 0, fontWeight: 400 }}>
          {sattNamn(resa)} · {langd(resa.min)}
        </h2>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)' }}>{versal(dag(resa.start))}</span>
      </div>

      {resa.satt === 'flyg' && resa.alternativ?.length > 1 && (
        <a href="#resa-andra-flyg" className="resa-hopplank">Byt flyg: {resa.alternativ.length} avgångar samma dag ›</a>
      )}

      {resa.flyget?.narliggande && (
        <p className="resa-notis">Inget flyg har synts för just den dagen. Här är närmaste dag med flyg, {dag(Date.parse(resa.flyget.avgang))}. Sök på ditt datum hos Aviasales för att se alla avgångar.</p>
      )}

      {resa.satt === 'tag' && resa.langBuss && (
        <p className="resa-notis">Den här resan har en lång bussträcka: {resa.langBuss.bolag ? `${resa.langBuss.bolag}, ` : ''}{resa.langBuss.fran} → {resa.langBuss.till}, {langd(resa.langBuss.min)}. Google hittade ingen bra resa med bara tåg vid den här tiden.</p>
      )}

      {resa.tidigare && !resa.flyget?.narliggande && (
        <p className="resa-notis">Inget flyg den dagen går att hinna om du åker {klocka(resa.valdStart)}. Här är dagens snabbaste resa med flyg, och då behöver du åka hemifrån {klocka(resa.start)}.</p>
      )}

      {/* Flyget hinns med bil, men tåg och flygbuss kan kräva en tidigare start än läsaren valde. */}
      {resa.satt === 'flyg' && !hemat && !resa.tidigare && resa.start < resa.valdStart - 15 * 60000 && (
        <p className="resa-notis">För att hinna med flyget behöver du åka hemifrån {klocka(resa.start)}, tidigare än {klocka(resa.valdStart)} som du valde.</p>
      )}

      <ol className="resa-lista-steg">
        {rader.map((r) => r.paus ? (
          <Pausrad key={r.key} r={r} ort={ort} antal={antal} barn={barn} />
        ) : r.vant ? (
          <li key={r.key} className="resa-rad vanta-rad">
            <span className="resa-klocka" />
            <span className="resa-prick liten" />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.7)' }}>
              Byte{r.plats ? ` i ${r.plats}` : ''} · {langd(r.min)} väntetid
            </span>
          </li>
        ) : (
          <Etapprad key={r.key} e={r.e} i={r.i} aktiv={aktiv === r.i} onClick={() => setAktiv(aktiv === r.i ? null : r.i)} ort={ort} antal={antal} barn={barn} kurser={kurser} />
        ))}
        <li className="resa-rad">
          <span className="resa-klocka" style={{ color: ACCENT }}>{klocka(resa.slut)}{dagarSenare(resa.start, resa.slut) > 0 && <sup style={{ fontSize: 11.5, marginLeft: 1 }}>+{dagarSenare(resa.start, resa.slut)}</sup>}</span>
          <span className="resa-prick" style={{ background: ACCENT, borderColor: ACCENT }} />
          <div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: TEXT }}>{hemat ? (resa.snalltaget && resa.etapper.at(-1)?.typ === 'tag' ? `Framme vid ${resa.etapper.at(-1).till?.namn}` : 'Framme hemma') : resa.sistaHallplats ? `Framme vid ${resa.sistaHallplats}` : `Framme i ${mal.namn}`}</div>
            {!hemat && resa.sistaHallplats && <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.6)', marginTop: 2 }}>Ca {resa.kvarKm} km kvar till {mal.namn}, som ni får ordna själva.</div>}
          </div>
        </li>
      </ol>

      {resa.satt === 'tag' && !resa.snalltaget && (
        <div className="resa-flytta">
          <button type="button" className="resa-sparknapp" disabled={andrar} onClick={() => onFlyttaTag('tidigare')}>‹ Tidigare resa</button>
          <button type="button" className="resa-sparknapp" disabled={andrar} onClick={() => onFlyttaTag('senare')}>Senare resa ›</button>
          {andrar && <span className="resa-andrar">Letar avgångar …</span>}
          {!andrar && andraFel && <span className="resa-andrar" role="status">{andraFel}</span>}
        </div>
      )}

      {resa.satt === 'bil' && (
        <BilVal val={bilval} onVal={onBilval} egnaStopp={egnaStopp} onEgnaStopp={onEgnaStopp} fran={fran} till={mal} andrar={andrar} fel={andraFel} lib={lib} laddaLib={laddaLib} />
      )}

      {resa.satt === 'flyg' && resa.vidare && (
        <VidareVal v={resa.vidare} ort={ort} hemat={hemat} kurser={kurser} kod={(() => { const fl = resa.etapper.find((e) => e.typ === 'flyg'); return hemat ? fl?.fran?.kod : fl?.till?.kod })()} andrar={andrar} fel={andraFel} onValj={(val, andra) => onValjFlyg(null, val, andra)} />
      )}

      {resa.satt === 'flyg' && resa.alternativ?.length > 0 && (
        <AndraFlyg alternativ={resa.alternativ} valt={resa.flyget} resa={resa} onValj={onValjFlyg} andrar={andrar} />
      )}

      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.68)', lineHeight: 1.6, margin: '22px 0 0' }}>
        {resa.satt === 'bil' && `Körtiden är Googles för normal trafik${resa.pausMin ? `, och ${resa.pauser?.some((p) => p.natt) ? 'pauserna och natten' : 'pauserna'} lägger till ${langd(resa.pausMin)}` : ''}. Vinterväglag och köer gör resan längre. ${!resa.pauser?.some((p) => p.natt) && (resa.etapper.find((e) => e.typ === 'bil')?.min || 0) > 540 && resa.bilval?.maxDag !== 480 ? 'Vill ni ta det lugnare går det att välja 8 timmars körning per dag bland pausvalen ovanför, så läggs en natt in på vägen. ' : ''}${resa.pauser?.some((p) => p.natt && !p.egen) && (resa.bilval?.maxDag || 660) < 840 && (resa.etapper.find((e) => e.typ === 'bil')?.min || 0) <= 960 ? 'Är ni två som turas om att köra kan ni välja 14 timmar per dag eller hela vägen bland pausvalen ovanför, så slipper ni natten på vägen. ' : ''}${resa.pauser?.some((p) => p.kvall) ? 'Natten läggs in på kvällen eftersom ni annars blir framme sent på natten. Börjar resan tidigare kan ni hinna hela vägen samma dag. ' : ''}`}
        {resa.satt === 'flyg' && `Vi räknar med att du är på flygplatsen ${langd(FLYGPLATS_FORE)} före avgång. ${resa.flyget?.live ? 'Flygen och priserna är hämtade live för dagen och sparas i högst tre timmar; priset kan ha ändrats när du bokar.' : 'Flygen kommer från Aviasales sökningar de senaste dygnen; priset gäller när det syntes och kan ha ändrats.'} `}
        {resa.satt === 'tag' && 'Vi letar först efter en resa med bara tåg. Buss tas med när tåget inte går hela vägen, kräver lång promenad eller kommer fram mer än tre timmar senare. '}
        {resa.etapper.some((e) => e.cirka) && 'Flygbussens tid är ungefärlig och inte ur tidtabellen, så välj en buss som passar. '}
        {resa.etapper.some((e) => ['tag', 'buss', 'annat'].includes(e.typ) && !e.cirka) && (resa.snalltaget ? 'Snälltågets tider är skrivna av från bolagets tidtabell för säsongen, och resten är Googles tidtabeller. Kontrollera tiden hos bolaget innan du bokar.' : 'Tåg- och busstiderna är Googles tidtabeller. Kontrollera tiden hos bolaget innan du bokar.')}
      </p>
    </div>
  )
}

function Etapprad({ e, aktiv, onClick, ort, antal, barn, kurser }) {
  const farg = e.typ === 'vanta' ? 'rgba(240,236,228,0.3)' : (FARG[e.typ] || FARG.annat)
  const { titel, rad, extra } = beskriv(e, ort, antal, barn, kurser)
  return (
    <li className={`resa-rad${aktiv ? ' aktiv' : ''}${e.typ === 'vanta' ? ' vanta-rad' : ''}`}>
      <span className="resa-klocka">{klocka(e.start)}</span>
      <span className="resa-prick" style={{ borderColor: farg }} />
      <span className="resa-strack" style={{ background: farg, opacity: e.typ === 'vanta' ? 0.4 : 0.9, ...(e.typ === 'gang' ? { background: 'none', borderLeft: `2px dotted ${farg}` } : {}) }} />
      <div style={{ minWidth: 0 }}>
        <button type="button" onClick={onClick} className="resa-etapp-knapp" disabled={e.typ === 'vanta'}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: farg }}>
            <Ikon satt={e.typ} farg={farg} storlek={16} />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: e.typ === 'vanta' ? 13 : 15, fontWeight: e.typ === 'vanta' ? 400 : 600, color: e.typ === 'vanta' ? 'rgba(240,236,228,0.66)' : TEXT }}>{titel}</span>
          </span>
        </button>
        {rad && <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)', lineHeight: 1.55, marginTop: 3 }}>{rad}</div>}
        {extra}
      </div>
    </li>
  )
}

function beskriv(e, ort, antal, barn = 0, kurser = null) {
  const tidsrad = (delar) => delar.filter(Boolean).join(' · ')
  switch (e.typ) {
    case 'bil':
      return { titel: `Bil till ${e.till.namn}${e.till.kod && !/flygplats/i.test(e.till.namn) ? ' flygplats' : ''}`, rad: tidsrad([`${heltal(e.km)} km`, `${langd(e.min)} körning`]) }
    case 'transfer': {
      // Flygplatsen är där transfern börjar (dit) eller slutar (hem).
      // Kiwitaxis pris gäller sträckan mellan flygplatsen och orten, åt båda hållen.
      const flygKod = e.fran?.kod || e.till?.kod
      const tp = flygKod ? transferPris(ort.slug, flygKod, kurser) : null
      return {
        titel: `Transfer till ${e.till.namn}${e.till.kod ? ' flygplats' : ''}`,
        rad: tidsrad([`${heltal(e.km)} km`, e.extra ? `ca ${langd(e.min)}` : `${langd(e.min)} med bil`]),
        extra: (
          <div style={{ marginTop: 10 }}>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.66)', lineHeight: 1.55, margin: '0 0 8px' }}>
              {e.extra ? 'Delad transfer bokas i förväg och stannar ofta vid flera hotell, så tiden är en uppskattning. Egen taxi går fortare.' : (e.till?.kod ? 'Egen taxi till flygplatsen bokas i förväg till fast pris.' : 'Egen taxi från flygplatsen bokas i förväg till fast pris. Hyrbil går också.')}
              {tp && tp.bolag !== 'Kiwitaxi' && ` Hos ${tp.bolag} kostar egen bil på den här sträckan från ${heltal(tp.kr)} kr för upp till ${tp.platser} personer. ${tp.delad}. `}
              {tp && tp.bolag === 'Kiwitaxi' && ` Hos Kiwitaxi kostar egen taxi på den här sträckan från ${tp.kr ? `ca ${heltal(tp.kr)} kr` : `${tp.usd} dollar`} per bil (${tp.kr ? `${tp.usd} dollar, ` : ''}deras lägsta pris ${manad(tp.per)}, för upp till fyra med bagage). `}
              {tp && <Partnerlank partner="direkt" sok={{ url: tp.url }} markning={null} style={{ color: ACCENT, textDecoration: 'none', whiteSpace: 'nowrap', display: 'inline-block', padding: '12px 0', margin: '-12px 0' }}>Källa ›</Partnerlank>}
              {tp && tp.bolag !== 'Kiwitaxi' ? (antal > tp.platser && ` Ni är ${antal}, så det blir ${Math.ceil(antal / tp.platser)} bilar, eller den gemensamma transferen.`) : antal > 4 && ` Ni är ${antal}: en vanlig taxi tar fyra med skidor, så boka en minibuss (upp till åtta) eller ${Math.ceil(antal / 4)} bilar.`}
              {e.km > 150 && ' Över 15 mil blir taxi dyrt; hyrbil från flygplatsen är ofta billigare för ett sällskap.'}
            </p>
            {tp && tp.bolag !== 'Kiwitaxi' ? (
              <Partnerlank partner="direkt" sid={`resa-transfer-${ort.slug}`} sok={{ url: tp.url }} markning={null} style={knappLiten}>
                Boka hos {tp.bolag} ›
              </Partnerlank>
            ) : (
              <Partnerlank partner="kiwitaxi" sid={`resa-transfer-${ort.slug}`} style={knappLiten} markningStyle={{ marginBottom: 6 }}>
                Boka transfer hos Kiwitaxi ›
              </Partnerlank>
            )}
          </div>
        ),
      }
    }
    case 'gang':
      return { titel: `Gå till ${e.till?.namn || 'nästa hållplats'}`, rad: langd(e.min) }
    case 'vanta':
      return { titel: e.namn, rad: langd((e.slut - e.start) / 60000) }
    case 'flyg': {
      const kod = `${e.fran.kod}–${e.till.kod}`
      return {
        // Med byte står alla flygnummer, så att det sista benet (t.ex. OS 986) går att känna igen.
        titel: `${e.bolag || 'Flyg'}${e.delar?.length > 1 && e.delar.every((d) => d.nummer) ? ` ${e.delar.map((d) => d.nummer).join(' + ')}` : e.linje ? ` ${e.linje}` : ''} till ${e.till.namn}`,
        rad: tidsrad([kod, langd(e.min), e.byten ? `${e.byten} byte` : 'direkt', Number.isFinite(e.pris) ? `från ${heltal(e.pris)} kr${e.vaska === 'reported_included' ? ' med väska' : e.vaska === 'estimated' ? ' inkl. uppskattad väskavgift' : ''}` : null, `landar ${klocka(e.slut)}`]),
        extra: (e.lank || e.delar?.length > 1) && (
          <div style={{ marginTop: 10 }}>
            {e.delar?.length > 1 && (
              <ul style={{ listStyle: 'none', margin: '0 0 10px', padding: 0, display: 'grid', gap: 4, fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', lineHeight: 1.5 }}>
                {e.delar.map((d, j) => {
                  const nasta = e.delar[j + 1]
                  const byte = nasta && d.ankomst && nasta.avgang ? (Date.parse(nasta.avgang) - Date.parse(d.ankomst)) / 60000 : null
                  return (
                    <li key={j}>
                      {d.avgang ? klocka(Date.parse(d.avgang)) : ''}–{d.ankomst ? klocka(Date.parse(d.ankomst)) : ''} {d.nummer || ''} {d.fran}–{d.till}
                      {nasta && (
                        <span style={{ display: 'block', color: 'rgba(240,236,228,0.66)' }}>
                          Byte i {flygplats(d.till)?.namn || d.till}{byte != null ? `, ${langd(byte)}` : ''}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
            {e.lank && (
            <Partnerlank partner="aviasales" sid={`resa-flyg-${ort.slug}`} sok={{ url: medResenarer(e.lank, antal, barn) }} style={knappLiten} markningStyle={{ marginBottom: 6 }}>
              Se livepris och boka ›
            </Partnerlank>
            )}
          </div>
        ),
      }
    }
    default: {
      const namn = e.slag === 'sparvagn' ? 'Spårvagn' : e.slag === 'tunnelbana' ? 'Tunnelbana' : TYPNAMN[e.typ]
      // Interna löpnummer som 001202 säger läsaren inget och visas inte.
      const nummer = e.typ === 'tag' && e.tagnummer && e.tagnummer !== e.linje && !/^\d{5,}$/.test(e.tagnummer) ? ` ${e.tagnummer}` : ''
      return {
        titel: `${namn} ${e.linje || ''}${nummer}${e.riktning ? ` mot ${e.riktning}` : ''}`.replace(/\s+/g, ' ').trim(),
        rad: tidsrad([
          e.bolag,
          `${e.fran.namn} ${klocka(e.start)} → ${e.till.namn} ${klocka(e.slut)}`,
          e.hallplatser ? `${e.hallplatser} ${e.hallplatser === 1 ? 'hållplats' : 'hållplatser'}` : null,
          langd((e.slut - e.start) / 60000),
        ]),
        extra: e.lank && (
          <div style={{ marginTop: 8 }}>
            <Partnerlank partner="direkt" sok={{ url: e.lank }} markning={null} style={{ ...knappLiten, background: 'none', color: ACCENT, padding: 0, border: 0, fontSize: 14 }}>
              Biljett hos {e.bolag} ›
            </Partnerlank>
          </div>
        ),
      }
    }
  }
}

const knappLiten = {
  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
  color: '#121110', background: ACCENT, borderRadius: 6, padding: '0 16px', textDecoration: 'none',
  minHeight: 44, display: 'inline-flex', alignItems: 'center', boxSizing: 'border-box',
}

/** Pausens namn: Lunch eller Middag när planeraren lagt en måltid där, annars Paus. */
const pausNamn = (p, ms) => (p.maltid === 'middag' ? 'Middag' : p.maltid === 'lunch' || (!p.maltid && arLunch(ms)) ? 'Lunch' : 'Paus')

/** Mellan 11 och 14 svensk tid heter pausen lunch. */
function arLunch(ms) {
  const t = Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', timeZone: 'Europe/Stockholm' }).format(new Date(ms)))
  return t >= 11 && t < 14
}

function Pausrad({ r, ort, antal, barn = 0 }) {
  const { p, start, laddar } = r
  const incheckning = datumFor(start)
  const fortsatt = start + (p.langdMin || 0) * 60000
  return (
    <li className="resa-rad">
      <span className="resa-klocka" style={{ color: 'rgba(240,236,228,0.7)', fontWeight: 500 }}>ca {klocka(Math.round(start / 900000) * 900000)}</span>
      {p.egen ? (
        <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: 9, border: `2px solid ${ACCENT}`, background: ACCENT, color: '#121110', fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', marginTop: 1, position: 'relative', zIndex: 1, marginLeft: -2 }}>{p.egenNr}</span>
      ) : (
        <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 7, border: `2px solid ${ACCENT}`, background: '#1c1a17', boxSizing: 'border-box', marginTop: 3, marginLeft: 0, position: 'relative', zIndex: 1 }} />
      )}
      <span className="resa-strack" style={{ background: FARG.bil, opacity: 0.9 }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: TEXT }}>
          {p.egen ? (p.natt ? `Stopp ${p.egenNr}: övernatta vid ${p.namn}` : `Stopp ${p.egenNr}: ${p.namn}`) : <>{p.natt ? 'Övernatta' : pausNamn(p, start)}{p.ort ? ` i ${p.ort}` : ''}</>}
          <span style={{ fontWeight: 400, fontSize: 14.5, color: 'rgba(240,236,228,0.66)', marginLeft: 8 }}>
            {p.natt ? `vidare ${klocka(fortsatt)} nästa morgon · ` : p.langdMin ? `${langd(p.langdMin)} · ` : ''}efter {langd(Math.round(p.efterMin / 15) * 15)} bakom ratten
          </span>
        </div>
        {p.natt && !p.egen && p.ort && (
          <div style={{ marginTop: 8 }}>
            <Partnerlank
              partner="booking"
              sid={`resa-natt-${ort.slug}`}
              sok={{ destination: p.ort, checkin: incheckning, checkout: plusDagar(incheckning, 1), vuxna: antal - barn, barn, rum: Math.max(1, Math.ceil((antal - barn) / 2)) }}
              style={knappLiten}
              markningStyle={{ marginBottom: 6 }}
            >
              Hotell i {p.ort} på Booking{antal - barn > 2 ? `, ${Math.ceil((antal - barn) / 2)} rum` : ''} ›
            </Partnerlank>
          </div>
        )}
        {laddar && <span className="resa-skelett" style={{ width: '70%' }} aria-label="Hämtar lunchställen" />}
        {!!p.platser?.length && (
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: '10px 12px', display: 'grid', gap: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}>
            <li style={{ ...etikett, fontSize: 11.5, marginBottom: 2 }}>Mest besökta matställena i närheten enligt Google</li>
            {p.platser.map((pl, j) => (
              <li key={`${pl.namn}-${j}`} style={{ fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.4 }}>
                {pl.lank
                  ? <a href={pl.lank} target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(240,236,228,0.88)', textDecoration: 'none' }}>{pl.namn} <span style={{ color: ACCENT }}>›</span></a>
                  : <span style={{ color: 'rgba(240,236,228,0.88)' }}>{pl.namn}</span>}
                {pl.typ && <span style={{ color: 'rgba(240,236,228,0.68)' }}> · {pl.typ}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

/** Länder ett eget stopp kan ligga i på vägen till fjällen och Alperna (Google tar högst 15). */
const STOPPLANDER = ['se', 'no', 'dk', 'fi', 'de', 'at', 'ch', 'it', 'fr', 'nl', 'be', 'pl', 'cz', 'ad', 'es']

/** Tunna linjeikoner i samma stil som resten av sajten. */
const LinjeIkon = ({ d, storlek = 18 }) => (
  <svg width={storlek} height={storlek} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((x) => <path key={x} d={x} />)}
  </svg>
)
const UPP = ['m18 15-6-6-6 6']
const NER = ['m6 9 6 6 6-6']
const KRYSS = ['M18 6 6 18', 'm6 6 12 12']
const PLUS = ['M12 5v14', 'M5 12h14']

const STOPPTIDER = [[30, '30 min'], [60, '1 tim'], [120, '2 tim'], [180, '3 tim'], [0, 'Övernatta']]
const STOPPVAL = STOPPTIDER.map(([value, label]) => ({ value, label }))

/** Läsarens egna val för bilresan: egna stopp, pauserna och dagarna. */
function BilVal({ val, onVal, egnaStopp = [], onEgnaStopp, fran, till, andrar, fel, lib, laddaLib }) {
  const [oppen, setOppen] = useState(false)
  const [stoppMin, setStoppMin] = useState(60)
  const [placering, setPlacering] = useState('bast')
  const [nyckel, setNyckel] = useState(0)
  const rad = (namn, falt, alternativ) => (
    <div className="resa-valrad">
      <span style={etikett}>{namn}</span>
      <div className="resa-chips" role="radiogroup" aria-label={namn}>
        {alternativ.map(([v, text]) => (
          <button key={text} type="button" role="radio" aria-checked={val[falt] === v} className={`resa-chip${val[falt] === v ? ' vald' : ''}`} disabled={andrar} onClick={() => onVal({ [falt]: v })}>{text}</button>
        ))}
      </div>
    </div>
  )

  // Ett nytt stopp läggs där läsaren valt, annars där det ger kortast omväg.
  const laggTill = async (plats) => {
    if (!plats) return
    const stopp = { id: `${Date.now()}-${Math.round(Math.random() * 1e6)}`, namn: plats.namn, lat: plats.lat, lng: plats.lng, min: stoppMin }
    const i = placering === 'bast' || !fran || !till
      ? (fran && till ? bastaPlats(fran, till, egnaStopp, stopp) : egnaStopp.length)
      : Math.min(Number(placering), egnaStopp.length)
    const lista = [...egnaStopp.slice(0, i), stopp, ...egnaStopp.slice(i)]
    // Fältet töms bara när stoppet kom med, så att läsaren kan försöka igen.
    if (await onEgnaStopp(lista)) {
      setPlacering('bast')
      setNyckel((n) => n + 1)
    }
  }
  const flytta = (i, steg) => {
    const lista = [...egnaStopp]
    ;[lista[i], lista[i + steg]] = [lista[i + steg], lista[i]]
    onEgnaStopp(lista)
  }
  const taBort = (i) => onEgnaStopp(egnaStopp.filter((_, j) => j !== i))
  const nyTid = (i, min) => onEgnaStopp(egnaStopp.map((x, j) => (j === i ? { ...x, min } : x)), { sammaVag: true })

  return (
    <section style={{ marginTop: 26 }}>
      <button type="button" className="resa-sparknapp resa-stoppknapp" aria-expanded={oppen} onClick={() => setOppen(!oppen)}>
        {!oppen && <LinjeIkon d={PLUS} storlek={16} />}
        {oppen ? 'Stäng' : egnaStopp.length ? 'Ändra dina stopp och pauserna' : 'Lägg till stopp eller ändra pauserna'}
      </button>
      {!oppen && (
        <span style={{ display: 'block', marginTop: 6, fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)' }}>
          Paus var {langd(val.pausVar)}, {val.maxDag ? `högst ${langd(val.maxDag)} körning per dag` : 'hela vägen utan natt'}.
        </span>
      )}
      {oppen && (
        <div style={{ marginTop: 14, display: 'grid', gap: 14 }}>
          <div className="resa-valrad">
            <span style={etikett}>Dina stopp på vägen</span>
            {egnaStopp.length > 0 && (
              <ol className="resa-egna">
                {egnaStopp.map((x, i) => (
                  <li key={x.id || `${x.lat},${x.lng}`} className="resa-egen">
                    <span className="resa-egen-nr" aria-hidden="true">{i + 1}</span>
                    <span className="resa-egen-namn">
                      <span className="resa-dold">Stopp {i + 1}: </span>{x.namn}
                    </span>
                    <span className="resa-egen-val">
                      <Valjare className="resa-valj" value={x.min} alternativ={STOPPVAL} disabled={andrar} onChange={(v) => nyTid(i, v)} etikett={`Hur länge du stannar i ${x.namn}`} />
                      <button type="button" className="resa-ikonknapp" disabled={andrar || i === 0} onClick={() => flytta(i, -1)} aria-label={`Flytta ${x.namn} till stopp ${i}`}><LinjeIkon d={UPP} /></button>
                      <button type="button" className="resa-ikonknapp" disabled={andrar || i === egnaStopp.length - 1} onClick={() => flytta(i, 1)} aria-label={`Flytta ${x.namn} till stopp ${i + 2}`}><LinjeIkon d={NER} /></button>
                      <button type="button" className="resa-ikonknapp" disabled={andrar} onClick={() => taBort(i)} aria-label={`Ta bort ${x.namn}`}><LinjeIkon d={KRYSS} /></button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {egnaStopp.length < MAX_STOPP ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="resa-flytta" style={{ marginTop: 0 }}>
                  <div className="resa-stoppval">
                    <span aria-hidden="true" onClick={fokuseraValjare}>Stanna</span>
                    <Valjare className="resa-valj" value={stoppMin} alternativ={STOPPVAL} disabled={andrar} onChange={setStoppMin} etikett="Stanna" />
                  </div>
                  {egnaStopp.length > 0 && (
                    <div className="resa-stoppval">
                      <span aria-hidden="true" onClick={fokuseraValjare}>Lägg som</span>
                      <Valjare
                        className="resa-valj"
                        value={String(placering)}
                        alternativ={[{ value: 'bast', label: 'där det passar bäst' }, ...Array.from({ length: egnaStopp.length + 1 }, (_, i) => ({ value: String(i), label: `stopp ${i + 1}` }))]}
                        disabled={andrar}
                        onChange={setPlacering}
                        etikett="Lägg som"
                      />
                    </div>
                  )}
                </div>
                <AdressFalt
                  key={nyckel}
                  id="resa-eget-stopp"
                  label={egnaStopp.length ? 'Lägg till fler stopp' : 'Lägg till ett stopp'}
                  regioner={STOPPLANDER}
                  placeholder="T.ex. släkten i Jönköping eller en restaurang"
                  varde={null}
                  onVal={laggTill}
                  lib={lib}
                  laddaLib={laddaLib}
                  avstangt={andrar}
                />
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', lineHeight: 1.5 }}>
                  Skriv en ort eller adress och tryck på den i listan, så räknas resan om med stoppet. Resan dit och resan hem har var sina stopp.
                </span>
              </div>
            ) : (
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.66)' }}>Du kan ha högst {MAX_STOPP} egna stopp.</span>
            )}
            {andrar && <span className="resa-andrar" role="status">Räknar om resan …</span>}
            {!andrar && fel && <span className="resa-andrar" role="status">{fel}</span>}
          </div>
          {rad('Paus var', 'pausVar', [[120, '2 tim'], [150, '2½ tim'], [180, '3 tim'], [240, '4 tim']])}
          {rad('Pausernas längd', 'pauslangd', [['kort', 'Korta, 10 min'], ['vanlig', 'Vanliga, 20 min'], ['lang', 'Långa, 30 min']])}
          {rad('Körning per dag', 'maxDag', [[480, '8 tim'], [660, '11 tim'], [840, '14 tim'], [0, 'Hela vägen']])}
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.7)', margin: '-4px 0 0', lineHeight: 1.5 }}>
            Lunch mitt på dagen och middag på kvällen är längre än de andra pauserna: {val.pauslangd === 'kort' ? '30' : val.pauslangd === 'lang' ? '60' : '45'} minuter. Pauser nära dina egna stopp tas bort.
            {(val.maxDag === 0 || val.maxDag > 660) && ' Kör ni mer än elva timmar om dagen behöver ni vara två som turas om att köra.'}
            {val.maxDag === 0 && ' Är det mer än 16 timmar bakom ratten lägger vi ändå in en natt.'}
            {val.maxDag > 0 && ' Är det högst en timme kvar när gränsen nås kör vi hela vägen i stället för att övernatta.'}
          </p>
        </div>
      )}
    </section>
  )
}

const SATT_KORT = { tag: 'tåg', buss: 'buss', annat: 'kollektivt' }

/** Tåg och buss eller taxi mellan flygplatsen och orten, sida vid sida. */
function VidareVal({ v, ort, hemat, kurser, kod, onValj, andrar, fel }) {
  const k = v.kollektivt
  // Priserna bredvid valen, så att taxi och tåg går att jämföra direkt.
  const taxiPris = kod ? transferPris(ort.slug, kod, kurser) : null
  const kollPris = kod ? FRAN_FLYGPLATSEN[`${ort.slug}:${kod}`] : null
  const prisRad = (t) => <span style={{ display: 'block', fontSize: 14, color: 'rgba(240,236,228,0.7)' }}>{t}</span>
  const tid = (x) => hemat ? `åk ${klocka(x.start)}` : `framme ${klocka(x.slut)}`
  const kollNamn = k ? versal(k.satt.map((t) => SATT_KORT[t] || t).join(' och ')) : 'Tåg och buss'
  return (
    <section style={{ marginTop: 26 }}>
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 22, letterSpacing: '0.04em', color: TEXT, margin: '0 0 12px', fontWeight: 400 }}>
        {hemat ? `Från ${ort.namn} till flygplatsen` : `Från flygplatsen till ${ort.namn}`}
      </h3>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
        <li>
          <button type="button" onClick={() => onValj('kollektivt')} disabled={!k || v.valt === 'kollektivt'} className={`resa-flygrad${v.valt === 'kollektivt' ? ' vald' : ''}`}>
            <Ikon satt={k?.satt.includes('tag') ? 'tag' : 'buss'} farg={k ? ACCENT : 'rgba(240,236,228,0.35)'} storlek={16} />
            {k ? (
              <>
                <span><span style={{ fontWeight: 600, color: TEXT }}>{kollNamn}</span> · {langd(k.min)} · {k.byten ? `${k.byten} ${k.byten === 1 ? 'byte' : 'byten'}` : 'utan byte'}</span>
                <span style={{ marginLeft: 'auto', textAlign: 'right', whiteSpace: 'nowrap' }}>{tid(k)}{kollPris && prisRad(`ca ${kollPris.lag === kollPris.hog ? heltal(kollPris.lag) : `${heltal(kollPris.lag)}–${heltal(kollPris.hog)}`} kr/person`)}</span>
              </>
            ) : (
              <span>Google hittade inget tåg eller buss {hemat ? 'som hinner till flyget' : 'efter landningen'}.</span>
            )}
          </button>
          {k && v.valt === 'kollektivt' && (
            <div className="resa-flytta" style={{ marginTop: 6 }}>
              {hemat
                ? <button type="button" className="resa-sparknapp" disabled={andrar} onClick={() => onValj('kollektivt', { kollTid: k.slut - 60000 })}>‹ Tidigare avgång</button>
                : <button type="button" className="resa-sparknapp" disabled={andrar} onClick={() => onValj('kollektivt', { kollTid: k.start + 60000 })}>Senare avgång ›</button>}
              {v.flyttad && <button type="button" className="resa-sparknapp" disabled={andrar} onClick={() => onValj('kollektivt', { kollTid: null })}>{hemat ? 'Sista som hinner' : 'Första efter landningen'}</button>}
              {andrar && <span className="resa-andrar">Letar avgångar …</span>}
              {!andrar && fel && <span className="resa-andrar" role="status">{fel}</span>}
            </div>
          )}
        </li>
        <li>
          <button type="button" onClick={() => onValj('taxi')} disabled={v.valt === 'taxi'} className={`resa-flygrad${v.valt === 'taxi' ? ' vald' : ''}`}>
            <Ikon satt="transfer" farg={ACCENT} storlek={16} />
            <span><span style={{ fontWeight: 600, color: TEXT }}>Taxi eller transfer</span> · {langd(v.taxi.min)} · {heltal(v.taxi.km)} km</span>
            <span style={{ marginLeft: 'auto', textAlign: 'right', whiteSpace: 'nowrap' }}>{tid(v.taxi)}{taxiPris?.deladPris && [30, 60].includes(v.taxiExtra) ? prisRad(`delad ca ${heltal(taxiPris.deladPris.lag)}${taxiPris.deladPris.hog !== taxiPris.deladPris.lag ? `–${heltal(taxiPris.deladPris.hog)}` : ''} kr/person`) : taxiPris?.kr && prisRad(`från ca ${heltal(taxiPris.kr)} kr/bil`)}</span>
          </button>
          {v.valt === 'taxi' && (
            <div className="resa-flytta" style={{ marginTop: 6, fontFamily: 'var(--font-body)', fontSize: 14.5, color: 'rgba(240,236,228,0.7)' }}>
              <span aria-hidden="true" onClick={fokuseraValjare}>Restid</span>
              <Valjare
                className="resa-valj"
                etikett="Restid"
                value={v.taxiExtra || 0}
                disabled={andrar}
                onChange={(x) => onValj('taxi', { taxiExtra: x })}
                alternativ={[
                  { value: 0, label: `${langd(v.taxi.min - (v.taxiExtra || 0))}, egen taxi (Googles körtid)` },
                  { value: 30, label: `Räkna med ca ${langd(v.taxi.min - (v.taxiExtra || 0) + 30)}, delad transfer` },
                  { value: 60, label: `Räkna med ca ${langd(v.taxi.min - (v.taxiExtra || 0) + 60)}, delad transfer med många stopp` },
                  { value: 90, label: `Räkna med ca ${langd(v.taxi.min - (v.taxiExtra || 0) + 90)}, med god marginal` },
                ]}
              />
            </div>
          )}
        </li>
      </ul>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.68)', margin: '8px 0 0', lineHeight: 1.55 }}>
        {hemat ? `Till ${v.flygplats}.` : `Från ${v.flygplats}.`} Taxin och transfern tar bilvägen utan köer; delad transferbuss stannar ofta på flera hotell och tar längre tid.
      </p>
    </section>
  )
}

const lista = (koder) => koder.map((k) => FLYGPLATSER[k]?.namn || k).join(', ').replace(/, ([^,]*)$/, ' och $1')

/**
 * Ett annat flyg samma dag är framme minst en kvart tidigare än det valda.
 * Då står inte "Först framme" på flygkortet: läsaren har valt ett senare flyg,
 * och märkningen flyttar till det flyget i listan.
 */
const arSammaFlyg = (f, v) => !!v && f.nummer === v.nummer && f.avgang === v.avgang && f.till === v.till
const tidigareFlyg = (r) => !r?.saknas && (r?.alternativ || []).some((f) => !arSammaFlyg(f, r.flyget) && Number.isFinite(f.framme) && f.framme < r.slut - 15 * 60000)

function AndraFlyg({ alternativ, valt, resa, onValj, andrar }) {
  const forst = resa && tidigareFlyg(resa)
    ? alternativ.reduce((a, f) => (!arSammaFlyg(f, valt) && Number.isFinite(f.framme) && (!a || f.framme < a.framme) ? f : a), null)
    : null
  return (
    <section id="resa-andra-flyg" style={{ marginTop: 26 }}>
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 22, letterSpacing: '0.04em', color: TEXT, margin: '0 0 12px', fontWeight: 400 }}>Flyg samma dag</h3>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {alternativ.map((f) => {
          const arValt = f.nummer === valt.nummer && f.avgang === valt.avgang && f.till === valt.till
          return (
            <li key={`${f.nummer}${f.avgang}${f.till}`}>
              <button type="button" onClick={() => onValj(f)} disabled={arValt || andrar} className={`resa-flygrad${arValt ? ' vald' : ''}`}>
                <span style={{ fontWeight: 600, color: TEXT, whiteSpace: 'nowrap' }}>{klocka(Date.parse(f.avgang))}–{klocka(Date.parse(f.ankomst))}</span>
                <span>{f.bolag} · <span style={{ whiteSpace: 'nowrap' }}>{f.fran}–{f.till}</span>{f.byten ? ` · ${f.byten} byte` : ''}{f === forst && <span className="resa-bricka" style={{ marginLeft: 8 }}>Först framme</span>}</span>
                <span style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  {Number.isFinite(f.pris) ? `${heltal(f.pris)} kr` : ''}
                  <span style={{ display: 'block', fontSize: 14, color: 'rgba(240,236,228,0.66)' }}>{arValt && resa ? `${resa.hemat ? 'från orten' : 'hemifrån'} ${klocka(resa.etapper[0].start)} · ${resa.hemat ? 'hemma' : 'framme'} ${klocka(resa.etapper.at(-1).slut)}` : `${resa?.hemat ? 'från orten' : 'hemifrån'} ca ${klocka(f.lamna)} · ${resa?.hemat ? 'hemma' : 'framme'} ca ${klocka(f.framme)}`}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(240,236,228,0.68)', margin: '8px 0 0' }}>
        {resa?.sokt ? (
          <>
            Vi sökte flyg från {lista(resa.sokt.fran)} till {lista(resa.sokt.till)}, och räknade med vägen till och från flygplatserna.{' '}
            {alternativ.length === 1
              ? `Det är det enda flyget ${resa.hemat ? 'hem' : 'dit'} den dagen som går att hinna${resa.hemat ? ' efter utcheckningen' : ''}. ${resa.hemat ? 'Ändra när hemresan börjar ovanför för att se fler.' : ''}`
              : resa.sokt.skal === 'billigare'
                ? `Planeraren valde ett flyg som är ${resa.hemat ? 'hemma' : 'framme'} ${langd(resa.sokt.senareMin)} senare än det snabbaste men kostar ${heltal(resa.sokt.sparar)} kr mindre per person. Du kan välja ett annat ovanför.`
                : `Planeraren valde först flyget som gör att du är ${resa.hemat ? 'hemma' : 'framme'} först. Du kan välja ett annat ovanför.`}
            {alternativ.length > 1 && ' Tiderna med ca är uppskattade med bilvägen till och från flygplatsen; väljer du flyget räknas tåg och buss med riktiga avgångar, och då kan tiderna ändras.'}
          </>
        ) : (
          <>Flygplatser: {lista([...new Set(alternativ.flatMap((f) => [f.fran, f.till]))])}.</>
        )}
      </p>
    </section>
  )
}

export const CSS = VALJ_CSS + `
.resa-sokrad { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: #1c1a17; border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 6px 8px 6px 16px; }
.resa-sokrad p { margin: 0; font-family: var(--font-body); font-size: 15px; line-height: 1.45; color: rgba(240,236,228,0.8); }
.resa-sokrad .resa-lank { margin: 0; min-height: 44px; padding: 0 10px; font-size: 15px; }
.resa-kryss { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 22px; font-family: var(--font-body); font-size: 15px; color: #f0ece4; }
.resa-kryss label { display: flex; align-items: center; gap: 10px; min-height: 44px; cursor: pointer; }
.resa-kryss input { width: 22px; height: 22px; accent-color: #D4A574; flex-shrink: 0; }
.resa-sallskap { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 12px; }
.resa-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.resa-chip { min-height: 44px; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.14); background: #121110; color: #f0ece4; font-family: var(--font-body); font-size: 16px; cursor: pointer; }
.resa-chip[aria-pressed="true"], .resa-chip[aria-checked="true"] { border-color: #D4A574; color: #D4A574; }
.resa-chip:focus-visible, .resa-raknare button:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.resa-foljd { display: flex; flex-wrap: wrap; gap: 10px 24px; }
.resa-foljd:empty { display: none; }
.resa-raknare { display: flex; align-items: center; gap: 10px; font-family: var(--font-body); font-size: 16px; color: #f0ece4; }
.resa-raknare span { min-width: 92px; }
.resa-raknare button { width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.14); background: #121110; color: #D4A574; font-size: 20px; cursor: pointer; }
.resa-raknare button[aria-disabled="true"] { opacity: .35; cursor: default; }
.resa-raknare output { min-width: 22px; text-align: center; font-weight: 700; font-size: 18px; }
.resa-alder { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
.resa-fler { grid-column: 1 / -1; }
.resa-fler-innehall { display: grid; gap: 10px; max-width: 320px; }
.resa-senior { display: flex; align-items: center; gap: 8px; color: #f0ece4; font-weight: 600; }
/* Uppmaningen att skriva adressen behövs inte när resan redan är sökt. */
main:has(.resa-sokrad) .resa-ingress { display: none; }
.resa-sokrad[hidden] { display: none; }
/* Med svaret på skärmen börjar sidan med fotot. Rubriken finns kvar för skärmläsare. */
main:has(.resa-sokrad[hidden]):has(.svaret.hel) { padding-top: 0 !important; }
main:has(.resa-sokrad[hidden]):has(.svaret.hel) .resa-overrad { display: none; }
main:has(.resa-sokrad[hidden]):has(.svaret.hel) .resa-rubrik { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.resa-detaljknapp { display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 12px; margin: 22px 0 0; padding: 14px 2px; min-height: 52px; background: none; border: 0; border-top: 1px solid rgba(240,236,228,0.12); border-bottom: 1px solid rgba(240,236,228,0.12); color: #f0ece4; font-family: var(--font-body); font-size: 16px; font-weight: 600; text-align: left; cursor: pointer; }
.resa-detaljknapp span:last-child { color: #D4A574; font-size: 22px; line-height: 1; }
.resa-detaljknapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }

.resa-kalrad { grid-column: 1 / -1; }
.resa-datumknapp { display: flex; align-items: center; gap: 10px; text-align: left; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.resa-falt-rad { display: grid; grid-template-columns: 1fr; gap: 14px; }
@media (min-width: 760px) {
  .resa-falt-rad { grid-template-columns: 1.4fr 1fr; align-items: start; }
  .resa-tid { grid-template-columns: 1fr; align-items: end; }
  .resa-tid .resa-datumfalt { max-width: 360px; }
  .resa-tid .resa-knapp { justify-self: start; min-width: 240px; }
  .resa-kalrad { order: 8; }
}
.resa-falt { display: flex; flex-direction: column; gap: 6px; }
.resa-input {
  width: 100%; box-sizing: border-box; background: #121110; color: #f0ece4; color-scheme: dark;
  border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; padding: 13px 14px;
  font-family: var(--font-body); font-size: 16px; outline: none; transition: border-color .15s;
}
.resa-input:focus { border-color: #D4A574; }
.resa-litet { width: 72px; padding: 7px 8px; font-size: 14px; }
.resa-input::placeholder { color: rgba(240,236,228,0.35); }
.resa-knapp {
  background: #D4A574; color: #121110; border: 0; border-radius: 8px; padding: 14px 20px;
  font-family: var(--font-body); font-size: 15px; font-weight: 600; letter-spacing: .02em; cursor: pointer;
  transition: opacity .15s, transform .15s;
}
.resa-knapp:hover:not(:disabled) { transform: translateY(-1px); }
.resa-knapp:disabled { opacity: .45; cursor: default; }
.resa-knapp:focus-visible, .resa-lank:focus-visible, .resa-sattkort:focus-visible, .resa-etapp-knapp:focus-visible, .resa-flygrad:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.resa-lank {
  align-self: flex-start; display: inline-flex; align-items: center; min-height: 44px; background: none; border: 0; padding: 0; cursor: pointer;
  font-family: var(--font-body); font-size: 14px; color: #D4A574;
}
.resa-lista {
  position: absolute; z-index: 20; top: 100%; left: 0; right: 0; margin: 4px 0 0; padding: 6px 0; list-style: none;
  background: #24211d; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; box-shadow: 0 12px 30px rgba(0,0,0,.45);
}
.resa-lista li { padding: 12px 14px; font-family: var(--font-body); font-size: 14.5px; cursor: pointer; }
.resa-lista li:hover, .resa-lista li.markerad { background: rgba(212,165,116,0.12); }
.resa-lista li.resa-google { cursor: default; font-size: 12px; color: rgba(240,236,228,0.35); padding: 6px 14px 4px; }
.resa-lista li.resa-google:hover { background: none; }
.resa-riktning { display: inline-flex; gap: 4px; margin-top: 22px; padding: 4px; background: #1c1a17; border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; }
.resa-riktknapp { background: none; border: 0; border-radius: 7px; padding: 0 16px; min-height: 40px; cursor: pointer; font-family: var(--font-body); font-size: 14.5px; font-weight: 600; color: rgba(240,236,228,0.7); }
.resa-riktknapp.vald { background: #D4A574; color: #121110; }
.resa-riktknapp:disabled { opacity: .5; cursor: default; }
.resa-riktknapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.resa-kort-rad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 22px 0 14px; }
.resa-sattkort {
  display: flex; flex-direction: column; align-items: flex-start; gap: 8px; text-align: left; cursor: pointer;
  background: #1c1a17; border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 14px 14px 16px;
  min-height: 132px; transition: border-color .15s, background .15s;
}
.resa-sattkort:hover:not(:disabled) { border-color: rgba(212,165,116,0.45); }
.resa-sattkort.vald { border-color: #D4A574; background: linear-gradient(180deg, rgba(212,165,116,0.10), #1c1a17 70%); }
.resa-sattkort:disabled { cursor: default; }
.resa-bricka { font-family: var(--font-body); font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #121110; background: #D4A574; border-radius: 4px; padding: 2px 6px; }
@media (max-width: 560px) {
  .resa-kort-rad { grid-template-columns: 1fr; }
  .resa-sattkort { min-height: 0; display: grid; grid-template-columns: auto 1fr; column-gap: 14px; row-gap: 2px; align-items: center; }
  .resa-sattkort > span:first-child, .resa-sattkort > span:last-child { grid-column: 1 / -1; }
}
.resa-skelett { display: block; width: 80%; height: 14px; border-radius: 4px; background: linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.12), rgba(255,255,255,0.05)); background-size: 200% 100%; animation: resa-glans 1.2s linear infinite; margin-top: 8px; }
@keyframes resa-glans { from { background-position: 200% 0 } to { background-position: -200% 0 } }
@media (prefers-reduced-motion: reduce) { .resa-skelett { animation: none; } }
.resa-yta { display: grid; grid-template-columns: 1fr; gap: 18px; }
.resa-karta { position: relative; height: 58vh; min-height: 360px; border-radius: 14px; overflow: hidden; border: 1px solid rgba(255,255,255,0.07); }
/* På mobil kommer svaret först: tidslinjen överst, kartan under den. */
@media (max-width: 979px) {
  .resa-steg { order: -1; }
  .resa-karta { height: 46vh; min-height: 300px; }
}
@media (min-width: 980px) {
  .resa-yta { grid-template-columns: minmax(0, 1.35fr) minmax(360px, 1fr); align-items: start; }
  .resa-karta { position: sticky; top: 88px; height: calc(100vh - 120px); max-height: 760px; }
}
.resa-forklaring {
  position: absolute; left: 10px; top: 10px; display: flex; flex-wrap: wrap; gap: 6px 14px; max-width: calc(100% - 70px);
  background: rgba(18,17,16,0.85); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 8px 12px;
  font-family: var(--font-body); font-size: 14px; color: rgba(240,236,228,0.75);
}
.resa-steg { min-width: 0; background: #1c1a17; border: 1px solid rgba(255,255,255,0.07); border-radius: 14px; padding: clamp(18px, 3vw, 26px); }
.resa-lista-steg { list-style: none; margin: 0; padding: 0; }
.resa-rad { position: relative; display: grid; grid-template-columns: 46px 18px minmax(0, 1fr); column-gap: 10px; padding: 0 0 18px; }
.resa-rad.vanta-rad { padding-bottom: 14px; }
.resa-klocka { font-family: var(--font-body); font-size: 14px; font-weight: 600; color: #f0ece4; text-align: right; padding-top: 1px; font-variant-numeric: tabular-nums; }
.resa-prick { width: 12px; height: 12px; border-radius: 50%; border: 2.5px solid #f0ece4; background: #1c1a17; margin: 4px 0 0 1px; position: relative; z-index: 1; box-sizing: border-box; }
.resa-prick.liten { width: 8px; height: 8px; border-width: 0; background: rgba(240,236,228,0.25); margin: 5px 0 0 3px; }
.resa-strack { position: absolute; left: calc(46px + 10px + 6px); top: 18px; bottom: 0; width: 3px; border-radius: 2px; transform: translateX(-1px); }
.resa-etapp-knapp { background: none; border: 0; padding: 0; text-align: left; cursor: pointer; }
.resa-etapp-knapp:disabled { cursor: default; }
.resa-rad.aktiv .resa-etapp-knapp span span { text-decoration: underline; text-decoration-color: #D4A574; text-underline-offset: 4px; }
.resa-hopplank { display: inline-flex; align-items: center; min-height: 44px; margin: -8px 0 10px; font-family: var(--font-body); font-size: 15px; color: #D4A574; text-decoration: none; }
.resa-hopplank:hover, .resa-hopplank:focus-visible { text-decoration: underline; }
.resa-notis { font-family: var(--font-body); font-size: 14px; line-height: 1.6; color: #f0ece4; background: rgba(212,165,116,0.12); border-left: 3px solid #D4A574; border-radius: 4px; padding: 10px 12px; margin: 0 0 16px; }
.resa-flygrad {
  width: 100%; display: flex; align-items: center; gap: 12px; cursor: pointer; text-align: left;
  background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 10px 12px;
  font-family: var(--font-body); font-size: 14px; color: rgba(240,236,228,0.65);
}
.resa-flygrad:hover:not(:disabled) { border-color: rgba(212,165,116,0.45); }
.resa-sparknapp {
  display: inline-flex; align-items: center; background: transparent; color: #f0ece4; cursor: pointer; text-decoration: none;
  border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 0 16px; min-height: 44px; box-sizing: border-box;
  font-family: var(--font-body); font-size: 14px; font-weight: 500;
}
.resa-sparknapp:hover { border-color: #D4A574; }
.resa-sparknapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.resa-flygrad.vald { border-color: #D4A574; cursor: default; }
.resa-flytta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
.resa-andrar { font-family: var(--font-body); font-size: 14.5px; color: rgba(240,236,228,0.66); }
.resa-sparknapp:disabled { opacity: .5; cursor: default; }
.valj-knapp.valj-liten { display: inline-flex; width: auto; min-height: 0; padding: 4px 8px; font-size: 14.5px; gap: 6px; }
.resa-flytta .valj-ruta, .resa-stoppval .valj-ruta, .resa-egen-val .valj-ruta, p .valj-ruta { display: inline-block; vertical-align: middle; }
.resa-valj { width: auto; max-width: 100%; min-width: 0; min-height: 40px; text-overflow: ellipsis; padding: 8px 10px; font-size: 16px; }
.resa-valrad { display: grid; gap: 8px; }
.resa-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.resa-chip { background: transparent; color: rgba(240,236,228,0.8); border: 1px solid rgba(255,255,255,0.14); border-radius: 999px; padding: 0 14px; min-height: 44px; cursor: pointer; font-family: var(--font-body); font-size: 14px; }
.resa-chip:hover:not(:disabled) { border-color: rgba(212,165,116,0.6); }
.resa-chip:disabled { opacity: .5; cursor: default; }
.resa-chip.vald { background: #D4A574; border-color: #D4A574; color: #121110; font-weight: 600; }
.resa-stoppknapp { display: inline-flex; align-items: center; gap: 6px; }
.resa-egna { list-style: none; margin: 0 0 6px; padding: 0; display: grid; gap: 8px; }
.resa-egen { display: grid; grid-template-columns: 26px minmax(0, 1fr); align-items: center; gap: 6px 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 10px 10px 10px 12px; }
.resa-egen-nr { width: 24px; height: 24px; border-radius: 12px; background: #D4A574; color: #121110; font-family: var(--font-body); font-size: 14px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
.resa-egen-namn { font-family: var(--font-body); font-size: 15px; font-weight: 600; color: #f0ece4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.resa-egen-val { grid-column: 2; display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.resa-egen-val .resa-valj { margin-right: 4px; }
@media (min-width: 640px) { .resa-egen { grid-template-columns: 26px minmax(0, 1fr) auto; } .resa-egen-val { grid-column: 3; } }
.resa-ikonknapp { width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; background: transparent; color: rgba(240,236,228,0.8); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; cursor: pointer; padding: 0; }
.resa-ikonknapp:hover:not(:disabled) { border-color: #D4A574; color: #D4A574; }
.resa-ikonknapp:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
.resa-ikonknapp:disabled { opacity: .3; cursor: default; }
.resa-stoppval { flex: 0 0 auto; display: inline-flex; flex-direction: column; align-items: flex-start; gap: 4px; font-family: var(--font-body); font-size: 14px; color: rgba(240,236,228,0.7); }
.resa-stoppval .resa-valj { min-width: 130px; }
.resa-dold { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.resa-chip:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
`
