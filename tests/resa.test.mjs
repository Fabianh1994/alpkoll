// Tester för reseplanerarens logik som inte behöver Google: pauser och
// nätter på bilresan, valet mellan bara tåg och tåg med buss, och kostnaden.
// Kör: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bilMedPauser, planeraTag, planeraSalentag, bilEtapp, bastaPlats, BILVAL } from '../app/resa/planera.js'
import { kostnad } from '../lib/resa/kostnad.js'
import { svenskTid } from '../lib/resa/resvag.js'
import { giltigtDatum, rimligt, medResenarer, kanTas, snabbastSatt } from '../lib/resa/val.js'
import { bookingUrl } from '../lib/booking.js'

const MIN = 60000
// En rak väg söderut med en punkt per minut, så att pauserna hamnar jämnt.
function bilvag(min, startMs = svenskTid('2027-02-20', '07:00')) {
  const path = Array.from({ length: min + 1 }, (_, i) => ({ lat: 59 - i * 0.01, lng: 15 }))
  return { typ: 'bil', start: startMs, slut: startMs + min * MIN, min, km: min * 1.3, path, fran: { namn: 'Hemma' }, till: { namn: 'Orten' } }
}
const natter = (r) => r.pauser.filter((p) => p.natt).length

test('kort bilresa får inga pauser', () => {
  const r = bilMedPauser(bilvag(120))
  assert.equal(r.pauser.length, 0)
  assert.equal(r.min, 120)
})

test('pauserna läggs var 2,5 timme och skjuter ankomsten', () => {
  const r = bilMedPauser(bilvag(600))
  assert.deepEqual(r.pauser.map((p) => p.efterMin), [150, 300, 450])
  assert.equal(natter(r), 0)
  assert.equal(r.min, 600 + r.pausMin)
})

test('lunch mellan 11 och 14 blir längre än en kort paus', () => {
  const r = bilMedPauser(bilvag(600))
  const lunch = r.pauser.find((p) => p.efterMin === 300) // 12.00 plus pausen före
  assert.equal(lunch.langdMin, 45)
  assert.equal(r.pauser[0].langdMin, 20)
})

test('middag en gång på kvällen, lika lång som lunchen', () => {
  // Hela vägen utan natt, avresa 07.00: fjärde pausen hamnar vid halv sju.
  const r = bilMedPauser(bilvag(800), { ...BILVAL, maxDag: 0 })
  const middag = r.pauser.filter((p) => p.maltid === 'middag')
  assert.equal(middag.length, 1)
  assert.equal(middag[0].efterMin, 600)
  assert.equal(middag[0].langdMin, 45)
  assert.equal(r.pauser.filter((p) => p.maltid === 'lunch').length, 1)
})

test('lång bilresa delas i lika långa dagar med en natt', () => {
  const r = bilMedPauser(bilvag(1200))
  assert.equal(natter(r), 1)
  const natt = r.pauser.find((p) => p.natt)
  assert.ok(Math.abs(natt.efterMin - 600) <= 150, `natten efter ${natt.efterMin} min`)
})

test('natten läggs på kvällen efter en hel dags körning, inte vid lunch', () => {
  // Umeå–Hemsedal: drygt 13 timmar bakom ratten, avresa 07.00.
  const r = bilMedPauser(bilvag(800))
  const natt = r.pauser.find((p) => p.natt)
  assert.ok(natt, 'en natt')
  const timme = Number(new Intl.DateTimeFormat('sv-SE', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Stockholm' }).format(new Date(natt.startMs)))
  assert.ok(timme >= 16, `natten klockan ${timme}`)
})

test('en körning som är mer än en timme över dagens gräns får en natt', () => {
  assert.equal(natter(bilMedPauser(bilvag(760))), 1)
  assert.equal(natter(bilMedPauser(bilvag(700))), 0)
})

test('"hela vägen" ger ingen natt under 16 timmar', () => {
  const r = bilMedPauser(bilvag(900), { ...BILVAL, maxDag: 0 })
  assert.equal(natter(r), 0)
})

test('"hela vägen" över 16 timmar lägger in en natt ändå', () => {
  const r = bilMedPauser(bilvag(1200), { ...BILVAL, maxDag: 0 })
  assert.ok(natter(r) >= 1)
})

test('eget stopp ersätter automatiska pauser nära det', () => {
  const e = { ...bilvag(600), viaMin: [310] }
  const r = bilMedPauser(e, { ...BILVAL, egnaStopp: [{ namn: 'Gekås', lat: 57, lng: 12, min: 120 }] })
  const egna = r.pauser.filter((p) => p.egen)
  assert.equal(egna.length, 1)
  assert.equal(egna[0].langdMin, 120)
  assert.ok(!r.pauser.some((p) => !p.egen && Math.abs(p.efterMin - 310) <= 45))
})

test('eget stopp med övernattning räknas inte som hotellnatt i kostnaden', () => {
  const e = { ...bilvag(600), viaMin: [300] }
  const r = bilMedPauser(e, { ...BILVAL, egnaStopp: [{ namn: 'Mormor', lat: 57, lng: 12, min: 0 }] })
  assert.equal(natter(r), 1)
  const k = kostnad(r, { vuxna: 2 }, {}, null)
  assert.ok(!k.ovrigt.some((t) => /hotell/.test(t)))
})

test('flera egna stopp får nummer i körordning och sina egna längder', () => {
  const e = { ...bilvag(600), viaMin: [120, 400] }
  const r = bilMedPauser(e, { ...BILVAL, egnaStopp: [
    { namn: 'Gekås', lat: 57, lng: 12, min: 60 },
    { namn: 'Mormor', lat: 58, lng: 13, min: 30 },
  ] })
  const egna = r.pauser.filter((p) => p.egen)
  assert.deepEqual(egna.map((p) => [p.egenNr, p.namn, p.efterMin, p.langdMin]), [[1, 'Gekås', 120, 60], [2, 'Mormor', 400, 30]])
  assert.ok(!r.pauser.some((p) => !p.egen && egna.some((x) => Math.abs(p.efterMin - x.efterMin) <= 45)))
})

test('ett nytt stopp hamnar där det ger kortast omväg', () => {
  const sthlm = { lat: 59.33, lng: 18.06 }
  const salen = { lat: 61.16, lng: 13.27 }
  const borlange = { lat: 60.48, lng: 15.43 }
  const enkoping = { lat: 59.64, lng: 17.08 }
  const mora = { lat: 61.0, lng: 14.54 }
  assert.equal(bastaPlats(sthlm, salen, [], mora), 0)
  assert.equal(bastaPlats(sthlm, salen, [borlange], enkoping), 0)
  assert.equal(bastaPlats(sthlm, salen, [borlange], mora), 1)
  assert.equal(bastaPlats(sthlm, salen, [enkoping, mora], borlange), 1)
})

test('bilvägen frågar Google via stoppen i läsarens ordning', async () => {
  let fraga
  const lib = { routes: { Route: { computeRoutes: async (f) => {
    fraga = f
    return { routes: [{ durationMillis: 300 * 60000, distanceMeters: 400000, path: [], legs: [{ durationMillis: 100 * 60000 }, { durationMillis: 80 * 60000 }, { durationMillis: 120 * 60000 }] }] }
  } } } }
  const via = [{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }]
  const e = await bilEtapp(lib, { lat: 0, lng: 0 }, { lat: 5, lng: 5 }, 0, { via })
  assert.deepEqual(fraga.intermediates.map((x) => x.location), via)
  assert.deepEqual(e.viaMin, [100, 180])
})

test('bilvägen ger inget svar om Google inte säger var stoppen hamnar', async () => {
  const lib = { routes: { Route: { computeRoutes: async () => ({ routes: [{ durationMillis: 1, distanceMeters: 1, path: [], legs: [] }] }) } } }
  assert.equal(await bilEtapp(lib, { lat: 0, lng: 0 }, { lat: 5, lng: 5 }, 0, { via: [{ lat: 1, lng: 2 }] }), null)
  const utan = await bilEtapp(lib, { lat: 0, lng: 0 }, { lat: 5, lng: 5 }, 0)
  assert.equal(utan.viaMin, null)
})

// En låtsas-Google som svarar med ett åk: tåg när bara spår är tillåtet,
// annars det som skickas in.
function fakeLib({ spar, alla }) {
  const svar = (aker) => aker && {
    routes: [{ legs: [{ steps: aker.map(([typ, fran, till]) => ({
      path: [{ lat: 59, lng: 18 }, { lat: 47, lng: 11 }],
      transitDetails: {
        departureStop: { name: 'A' }, arrivalStop: { name: 'B' },
        departureTime: new Date(fran), arrivalTime: new Date(till),
        transitLine: { shortName: typ, vehicle: { vehicleType: typ === 'buss' ? 'BUS' : 'HEAVY_RAIL' }, agencies: [{ name: typ === 'buss' ? 'FlixBus' : 'SJ' }] },
      },
    })) }] }],
  }
  return { routes: { Route: { computeRoutes: async (q) => svar(q.transitPreference ? spar : alla) || { routes: [] } } } }
}
const kl = (t, d = '2027-02-20') => svenskTid(d, t)
const hem = { lat: 59.3, lng: 18, namn: 'Hemma' }
const mal = { lat: 47.2, lng: 11.8, namn: 'Orten' }

test('tåget väljs framför buss när det är framme inom tre timmar', async () => {
  const lib = fakeLib({ spar: [['tag', kl('07:00'), kl('20:00')]], alla: [['buss', kl('07:00'), kl('18:00')]] })
  const r = await planeraTag(lib, hem, mal, kl('07:00'))
  assert.equal(r.baraSpar, true)
  assert.equal(r.langBuss, null)
})

test('bussen väljs när tåget är mer än tre timmar senare, och sägs ut', async () => {
  const lib = fakeLib({ spar: [['tag', kl('07:00'), kl('23:30')]], alla: [['buss', kl('07:00'), kl('18:00')]] })
  const r = await planeraTag(lib, hem, mal, kl('07:00'))
  assert.equal(r.baraSpar, false)
  assert.ok(r.langBuss?.min >= 90)
})

test('ett tåg nästa dag väljs inte när bussen går rätt dag', async () => {
  const lib = fakeLib({ spar: [['tag', kl('07:00', '2027-02-21'), kl('15:00', '2027-02-21')]], alla: [['buss', kl('09:00'), kl('20:00')]] })
  const r = await planeraTag(lib, hem, mal, kl('07:00'))
  assert.equal(r.baraSpar, false)
})

test('ingen resa alls ger ett tydligt besked', async () => {
  const r = await planeraTag(fakeLib({}), hem, mal, kl('07:00'))
  assert.match(r.saknas, /ingen resa/)
})

test('bränslet räknas på sträcka, förbrukning och literpris', () => {
  const r = bilMedPauser(bilvag(120))
  const k = kostnad(r, { vuxna: 2 }, { forbrukning: 0.5, literpris: 20 }, null)
  const b = k.rader.find((x) => x.namn === 'Bränsle')
  assert.equal(Math.round(b.kr), Math.round((r.km / 10) * 0.5 * 20))
})

test('flygresan tar upp parkeringen vid flygplatsen hemma', () => {
  const t = kl('07:00')
  const resa = {
    satt: 'flyg', hemat: false, flyget: { pris: 1000, bolagKod: 'DY' }, vidare: { valt: 'taxi' },
    etapper: [{ typ: 'bil', start: t, slut: t + 40 * MIN }, { typ: 'flyg', start: t + 2 * 3600000, slut: t + 4 * 3600000 }, { typ: 'transfer', start: t + 5 * 3600000, slut: t + 6 * 3600000 }],
  }
  const k = kostnad(resa, { vuxna: 2 }, {}, null)
  assert.ok(k.ovrigt.includes('parkeringen vid flygplatsen hemma, för hela resan'))
  // Parkeringen räknas en gång, inte igen på hemresan.
  const hemat = { ...resa, hemat: true, etapper: [...resa.etapper].reverse().map((e, i) => ({ ...e, typ: ['transfer', 'flyg', 'bil'][i] })) }
  assert.deepEqual(kostnad(hemat, { vuxna: 2 }, {}, null).ovrigt.filter((t) => /parkering/.test(t)), ['parkeringen vid flygplatsen hemma (räknad på resan dit)'])
  assert.equal(k.rader.find((x) => /^Flyget/.test(x.namn)).kr, 2000)
})

test('delad transfer räknas med bolagets pris per person, inte som egen taxi', () => {
  const t = kl('07:00')
  const resa = {
    satt: 'flyg', hemat: false, flyget: { pris: 1000 }, flyg: { till: { kod: 'SCR' } }, vidare: { valt: 'taxi', taxiExtra: 30 },
    etapper: [{ typ: 'bil', start: t, slut: t + 40 * MIN }, { typ: 'flyg', till: { kod: 'SCR' }, start: t + 2 * 3600000, slut: t + 4 * 3600000 }, { typ: 'transfer', start: t + 5 * 3600000, slut: t + 6 * 3600000 }],
  }
  const k = kostnad(resa, { vuxna: 2, slug: 'trysil' }, {}, null)
  assert.ok(!k.rader.some((x) => /taxi/i.test(x.namn)))
  assert.equal(k.spann.find((x) => /Delad transfer/.test(x.namn))?.lag, 750)
  const egen = kostnad({ ...resa, vidare: { valt: 'taxi', taxiExtra: 0 } }, { vuxna: 2, slug: 'trysil' }, {}, null)
  assert.equal(egen.rader.find((x) => /taxi/i.test(x.namn))?.kr, 2310)
})

test('datum: bara riktiga datum med rimligt år', () => {
  assert.equal(giltigtDatum('2027-02-20'), true)
  assert.equal(giltigtDatum('2028-02-29'), true)
  assert.equal(giltigtDatum('2027-02-29'), false)
  assert.equal(giltigtDatum('2027-02-30'), false)
  assert.equal(giltigtDatum('0002-02-20'), false) // mitt i årtalet
  assert.equal(giltigtDatum('0202-02-20'), false)
  assert.equal(giltigtDatum('2019-12-31'), false)
  assert.equal(giltigtDatum('2101-01-01'), false)
  assert.equal(giltigtDatum(''), false)
  assert.equal(giltigtDatum(null), false)
})

test('tal: komma och punkt, inom gränserna', () => {
  assert.equal(rimligt('0,7', 0.2, 3), 0.7)
  assert.equal(rimligt('0.5', 0.2, 3), 0.5)
  assert.equal(rimligt('0', 0.2, 3), null)
  assert.equal(rimligt('0,', 0.2, 3), null)
  assert.equal(rimligt('', 0.2, 3), null)
  assert.equal(rimligt('12', 0.2, 3), null)
  assert.equal(rimligt('abc', 5, 50), null)
})

test('Aviasales-länken får rätt antal vuxna', () => {
  assert.equal(medResenarer('https://www.aviasales.com/search/ARN2002INN1', 4), 'https://www.aviasales.com/search/ARN2002INN4')
  assert.equal(medResenarer('https://www.aviasales.com/search/ARN2002INN27021', 3), 'https://www.aviasales.com/search/ARN2002INN27023')
  assert.equal(medResenarer('https://www.aviasales.com/search/ARN2002INN1', 1), 'https://www.aviasales.com/search/ARN2002INN1')
  assert.equal(medResenarer('https://www.aviasales.com/search/ARN2002INN1', 12), 'https://www.aviasales.com/search/ARN2002INN9')
  // Travelpayouts länkar har en frågesträng; bara sökvägen ändras.
  assert.equal(
    medResenarer('https://www.aviasales.com/search/ARN2002INN1?t=DY17012345671&expected_price=1451', 2),
    'https://www.aviasales.com/search/ARN2002INN2?t=DY17012345671&expected_price=1451',
  )
  // Okänd form lämnas orörd.
  assert.equal(medResenarer('https://www.aviasales.com/?origin=ARN', 2), 'https://www.aviasales.com/?origin=ARN')
  assert.equal(medResenarer(null, 2), null)
  assert.equal(medResenarer('https://www.aviasales.com/search/ARN2002INN1', 4, 2), 'https://www.aviasales.com/search/ARN2002INN22')
})

test('Först framme bara bland resor man hinner', () => {
  const SATT = ['bil', 'tag', 'flyg']
  const resor = { bil: { slut: 300 }, tag: { slut: 200 }, flyg: { slut: 100, tidigare: true } }
  assert.equal(snabbastSatt(resor, SATT), 'tag')
  assert.equal(kanTas(resor.flyg), false)
  assert.equal(snabbastSatt({ ...resor, tag: { slut: 50, flyget: { narliggande: true } } }, SATT), 'bil')
  // Går inget att hinna väljs ändå den snabbaste, men den får inget märke.
  assert.equal(snabbastSatt({ bil: { saknas: 'x' }, tag: { saknas: 'x' }, flyg: { slut: 1, tidigare: true } }, SATT), 'flyg')
  assert.equal(snabbastSatt({ bil: { saknas: 'x' }, tag: undefined, flyg: { saknas: 'x' } }, SATT), null)
})

test('nästa lördag räknas på svenskt datum, även strax efter midnatt', async () => {
  const { nastaLordag } = await import('../lib/resa/resvag.js')
  // Torsdag 26 nov 00:40 i Sverige = onsdag 23:40 UTC
  assert.equal(nastaLordag(new Date('2026-11-25T23:40:00Z')), '2026-11-28')
  assert.equal(nastaLordag(new Date('2026-11-28T10:00:00Z')), '2026-12-05')
})

test('transferpriset räknas om från dollar och saknas där vi inte har det', async () => {
  const { transferPris } = await import('../lib/resa/transferpris.js')
  const tp = transferPris('st-anton', 'INN', { SEK: 11.2, USD: 1.09 })
  assert.equal(tp.usd, 204)
  assert.equal(tp.kr, 2100)
  assert.ok(tp.url.startsWith('https://kiwitaxi.com/'))
  assert.equal(transferPris('st-anton', 'INN', { SEK: 11.2 }).kr, null)
  assert.equal(transferPris('val-thorens', 'GVA', { SEK: 11.2, USD: 1.09 }), null)
  // Sälen Buss egna pris i kronor, för upp till tre i bilen.
  assert.deepEqual([transferPris('trysil', 'SCR', null).kr, transferPris('trysil', 'SCR', null).platser], [2310, 3])
})

test('tåg till Åre får ett ungefärligt spann, inte en summa', async () => {
  const { kostnad } = await import('../lib/resa/kostnad.js')
  const sthlm = [{ typ: 'tag', fran: { lat: 59.33, lng: 18.06 }, till: { lat: 63.4, lng: 13.08 } }]
  const k = kostnad({ satt: 'tag', etapper: sthlm }, { vuxna: 2, slug: 'are' }, {}, null)
  assert.equal(k.summa, 0)
  assert.equal(k.spannLag, 300)
  assert.equal(k.spannHog, 2600)
  assert.equal(k.ovrigt.length, 0)
  // Två barn räknas med SJ:s och Snälltågets barnrabatt: 20–85 % av vuxenpriset.
  const familj = kostnad({ satt: 'tag', etapper: sthlm }, { vuxna: 2, barn: 2, slug: 'are' }, {}, null)
  assert.equal(familj.spannLag, 300 + 2 * 150 * 0.2)
  assert.equal(familj.spannHog, 2600 + 2 * 1300 * 0.85)
  // Unga under 26: 20 % (Snälltåget) till 15 % (SJ) rabatt.
  const unga = kostnad({ satt: 'tag', etapper: sthlm }, { vuxna: 2, slug: 'are', unga: true }, {}, null)
  assert.deepEqual([unga.spannLag, unga.spannHog], [240, 2210])
  const okand = kostnad({ satt: 'tag', etapper: sthlm }, { vuxna: 2, slug: 'levi' }, {}, null)
  assert.equal(okand.spann.length, 0)
  assert.equal(okand.ovrigt.length, 1)
  // Från Malmö gäller inte Stockholmspriset.
  const malmo = [{ typ: 'tag', fran: { lat: 55.6, lng: 13.0 }, till: { lat: 63.4, lng: 13.08 } }]
  assert.equal(kostnad({ satt: 'tag', etapper: malmo }, { vuxna: 2, slug: 'are' }, {}, null).spann.length, 0)
  // Hemresan slutar i Stockholm och får samma spann.
  const hem = [{ typ: 'tag', fran: { lat: 63.4, lng: 13.08 }, till: { lat: 59.86, lng: 17.64 } }]
  assert.equal(kostnad({ satt: 'tag', etapper: hem }, { vuxna: 2, slug: 'are', hemat: true }, {}, null).spannLag, 300)
})

test('Booking får barnens ålder bara när alla barn har en', () => {
  const booking = (u) => { const x = new URL(u); return x.hostname.includes('booking') ? x : new URL(x.searchParams.get('url')) }
  assert.deepEqual(booking(bookingUrl('Sälen', { vuxna: 2, barn: 2, alder: [6, 9] })).searchParams.getAll('age'), ['6', '9'])
  assert.deepEqual(booking(bookingUrl('Sälen', { vuxna: 2, barn: 2, alder: [6] })).searchParams.getAll('age'), [])
})

test('elva timmar om dagen ger elva timmars körning, inte nio', () => {
  const r = bilMedPauser(bilvag(861), { ...BILVAL, maxDag: 660, pausVar: 180 })
  const n = r.pauser.find((p) => p.natt)
  assert.equal(n.efterMin, 660)
  assert.equal(natter(r), 1)
})

test('barnens liftkort: gratis för de minsta, okänt pris ger null', async () => {
  const { barnensLiftkort } = await import('../lib/resa/aldersliftkort.js')
  const sek = (b) => b
  assert.deepEqual(barnensLiftkort('branas', [5, 9], sek).kr, 2080)
  assert.equal(barnensLiftkort('branas', [5, 9], sek).gratis, 1)
  assert.equal(barnensLiftkort('salen', [9], sek).kr, 2780) // ordinarie pris, som vuxenpriset (migration 070)
  assert.equal(barnensLiftkort('salen', [4], sek).kr, 0)
  // Kläppen visar inget fast veckopris: sexåringen gratis, niåringen okänd.
  assert.equal(barnensLiftkort('klappen', [9], sek), null)
  const delvis = barnensLiftkort('klappen', [6, 9], sek)
  assert.equal(delvis.kr, 0)
  assert.equal(delvis.gratis, 1)
  assert.deepEqual(delvis.okanda, [9])
})

test('kvällsnatten märks så att planeraren kan förklara den', () => {
  const r = bilMedPauser(bilvag(870, svenskTid('2027-02-27', '10:00')), { ...BILVAL, maxDag: 840 })
  const n = r.pauser.filter((p) => p.natt)
  assert.equal(n.length, 1)
  assert.equal(n[0].kvall, true)
  // 15 timmar från klockan 12 ryms inte i en dag ens med tidigare start.
  const lang = bilMedPauser(bilvag(900, svenskTid('2027-02-27', '12:00')), { ...BILVAL, maxDag: 660 })
  assert.ok(lang.pauser.filter((p) => p.natt).every((p) => !p.kvall))
})

test('en sen natt flyttar nästa dags gräns, ingen natt direkt efter frukost', () => {
  const r = bilMedPauser(bilvag(1500, svenskTid('2027-02-20', '10:00')), { ...BILVAL, maxDag: 660, pausVar: 150 })
  assert.deepEqual(r.pauser.filter((p) => p.natt).map((p) => p.efterMin), [600, 1260])
})

test('Snälltåget till Sälen blir en egen resa de lördagar det går', async () => {
  const sthlm = { lat: 59.33, lng: 18.058 }
  const salen = { lat: 61.159, lng: 13.262 }
  const dit = await planeraSalentag({}, sthlm, salen, '2027-02-06')
  assert.equal(dit.satt, 'tag')
  assert.equal(dit.snalltaget, true)
  assert.deepEqual(dit.etapper.map((e) => e.typ), ['tag', 'buss'])
  assert.equal(dit.start, svenskTid('2027-02-06', '10:55'))
  assert.equal(dit.slut, svenskTid('2027-02-06', '16:55'))
  const hem = await planeraSalentag({}, sthlm, salen, '2027-02-13', true)
  assert.deepEqual(hem.etapper.map((e) => e.typ), ['buss', 'tag'])
  assert.equal(hem.slut, svenskTid('2027-02-13', '18:30'))
  // Söndag: inget tåg.
  assert.equal(await planeraSalentag({}, sthlm, salen, '2027-02-07'), null)
})

test('Booking: flera rum för stora sällskap och lägst pris först', () => {
  const u = (o) => new URL(new URL(bookingUrl('Sälen', o)).searchParams.get('url') || bookingUrl('Sälen', o)).searchParams
  assert.equal(u({ vuxna: 8, barn: 0 }).get('no_rooms'), '1')
  assert.equal(u({ vuxna: 8, barn: 0, rum: 4 }).get('no_rooms'), '4')
  assert.equal(u({ vuxna: 2, barn: 3, rum: 4 }).get('no_rooms'), '2')
  assert.equal(u({ vuxna: 2, ordning: 'pris' }).get('order'), 'price')
  assert.equal(u({ vuxna: 2 }).get('order'), null)
})

test('Snälltåget: kort promenad till stugan, längre bit slutar vid hållplatsen', async () => {
  const sthlm = { lat: 59.33, lng: 18.058 }
  const nara = await planeraSalentag({}, sthlm, { namn: 'Stugan', lat: 61.1593, lng: 13.280 }, '2027-02-06')
  assert.equal(nara.etapper.at(-1).typ, 'gang')
  assert.ok(nara.slut > svenskTid('2027-02-06', '16:50'))
  const langt = await planeraSalentag({}, sthlm, { namn: 'Stugan', lat: 61.25, lng: 13.40 }, '2027-02-06')
  assert.equal(langt.etapper.at(-1).typ, 'buss')
  assert.ok(langt.kvarKm > 2 && langt.sistaHallplats)
})

// ── Svaret först: veckan och rådet (lib/resa/veckan.js, lib/resa/rad.js) ──

const flygresa = (pris, { hemat = false } = {}) => ({
  satt: 'flyg', hemat, min: 500, start: 0, slut: 500 * MIN,
  flyget: { pris },
  vidare: { valt: 'taxi', taxiExtra: 0 },
  etapper: [{ typ: 'flyg', fran: { kod: hemat ? 'INN' : 'ARN' }, till: { kod: hemat ? 'ARN' : 'INN' }, bolagKod: 'XX', pris, vaska: 'unknown' }],
})

test('veckan: delarna summerar till samma belopp som resan dit och hem', async () => {
  const { veckan } = await import('../lib/resa/veckan.js')
  const { kostnad, ditOchHem } = await import('../lib/resa/kostnad.js')
  const dit = flygresa(4000)
  const hem = flygresa(3000, { hemat: true })
  const v = veckan({ resa: dit, andra: hem, personer: { vuxna: 2 }, ort: { slug: 'test' } })
  const t = ditOchHem(kostnad(dit, { vuxna: 2 }, {}, null), kostnad(hem, { vuxna: 2, hemat: true }, {}, null), false)
  assert.equal(v.resa.lag, t.lag)
  assert.equal(v.lag, v.delar.reduce((s, d) => s + d.lag, 0))
  assert.equal(v.delar.find((d) => d.id === 'flyg').lag, 14000)
})

test('veckan: en billigare biljett tur och retur ersätter två enkelbiljetter', async () => {
  const { veckan } = await import('../lib/resa/veckan.js')
  const v = veckan({ resa: flygresa(4000), andra: flygresa(3000, { hemat: true }), personer: { vuxna: 2 }, ort: { slug: 'test' }, turRetur: { pris: 5000, fran: 'ARN', till: 'INN' } })
  assert.equal(v.delar.find((d) => d.id === 'flyg').lag, 10000)
  assert.ok(v.medTr)
  const dyr = veckan({ resa: flygresa(4000), andra: flygresa(3000, { hemat: true }), personer: { vuxna: 2 }, ort: { slug: 'test' }, turRetur: { pris: 9000, fran: 'ARN', till: 'INN' } })
  assert.equal(dyr.medTr, null)
})

test('rådet: utan bil föreslås aldrig bilen, och "billigast" skrivs bara när det stämmer', async () => {
  const { radet } = await import('../lib/resa/rad.js')
  const resor = {
    bil: { satt: 'bil', min: 420, korMin: 360, pausMin: 60, pauser: [] },
    tag: { satt: 'tag', min: 540 },
    flyg: { satt: 'flyg', min: 360 },
  }
  const pris = { bil: { lag: 1200, hog: 1200 }, tag: { lag: 2000, hog: 4000 }, flyg: { lag: 9000, hog: 9000 } }
  const medBil = radet(resor, pris, { harBil: true, antal: 4 })
  assert.equal(medBil.satt, 'bil')
  assert.match(medBil.varfor, /^Billigast\./)
  const utanBil = radet(resor, pris, { harBil: false, antal: 4 })
  assert.notEqual(utanBil.satt, 'bil')
  assert.doesNotMatch(utanBil.varfor, /Bilen/)
})

test('rådet: en resa som tar mer än dubbelt så lång tid blir en rad, inte ett förslag', async () => {
  const { radet } = await import('../lib/resa/rad.js')
  const resor = {
    bil: { satt: 'bil', min: 2215, korMin: 1270, pausMin: 945, pauser: [{ natt: true }] },
    tag: { satt: 'tag', min: 1500, byten: 7 },
    flyg: { satt: 'flyg', min: 498 },
  }
  const pris = { bil: { lag: 4800, hog: 4800 }, tag: null, flyg: { lag: 14300, hog: 14600 } }
  const r = radet(resor, pris, { antal: 2 })
  assert.equal(r.satt, 'flyg')
  assert.deepEqual(r.orimliga.map((o) => o.satt), ['bil', 'tag'])
  assert.doesNotMatch(r.varfor, /billigast/i)
})

test('rådet: ingen "ca 0 kr" och inget "snabbast" när ett annat sätt är snabbare', async () => {
  const { radet } = await import('../lib/resa/rad.js')
  // Bilen är 20 min snabbare och 180 kr billigare för fyra: flyget är varken snabbast eller billigast.
  const resor = {
    bil: { satt: 'bil', min: 380, korMin: 330, pausMin: 50, pauser: [] },
    tag: { satt: 'tag', min: 2000 },
    flyg: { satt: 'flyg', min: 400 },
  }
  const pris = { bil: { lag: 4000, hog: 4000 }, tag: null, flyg: { lag: 4180, hog: 4180 } }
  const r = radet(resor, pris, { antal: 4 })
  assert.doesNotMatch(r.varfor, /ca 0 kr/)
  if (r.satt === 'flyg') assert.doesNotMatch(r.varfor, /Snabbast|Billigast/)
  for (const v of [true, false]) assert.doesNotMatch(radet(resor, pris, { harBil: v, antal: 4 }).varfor, /0 kr|NaN|undefined/)
})

// ── Boendet i totalpriset (lib/resa/boende.js, lib/resa/boendepris.js) ──

test('boende: nätterna börjar den dag resan är framme', async () => {
  const { boendeDagar } = await import('../lib/resa/boende.js')
  // Framme samma kväll: alla sju nätter.
  assert.deepEqual(boendeDagar({ slut: svenskTid('2027-01-03', '20:00') }, '2027-01-03', '2027-01-10'), { checkin: '2027-01-03', natter: 7 })
  // Natt på vägen, framme nästa eftermiddag: sex nätter.
  assert.deepEqual(boendeDagar({ slut: svenskTid('2027-01-04', '14:00') }, '2027-01-03', '2027-01-10'), { checkin: '2027-01-04', natter: 6 })
  // Framme strax efter midnatt: sängen behövs natten innan.
  assert.deepEqual(boendeDagar({ slut: svenskTid('2027-01-04', '01:30') }, '2027-01-03', '2027-01-10'), { checkin: '2027-01-03', natter: 7 })
  assert.equal(boendeDagar({}, null, '2027-01-10'), null)
})

test('boendepris: perioderna följer kalendern, påsken räknas ut', async () => {
  const { period } = await import('../lib/resa/boendepris.js')
  assert.equal(period('2026-12-20'), 'jul')
  assert.equal(period('2026-12-27'), 'nyar')
  assert.equal(period('2027-01-01'), 'nyar')
  assert.equal(period('2027-01-02'), 'jan')
  assert.equal(period('2027-01-10'), 'jan')
  assert.equal(period('2027-02-14'), 'v7')
  assert.equal(period('2027-02-21'), 'feb')
  assert.equal(period('2027-02-06'), 'jan')
  assert.equal(period('2027-02-06', false), 'feb') // Alperna: v6 är lov
  assert.equal(period('2027-03-13'), 'jan')
  assert.equal(period('2027-03-07'), 'mars')
  assert.equal(period('2027-03-21'), 'pask') // påskdagen 28 mars 2027
  assert.equal(period('2027-04-11'), 'jan')
  assert.equal(period('2028-04-09'), 'pask') // påskdagen 16 april 2028
})

test('boendepris: stuga för sällskapet, städning i fjällen, skatt i Alperna', async () => {
  const { typpris, BOENDEPRIS } = await import('../lib/resa/boendepris.js')
  const s = BOENDEPRIS.salen.feb
  const fyra = typpris('salen', '2027-02-21', 7, 4)
  assert.equal(fyra.lag, Math.round((s[0] + 1000 + 4 * 150) / 100) * 100)
  // Sju personer: två enheter för fyra, två städningar.
  assert.equal(typpris('salen', '2027-02-21', 7, 7).lag, Math.round((s[0] * 2 + 2000 + 7 * 150) / 100) * 100)
  // Norges vinterlov är v8–9: Trysil v7 har inget pris i stället för fel pris.
  assert.equal(typpris('trysil', '2027-02-14', 7, 4), null)
  assert.equal(fyra.fjall, true)
  // Sex personer: en större stuga, inte två.
  assert.ok(typpris('salen', '2027-02-21', 7, 6).lag > fyra.lag)
  // Sex nätter kostar en hel vecka.
  assert.equal(typpris('salen', '2027-02-22', 6, 4).lag, fyra.lag)
  // Turistskatt bara för de vuxna.
  const alp = typpris('ischgl', '2027-01-10', 7, 4, 2)
  assert.equal(alp.lag, Math.round((BOENDEPRIS.ischgl.jan[0] + 40 * 2 * 7) / 100) * 100)
  // Frankrike: slutstädning läggs till.
  assert.equal(typpris('tignes', '2027-01-09', 7, 2, 2).lag, Math.round((BOENDEPRIS.tignes.jan[0] + 1000 + 40 * 2 * 7) / 100) * 100)
  // Utan uppmätt pris: inget belopp.
  assert.equal(typpris('geilo', '2027-02-21', 7, 4), null)
  assert.equal(typpris('zermatt', '2027-01-10', 7, 4), null)
})

test('veckan: boendet ingår i totalen men inte i resan', async () => {
  const { veckan } = await import('../lib/resa/veckan.js')
  const dit = { satt: 'bil', km: 100, etapper: [], start: 0, slut: 1, min: 60 }
  const utan = veckan({ resa: dit, personer: { vuxna: 2 }, ort: { slug: 'test' } })
  const med = veckan({ resa: dit, personer: { vuxna: 2 }, ort: { slug: 'test' }, boende: { lag: 9000, hog: 12600, natter: 6 } })
  assert.equal(med.lag - utan.lag, 9000)
  assert.equal(med.hog - utan.hog, 12600)
  assert.equal(med.resa.lag, utan.resa.lag)
  assert.ok(med.delar.find((d) => d.id === 'boende').uppskattad)
})

test('typpris: ett par får mätt pris för två i Sälen, inget pris i Schweiz', async () => {
  const { typpris, BOENDEPRIS } = await import('../lib/resa/boendepris.js')
  const s = BOENDEPRIS.salen.jan
  const par = typpris('salen', '2027-01-16', 7, 2)
  assert.equal(par.enhet, 'två')
  assert.equal(par.lag, Math.round((s[0] * 0.75 + 1000 + 2 * 150) / 100) * 100)
  assert.equal(typpris('trysil', '2027-01-16', 7, 2).enhet, 'fyra')
  assert.equal(typpris('ischgl', '2027-01-09', 7, 2).antal, 2)
  assert.equal(typpris('zermatt', '2027-02-20', 7, 2), null)
  assert.ok(typpris('zermatt', '2027-02-20', 7, 4))
})

test('typpris: nästan fullbokade veckor märks', async () => {
  const { typpris, boendeLage } = await import('../lib/resa/boendepris.js')
  assert.equal(typpris('trysil', '2027-01-17', 7, 4).fullt, true)
  assert.equal(typpris('salen', '2027-01-17', 7, 4).fullt, false)
  assert.deepEqual(boendeLage('trysil', '2027-03-07'), { skistar: true, fullt: true })
  assert.deepEqual(boendeLage('branas', '2027-03-07'), { skistar: false, fullt: false })
})

test('skistarlive: läser katalogen och räknar pris och bokningsläge', async () => {
  const { lasKatalog, livePris, allaRader } = await import('../lib/resa/skistarlive.js')
  const { medLive } = await import('../lib/resa/boendepris.js')
  const boende = (id, tb, p) => `{"Id":${id},"SubAreaId":1,"tb":${tb},"lat":61.15,"lon":13.2,"cb":true}` + (p ? `{"i":"1_2_3_4_S_5","a":${id},"p":${p}}` : '')
  // Tio stugor för fyra i Sälen, tre lediga: nästan fullbokat.
  const html = Array.from({ length: 10 }, (_, i) => boende(100 + i, 4, i < 3 ? 5000 + i * 1000 : null)).join(',')
  const b = lasKatalog(html)
  assert.equal(b.length, 10)
  const r = livePris(b, 'salen', 4)
  assert.equal(r.lediga, 3)
  assert.equal(r.totalt, 10)
  assert.equal(r.fullt, true)
  assert.equal(r.lag, null)
  assert.equal(livePris(b, 'salen', 2), null)
  assert.equal(livePris(b, 'salen', 8), null)
  // Alla lediga: pris från kvartilerna.
  const fri = lasKatalog(Array.from({ length: 10 }, (_, i) => boende(200 + i, 5, 4000 + i * 100)).join(','))
  const r2 = livePris(fri, 'salen', 4)
  assert.equal(r2.fullt, false)
  assert.equal(Math.round(r2.lag), 4225)
  assert.equal(allaRader(fri).length, 1)
  const m = medLive('salen', '2027-02-21', 7, 4, { ...r2, hamtad: '2026-12-08T12:00:00Z' })
  // Ett pris att räkna med (medianen); kvartilerna står kvar som spann i texten.
  assert.equal(m.lag, Math.round((r2.mitt + 1000 + 4 * 150) / 100) * 100)
  assert.equal(m.hog, m.lag)
  assert.deepEqual(m.spann, [Math.round((r2.lag + 1600) / 100) * 100, Math.round((r2.hog + 1600) / 100) * 100])
  // Bara några få kvar: priset för det billigaste och hur långt det ligger från backen.
  const k = medLive('salen', '2027-02-21', 7, 4, { ...r, billigastM: 300, hamtad: '2026-12-08T12:00:00Z' })
  assert.equal(k.kvar, true)
  assert.equal(k.lag, Math.round((5000 + 1600) / 100) * 100)
  assert.equal(k.avstand, 300)
  assert.equal(m.matt, '8 dec kl. 13:00')
  assert.equal(medLive('salen', '2027-02-21', 3, 4, r2), null)
  assert.equal(medLive('ischgl', '2027-02-21', 7, 4, r2), null)
})

test('skistarlive: fyra får veta vad två sovrum kostar, sex räknas på tre sovrum', async () => {
  const { lasKatalog, livePris } = await import('../lib/resa/skistarlive.js')
  const boende = (id, tb, br, p) => `{"Id":${id},"SubAreaId":1,"tb":${tb},"br":${br},"lat":61.15,"lon":13.2,"cb":true}{"i":"1_2_3_4_S_5","a":${id},"p":${p}}`
  const html = [
    ...Array.from({ length: 8 }, (_, i) => boende(300 + i, 4, 1, 10000 + i * 100)),
    ...Array.from({ length: 6 }, (_, i) => boende(400 + i, 7, 3, 20000 + i * 100)),
    ...Array.from({ length: 4 }, (_, i) => boende(500 + i, 6, 1, 15000)),
  ].join(',')
  const b = lasKatalog(html)
  const fyra = livePris(b, 'salen', 4)
  assert.equal(fyra.rumMin, null)
  assert.equal(fyra.sovrum, 1)
  assert.equal(Math.round(fyra.tvaRum), 20250)
  const sex = livePris(b, 'salen', 6)
  assert.equal(sex.rumMin, 3)
  assert.equal(Math.round(sex.mitt), 20250)
  assert.equal(sex.lediga, 10)
})

test('rådet: med bil vinner bilen när den sparar minst 500 kr per extra timme', async () => {
  const { radet } = await import('../lib/resa/rad.js')
  // Malmö–Trysil: flyget 6 tim, bilen 9 tim 45 med pauser, 2 600 kr billigare för två.
  const resor = {
    bil: { satt: 'bil', min: 585, korMin: 500, pausMin: 85, pauser: [] },
    tag: { satt: 'tag', min: 1400 },
    flyg: { satt: 'flyg', min: 360 },
  }
  const pris = { bil: { lag: 1800, hog: 1800 }, tag: null, flyg: { lag: 4400, hog: 4400 } }
  assert.equal(radet(resor, pris, { harBil: true, antal: 2 }).satt, 'bil')
  assert.equal(radet(resor, pris, { harBil: false, antal: 2 }).satt, 'flyg')
  // Sparar bilen bara 1 000 kr på nästan fyra timmar blir det flyget.
  assert.equal(radet(resor, { ...pris, flyg: { lag: 2800, hog: 2800 } }, { harBil: true, antal: 2 }).satt, 'flyg')
})

// ── Tid och pris för samma väg till flygplatsen (lib/resa/flygplatsvag.js) ──

const HEMMA_STHLM = { namn: 'Stockholm C', lat: 59.3303, lng: 18.0586 }
const arlandaresa = (ak, { hem = HEMMA_STHLM, kod = 'ARN', hemat = false, efter = [], vidare = { valt: 'taxi' } } = {}) => {
  const flyg = { typ: 'flyg', start: svenskTid('2027-01-16', '11:30'), slut: svenskTid('2027-01-16', '17:10'), fran: { kod: hemat ? 'INN' : kod }, till: { kod: hemat ? kod : 'INN' } }
  const gang = { typ: 'gang', fran: hem, till: hem }
  return { satt: 'flyg', hemat, vidare, etapper: hemat ? [flyg, ...ak, gang] : [gang, ...ak, flyg, ...efter] }
}
const express = { typ: 'tag', bolag: 'Arlanda Express', linje: 'Arlanda Express' }

test('arlandavägen: tiden namnger tåget och bussen får en egen senaste tid', async () => {
  const { arlandavagen } = await import('../lib/resa/flygplatsvag.js')
  const v = arlandavagen(arlandaresa([express]))
  assert.equal(v.medel, 'Arlanda Express')
  // Flyget går 11.30: framme 10.00, bussen tar 45 minuter.
  assert.equal(v.senastBuss, svenskTid('2027-01-16', '09:15'))
  assert.equal(arlandavagen(arlandaresa([{ typ: 'tag', bolag: 'SL', linje: '42X' }])).medel, 'pendeltåget')
  const hem = arlandavagen(arlandaresa([express, { typ: 'buss', bolag: 'SL' }], { hemat: true }))
  assert.equal(hem.medel, 'Arlanda Express')
  assert.equal(hem.senastBuss, null)
})

test('flygbussen: tiden hemifrån räknas med bussen som priset gäller', async () => {
  const { medFlygbuss, flygbussen } = await import('../lib/resa/flygplatsvag.js')
  const t = (k) => svenskTid('2027-01-16', k)
  const gang = { typ: 'gang', start: t('09:12'), slut: t('09:20'), min: 8 }
  const ak = { ...express, start: t('09:20'), slut: t('09:38'), fran: { namn: 'Stockholm C' }, till: { namn: 'Arlanda' }, path: [] }
  const dit = medFlygbuss([gang, ak], { hem: HEMMA_STHLM, tid: t('10:00') })
  assert.equal(flygbussen({ etapper: dit }).start, t('09:15'))
  assert.equal(dit.at(-1).slut, t('10:00'))
  // Åtta minuters promenad och fem till Cityterminalen.
  assert.equal(dit[0].start, t('09:02'))
  const hem = medFlygbuss([{ ...ak, fran: ak.till, till: ak.fran, start: t('18:05'), slut: t('18:23') }, { ...gang, start: t('18:23'), slut: t('18:31') }], { hem: HEMMA_STHLM, tid: t('18:00'), hemat: true })
  assert.equal(hem[0].start, t('18:10'))
  assert.equal(hem.at(-1).slut, t('19:08'))
  // Utan byte på centralen, och från Uppsala, står Googles resa kvar.
  const pendel = [{ ...ak, bolag: 'SL', fran: { namn: 'Älvsjö station' } }]
  assert.equal(medFlygbuss(pendel, { hem: HEMMA_STHLM, tid: t('10:00') }), pendel)
  assert.equal(medFlygbuss([ak], { hem: { lat: 59.858, lng: 17.646 }, tid: t('10:00') })[0], ak)
})

test('arlandavägen: bussen från Märsta kallas inte pendeltåg', async () => {
  const { arlandavagen } = await import('../lib/resa/flygplatsvag.js')
  assert.equal(arlandavagen(arlandaresa([{ typ: 'buss', bolag: 'SL', linje: '583' }, { typ: 'tag', bolag: 'SL' }], { hemat: true })).medel, 'bussen')
})

test('arlandavägen: inget tillägg när tid och pris redan gäller samma sak', async () => {
  const { arlandavagen } = await import('../lib/resa/flygplatsvag.js')
  assert.equal(arlandavagen(arlandaresa([{ typ: 'buss', bolag: 'Flygbussarna' }])), null)
  assert.equal(arlandavagen(arlandaresa([{ typ: 'bil' }])), null)
  assert.equal(arlandavagen(arlandaresa([express], { kod: 'CPH' })), null)
  // Från Uppsala tar man tåget, och då gäller inte Flygbussarnas pris.
  assert.equal(arlandavagen(arlandaresa([express], { hem: { lat: 59.858, lng: 17.646 } })), null)
  assert.equal(arlandavagen({ satt: 'bil', etapper: [] }), null)
  assert.equal(arlandavagen({ satt: 'flyg', saknas: 'Inga flyg.' }), null)
})

test('priset från flygplatsen räknas bara när det gäller samma färdmedel', async () => {
  const { prisetGaller } = await import('../lib/resa/flygplatsvag.js')
  const buss = { text: 'Arlberg Express, transferbuss 65 euro' }
  assert.equal(prisetGaller(buss, [{ typ: 'tag' }, { typ: 'buss' }]), false)
  assert.equal(prisetGaller(buss, [{ typ: 'buss' }]), true)
  assert.equal(prisetGaller({ text: 'Tåg från Salzburg' }, [{ typ: 'tag' }]), true)
})

test('skiddagar: söndag kväll till lördag morgon är fem dagar', async () => {
  const { skiddagar } = await import('../lib/resa/veckan.js')
  const r = (a, b) => skiddagar({ slut: svenskTid(...a) }, { start: svenskTid(...b) })
  assert.equal(r(['2027-01-17', '19:30'], ['2027-01-23', '10:00']), 5)
  assert.equal(r(['2027-01-16', '14:49'], ['2027-01-23', '10:07']), 6)
  assert.equal(r(['2027-01-17', '06:55'], ['2027-01-23', '10:00']), 6)
  assert.equal(r(['2027-01-15', '20:00'], ['2027-01-17', '16:00']), 2)
  assert.equal(skiddagar({ slut: 1 }, null), Infinity)
})
