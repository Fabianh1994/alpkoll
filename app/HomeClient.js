'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useDictionary } from '../lib/useDictionary';
import { farOptimeras } from '../lib/images';
import { PLANERAREN_SYNLIG } from '../lib/features';
import ResaBand from './ResaBand';
import { useMinskadRorelse } from '../lib/rorelse';
import { land, region, ALLA_LANDER } from '../lib/countries';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import Flagga from './Flagga';

// Guiderna som visas ovanför ortlistan. Sportlov och priser ligger också i
// mobilmenyn, men barnfamiljer och nattåget fanns bara längre ner på andra
// sidor.
const GUIDER = [
  { href: '/liftkortspriser', label: 'Liftkortspriser' },
  { href: '/skidorter-for-barnfamiljer', label: 'Barnfamiljer' },
  { href: '/sportlov', label: 'Sportlov' },
  { href: '/nattaget-till-alperna', label: 'Nattåget till Alperna' },
];

const heroImage = 'https://odlzoewjwyipiopttucv.supabase.co/storage/v1/object/public/images/valerii-ladomyriak-A9Ci7flea_U-unsplash.jpg';

function NoiseOverlay() {
  return (
    <svg style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1, opacity: 0.038 }}>
      <filter id="noise">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter="url(#noise)" />
    </svg>
  );
}

function MagBtn({ children, href, primary = false, pill = false, guld = false }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hover, setHover] = useState(false);
  const [fokus, setFokus] = useState(false);
  const minskadRorelse = useMinskadRorelse();
  const onMove = useCallback((e) => {
    // Knappen dras mot muspekaren. Den som valt minskad rörelse ska ha en
    // knapp som ligger still; skalningen vid hover får vara kvar, den är
    // ett tillstånd och inte en rörelse som pågår av sig själv.
    if (minskadRorelse) return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setOffset({ x: (e.clientX - r.left - r.width / 2) * 0.14, y: (e.clientY - r.top - r.height / 2) * 0.14 });
  }, [minskadRorelse]);
  const style = {
    fontFamily: 'var(--font-body)', fontSize: pill ? 11 : 13, fontWeight: primary ? 600 : 500,
    letterSpacing: '0.1em', textTransform: 'uppercase', textDecoration: 'none', display: 'inline-block',
    padding: pill ? '8px 18px' : '15px 32px', borderRadius: pill ? 40 : 3, cursor: 'pointer',
    transform: `translate(${offset.x}px,${offset.y}px) scale(${hover ? 1.03 : 1})`,
    transition: 'transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94), box-shadow 0.4s, background 0.25s',
    // Synlig fokusram för tangentbord, guld mot det mörka fotot.
    outline: fokus ? '2px solid #D4A574' : 'none', outlineOffset: 3,
    ...(primary ? {
      color: '#121110', background: hover ? '#e0b68a' : '#D4A574', border: 'none',
      boxShadow: hover ? '0 8px 28px rgba(212,165,116,0.28)' : 'none',
    } : guld ? {
      // Planera resan i bilden: guldkant och ljus text, så att den syns mot fotot.
      color: '#f0ece4', background: hover ? 'rgba(18,17,16,0.7)' : 'rgba(18,17,16,0.5)',
      border: `1px solid ${hover ? '#e0b68a' : '#D4A574'}`,
    } : {
      color: hover ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)', background: 'transparent',
      border: `1px solid ${hover ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.15)'}`,
    }),
  };
  return (
    <a ref={ref} href={href} style={style}
      onMouseEnter={() => setHover(true)} onMouseMove={onMove}
      onMouseLeave={() => { setOffset({ x: 0, y: 0 }); setHover(false); }}
      onFocus={(e) => setFokus(e.currentTarget.matches(':focus-visible'))} onBlur={() => setFokus(false)}>
      {children}
    </a>
  );
}

function ResortCard({ resort, t }) {
  const [hover, setHover] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <Link href={`/resort/${resort.slug}`}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        textDecoration: 'none', color: 'inherit', display: 'block', position: 'relative',
        // Lyftet ligger på länken och inte på kortet, så att markeringen
        // nedan följer med i stället för att bli kvar tre pixlar ned.
        //
        // Här satt förut en scale på bilden. Ett skalat element som klipps
        // av en overflow: hidden får ett eget grafiklager, och klippkanten
        // syntes som en ljus hårfin rad längs bildens underkant — på
        // skärmen men inte i en skärmdump, eftersom den uppstår först när
        // lagren sätts samman. Varken att täcka över raden eller att begära
        // ett eget lager åt klippningen hjälpte; att ta bort skalningen
        // gjorde det.
        //
        // Nästa försök var att skala hela kortet i stället. Det tog också
        // bort raden, men lade en scale ovanför landsetiketten i trädet,
        // och etikettens backdrop-filter slutade måla: flaggorna försvann.
        // Lyftet ensamt är transform nog — det har alltid legat här utan
        // att störa etiketten.
        transform: hover ? 'translateY(-3px)' : 'none',
        transition: 'transform 0.35s',
      }}>
      {/* Skuggan och den varma kanten tonas in med opacity i stället för att
          övergå i box-shadow och border-color. De två går inte på grafik-
          kortet utan tvingar en omritning av hela kortet under hela den
          tredjedels sekund övergången varar. Utseendet är detsamma. */}
      <div aria-hidden style={{
        position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', borderRadius: 6,
        border: '1px solid rgba(212,165,116,0.2)',
        boxShadow: '0 12px 36px rgba(0,0,0,0.32)',
        opacity: hover ? 1 : 0,
        transition: 'opacity 0.35s',
      }} />
      {/* Kortrutan sträcks till radens höjd. Utan height: 100% omslöt den
          bara sitt innehåll medan länken ovanför sträcktes av rutnätet, och
          markeringen sitter på länken: på Alpe d'Huez skilde det 62 pixlar,
          så den varma ramen ritades så långt under kortets synliga kant.
          Att korten i en rad nu slutar i samma linje är samma ändring. */}
      <div style={{
        borderRadius: 6, overflow: 'hidden', cursor: 'pointer', background: '#1c1a17',
        border: '1px solid rgba(255,255,255,0.04)',
        height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ position: 'relative', height: 200, flexShrink: 0, overflow: 'hidden', background: '#141210' }}>
          {/* 32 kort i full originalstorlek är sidans tyngsta post.
              Optimeras när källan får kopieras — se lib/images.js. */}
          {farOptimeras(resort.image_url) ? (
            <Image
              src={resort.image_url}
              alt={resort.name}
              fill
              sizes="(max-width: 700px) 100vw, 340px"
              onLoad={() => setLoaded(true)}
              style={{ objectFit: 'cover', opacity: loaded ? 1 : 0, transition: 'opacity 0.4s' }}
            />
          ) : resort.image_url ? (
            <img src={resort.image_url} alt={resort.name} onLoad={() => setLoaded(true)} style={{
              width: '100%', height: '100%', objectFit: 'cover', opacity: loaded ? 1 : 0,
              transition: 'opacity 0.4s',
            }} />
          ) : null}
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, background: 'linear-gradient(transparent, #1c1a17)' }} />
          <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 500, fontFamily: 'var(--font-body)', color: 'rgba(255,255,255,0.75)', background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', padding: '4px 10px', borderRadius: 4, letterSpacing: '0.03em' }}>
            <Flagga country={resort.country} />
            {land(resort.country)}
          </div>
        </div>
        <div style={{ padding: '16px 18px 24px' }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.54)', fontFamily: 'var(--font-body)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>{region(resort.region)}</div>
          <h3 style={{ fontSize: 24, fontFamily: 'var(--font-heading)', fontWeight: 400, color: '#f0ece4', margin: '0 0 10px', lineHeight: 1.1, letterSpacing: '0.03em' }}>{resort.name}</h3>
          {resort.notes && (
            <p style={{ fontSize: 13, fontFamily: 'var(--font-body)', color: 'rgba(255,255,255,0.61)', fontWeight: 300, margin: 0, lineHeight: 1.6 }}>{resort.notes}</p>
          )}
        </div>
      </div>
    </Link>
  );
}

// Skidorterna kommer som prop från serverkomponenten i page.js. Tidigare
// hämtades de i en useEffect, vilket gjorde att sidans första HTML-svar
// innehöll en tom lista — sökmotorer och långsamma uppkopplingar såg
// noll orter. Nu ligger korten i markup:en direkt.
export default function HomeClient({ resorts, resaVariant, resaBild }) {
  const t = useDictionary();

  const [search, setSearch] = useState('');
  // Sentinel, inte den översatta etiketten — se lib/countries.js.
  const [country, setCountry] = useState(ALLA_LANDER);
  const [scrollY, setScrollY] = useState(0);
  const [inglidningKlar, setInglidningKlar] = useState(false);
  const minskadRorelse = useMinskadRorelse();
  // Hjältens text syns från första målningen och glider bara på plats.
  // Förut tonade den in från osynlig och var klar först efter nästan två
  // sekunder, vilket gav startsidan ett gult Speed Index på dator i
  // PageSpeed (1,4 s, 2026-11-17). Minskad rörelse hoppar över glidningen.
  const heroVisible = inglidningKlar || minskadRorelse;

  useEffect(() => {
    // Menyns egen scrollyta ligger numera i SiteHeader. Här behövs bara
    // positionen till hjältebildens parallax — och den ska inte räknas
    // alls vid minskad rörelse.
    if (minskadRorelse) return;
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    const visaHjalten = setTimeout(() => setInglidningKlar(true), 50);
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(visaHjalten);
    };
  }, [minskadRorelse]);

  const parallaxY = minskadRorelse ? 0 : scrollY * 0.3;
  // Knapparna bär landets engelska värde men visar det svenska namnet,
  // så filtret jämför mot databasen och läsaren ser "Österrike".
  const countries = [
    ALLA_LANDER,
    ...[...new Set(resorts.map(r => r.country).filter(Boolean))]
      .sort((a, b) => land(a).localeCompare(land(b), 'sv')),
  ];

  const filtered = resorts.filter(r => {
    const q = search.toLowerCase();
    const matchText = !q
      || r.name?.toLowerCase().includes(q)
      || r.region?.toLowerCase().includes(q)
      || region(r.region)?.toLowerCase().includes(q)
      || r.country?.toLowerCase().includes(q)
      || land(r.country)?.toLowerCase().includes(q)
      || r.notes?.toLowerCase().includes(q);
    return matchText && (country === ALLA_LANDER || r.country === country);
  });

  return (
    <div style={{ background: '#121110', minHeight: '100vh', color: '#f0ece4' }}>
      <NoiseOverlay />

      <SiteHeader genomskinligOverst />

      <header className={`hjalte${resaVariant === '3' ? ' hjalte-lag' : ''}`} style={{ position: 'relative', height: '100vh', minHeight: 600, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0 clamp(24px, 4vw, 64px) clamp(60px, 10vh, 140px)', overflow: 'hidden' }}>
        {/* Hjältebilden går genom Nexts bildoptimering. Som CSS-bakgrund
            hämtades originalet på 3 MB även på en telefon, och PageSpeed
            räknade med 450 kB att spara på dator (2026-11-17). priority
            förladdar den, eftersom den är det första läsaren ser. */}
        <div style={{ position: 'absolute', inset: 0, transform: `scale(1.06) translateY(-${parallaxY * 0.25}px)`, willChange: 'transform' }}>
          <Image src={heroImage} alt="" fill priority sizes="100vw" style={{ objectFit: 'cover', objectPosition: 'center 30%' }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(18,17,16,0.3) 0%, rgba(18,17,16,0.5) 40%, rgba(18,17,16,0.85) 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(18,17,16,0.5) 0%, transparent 60%)' }} />
        <div style={{ position: 'relative', maxWidth: 750 }}>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500, color: '#D4A574', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 20, transform: heroVisible ? 'translateY(0)' : 'translateY(10px)', transition: 'transform 0.6s cubic-bezier(0.16,1,0.3,1)' }}>{t.hero.tagline}</p>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(52px, 8vw, 100px)', fontWeight: 400, lineHeight: 0.95, color: '#f0ece4', marginBottom: 24, letterSpacing: '0.02em', transform: heroVisible ? 'translateY(0)' : 'translateY(14px)', transition: 'transform 0.7s cubic-bezier(0.16,1,0.3,1) 0.05s' }}>
            {t.hero.title1}<br />{t.hero.title2}<br /><span style={{ color: '#D4A574' }}>{t.hero.title3}</span>
          </h1>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(14px, 1.4vw, 17px)', fontWeight: 300, color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, maxWidth: 480, marginBottom: 40, transform: heroVisible ? 'translateY(0)' : 'translateY(12px)', transition: 'transform 0.6s cubic-bezier(0.16,1,0.3,1) 0.1s' }}>
            {t.hero.description.replace('{count}', resorts.length)}
          </p>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', transform: heroVisible ? 'translateY(0)' : 'translateY(10px)', transition: 'transform 0.6s cubic-bezier(0.16,1,0.3,1) 0.15s' }}>
            <MagBtn href="#resorts" primary>{t.hero.browseResorts}</MagBtn>
            {PLANERAREN_SYNLIG ? <MagBtn href="/plan">{t.hero.planTrip}</MagBtn> : <MagBtn href="/resa" guld>Planera resan ›</MagBtn>}
          </div>
        </div>
      </header>

      {!PLANERAREN_SYNLIG && <ResaBand antal={resorts.filter((r) => r.latitude != null && r.longitude != null).length} variant={resaVariant} bild={resaBild} />}
      {/* Variant 3: lägre bild på mobilen så att kortets rubrik syns ovanför bottenmenyn. */}
      {resaVariant === '3' && <style>{`@media (max-width: 700px) { .hjalte-lag { height: auto !important; min-height: calc(100svh - 210px) !important; padding-top: 96px !important; padding-bottom: 24px !important; } .hjalte-lag > div > p:first-child { margin-bottom: 10px !important; } .hjalte-lag h1 { font-size: 44px !important; margin-bottom: 12px !important; } .hjalte-lag h1 + p { margin-bottom: 20px !important; } }`}</style>}

      {/* Tre frågor före ortlistan. Startsidan får nästan ingen söktrafik
          (20 exponeringar i veckan, 15 september 2026), men den som landar
          här vet sällan var hen ska börja. Länkarna går till sidorna som
          svarar på en fråga folk faktiskt ställer, och som har knapparna. */}
      <nav aria-label="Vanliga frågor" style={{ padding: '28px clamp(24px, 4vw, 64px)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: 1320, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          {[
            { href: '/salen-eller-alperna', fraga: 'Sälen eller Alperna?', svar: 'Resan och fallhöjden jämförda' },
            { href: '/are-eller-alperna', fraga: 'Åre eller Alperna?', svar: 'Pris, pist och resväg sida vid sida' },
            { href: '/sportlov', fraga: 'Vilken vecka har du sportlov?', svar: 'Tåget och priset vecka för vecka' },
            { href: '/nattaget-till-alperna', fraga: 'Till Alperna med nattåg', svar: 'Orterna tåget når, med tider' },
          ].map((l) => (
            <Link key={l.href} href={l.href} style={{ display: 'block', padding: '16px 18px', borderRadius: 8, border: '1px solid rgba(212,165,116,0.3)', textDecoration: 'none' }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#D4A574', marginBottom: 3 }}>{l.fraga} →</div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.58)' }}>{l.svar}</div>
            </Link>
          ))}
        </div>
      </nav>

      <section style={{ padding: '60px clamp(24px, 4vw, 64px)', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(15px,1.5vw,17px)', fontWeight: 300, color: 'rgba(255,255,255,0.52)', lineHeight: 1.75, marginBottom: 22 }}>{t.mission.intro}</p>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(40px,5.5vw,68px)', fontWeight: 400, color: '#f0ece4', lineHeight: 1, marginBottom: 22 }}>{t.mission.title1}<br />{t.mission.title2} <span style={{ color: '#D4A574' }}>{t.mission.title3}</span></h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(13px,1.3vw,15px)', fontWeight: 300, color: 'rgba(255,255,255,0.6)', lineHeight: 1.75, maxWidth: 480, margin: '0 auto' }}>{t.mission.description}</p>
        </div>
      </section>

      <section id="resorts" style={{ padding: '80px clamp(24px, 4vw, 64px) 120px', maxWidth: 1320, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 24, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 24 }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 38, fontWeight: 400, color: '#f0ece4', letterSpacing: '0.04em', marginBottom: 4 }}>{t.resorts.title}</h2>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'rgba(255,255,255,0.54)' }}>{filtered.length} {filtered.length !== 1 ? t.resorts.destinations : t.resorts.destination}</p>
          </div>
          {/* Guiderna, så att de går att hitta från startsidan. Granskningen
              2026-11-18 visade att besökarna aldrig kom fram till dem. */}
          <nav aria-label="Guider" style={{ display: 'flex', gap: '8px 18px', flexWrap: 'wrap', fontFamily: 'var(--font-body)', fontSize: 13 }}>
            {GUIDER.map(g => (
              <Link key={g.href} href={g.href} className="hem-guide" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>{g.label} <span style={{ color: '#D4A574' }}>›</span></Link>
            ))}
          </nav>
        </div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 40, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Landsknapparna låg förut i en ruta med overflow: hidden och utan
              radbrytning, så på mobilen klipptes de sista länderna bort.
              Nu är varje land en egen knapp som bryts till nästa rad.
              Sökfältet har en etikett för skärmläsare och en synlig ram
              när man tabbar till det — outline: none tog bort den. */}
          <style>{`
            .hem-sok:focus-visible, .hem-land:focus-visible, .hem-guide:focus-visible { outline: 2px solid #D4A574; outline-offset: 2px; }
            .hem-guide { transition: color 0.2s; }
            .hem-guide:hover { color: #D4A574 !important; }
          `}</style>
          <input type="search" className="hem-sok" aria-label="Sök skidort" placeholder={t.resorts.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} style={{ flex: '1 1 260px', fontFamily: 'var(--font-body)', fontSize: 16, padding: '11px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, color: '#f0ece4', outline: 'none' }} />
          <div role="group" aria-label="Filtrera på land" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {countries.map(c => (
              <button key={c} type="button" className="hem-land" aria-pressed={country === c} onClick={() => setCountry(c)} style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: country === c ? 600 : 400, padding: '10px 14px', borderRadius: 4, cursor: 'pointer', background: country === c ? 'rgba(212,165,116,0.15)' : 'rgba(255,255,255,0.02)', color: country === c ? '#D4A574' : 'rgba(255,255,255,0.54)', border: `1px solid ${country === c ? 'rgba(212,165,116,0.35)' : 'rgba(255,255,255,0.08)'}`, transition: 'background 0.2s, color 0.2s', letterSpacing: '0.03em', textTransform: 'uppercase' }}>{c === ALLA_LANDER ? t.resorts.all : land(c)}</button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', fontFamily: 'var(--font-body)', color: 'rgba(255,255,255,0.5)' }}>
            <p style={{ fontFamily: 'var(--font-heading)', fontSize: 28, color: 'rgba(255,255,255,0.46)', letterSpacing: '0.04em', marginBottom: 8 }}>{t.resorts.noResults}</p>
            <p style={{ fontSize: 14 }}>{t.resorts.noResultsHint}</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {filtered.map(r => <ResortCard key={r.slug} resort={r} t={t} />)}
          </div>
        )}
      </section>

      <SiteFooter />
    </div>
  );
}