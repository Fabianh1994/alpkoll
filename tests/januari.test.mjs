import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VECKOR, VECKOPRIS, andraVeckor, billigasteVeckan, valbaraVeckor } from '../lib/liftkortsveckor.js'
import { kostnad } from '../lib/resa/kostnad.js'
import { kravLangsVagen } from '../lib/resa/lander.js'
import { GRUPPER, HUVUDPUNKTER, jamforelseMeningar, prisSkiljer } from '../lib/jamfor.js'

const kl = (t) => new Date(`${t}:00+01:00`)
const kr = (b) => `${b} kr`
const are = { slug: 'are', name: 'Åre', lift_pass_week_eur: 4156, lift_pass_day_eur: 843, lift_pass_currency: 'SEK' }
const kurser = { SEK: 11.2, NOK: 10.5, CHF: 0.93 }

test('en startvecka går att välja hela startdagen och är borta dagen efter', () => {
  const namn = (t) => valbaraVeckor(kl(t)).map((i) => VECKOR[i].namn)
  assert.equal(namn('2027-01-01T12:00').length, 7)
  assert.ok(namn('2027-01-09T23:59').includes('9 jan'))
  assert.deepEqual(namn('2027-01-10T00:01'), ['13 feb', '20 feb', '27 feb', '6 mars', '20 mars', '27 mars'])
  // Sportlovsveckan är databasens pris och står kvar.
  assert.deepEqual(namn('2027-04-01T12:00'), ['27 feb'])
})

test('raden om andra veckor nämner inte 9 januari efter 9 januari, på någon ort', () => {
  for (const slug of Object.keys(VECKOPRIS)) {
    const ort = { ...are, slug, lift_pass_week_eur: VECKOPRIS[slug].pris[3] }
    assert.doesNotMatch(andraVeckor(ort, kr, kl('2027-01-10T00:01')) || '', /9 jan/, slug)
  }
  assert.match(andraVeckor(are, kr, kl('2027-01-09T12:00')), /från 3551 kr \(start 9 jan\)/)
  assert.match(andraVeckor(are, kr, kl('2027-01-10T12:00')), /från 3995 kr \(start 20 mars\) till 4156 kr/)
  const branas = { ...are, slug: 'branas', lift_pass_week_eur: 2710 }
  assert.equal(andraVeckor(branas, kr, kl('2027-01-10T12:00')), 'Samma pris alla veckor vi har läst, 13 februari–27 mars.')
  assert.equal(andraVeckor(are, kr, kl('2027-03-28T12:00')), null)
})

test('ortsidans rad och Google-texten byter vecka samma dag', () => {
  for (const t of ['2027-01-09T00:30', '2027-01-09T23:30', '2027-01-10T00:30']) {
    const b = billigasteVeckan(are, kl(t))
    assert.ok(andraVeckor(are, kr, kl(t)).includes(`från ${b.billigast} kr`), t)
  }
})

test('Öresundsbron kostar 705 kr i januari och 720 kr från 1 februari, efter resans dag', () => {
  const vag = [{ lat: 55.57, lng: 13.0 }, { lat: 55.58, lng: 12.7 }]
  const bron = (t) => kravLangsVagen(vag, t && kl(t).getTime()).poster.find((x) => x.rubrik === 'Öresundsbron')
  assert.deepEqual(bron('2027-01-31T23:00').belopp, { sek: 705 })
  assert.match(bron('2027-01-31T23:00').text, /^705 kr/)
  assert.deepEqual(bron('2027-02-01T00:30').belopp, { sek: 720 })
  assert.match(bron('2027-02-27T06:00').text, /^720 kr/)
  assert.ok(bron().belopp.sek >= 705)
})

test('vinjetten i Österrike är 2027 års pris i både text och summa', () => {
  const at = kravLangsVagen([{ lat: 47.2, lng: 11.4 }, { lat: 47.25, lng: 11.5 }]).poster.find((x) => /Vinjett/.test(x.rubrik))
  assert.equal(at.belopp.eur, 13)
  assert.match(at.text, /^13 € för 10 dagar \(2027\)/)
})

test('billigast liftkort avgörs i kronor, inte i ortens valuta', () => {
  const solden = { slug: 'solden', name: 'Sölden', lift_pass_week_eur: 469, lift_pass_day_eur: 85, lift_pass_currency: 'EUR' }
  const falt = [HUVUDPUNKTER.find((p) => /Liftkort/.test(p.etikett)), ...GRUPPER.find((g) => g.rubrik === 'Pris').falt]
  assert.equal(falt.length, 3)
  for (const f of falt) assert.ok(f.varde(are, kurser) < f.varde(solden, kurser), f.etikett)
  const mening = jamforelseMeningar(are, solden, kurser).find((m) => /Veckokortet/.test(m))
  assert.match(mening, /i Sölden, 26\s%\smer än 4\s156\skr i Åre/)
})

test('ingen ort pekas ut som billigast vid nästan lika pris eller olika pristyp', () => {
  const o = (slug) => ({ slug })
  assert.equal(prisSkiljer([o('are'), o('solden')], [4156, 5250]), true)
  assert.equal(prisSkiljer([o('solden'), o('st-anton')], [5250, 5240]), false)
  assert.equal(prisSkiljer([o('geilo'), o('are')], [3350, 4156]), false)
  assert.equal(prisSkiljer([o('geilo'), o('voss')], [3350, 2900]), true)
})

test('bilresans kostnad räknar bron med priset för resans dag', () => {
  const path = [{ lat: 55.57, lng: 13.0 }, { lat: 55.58, lng: 12.7 }]
  const bron = (t) => {
    const start = kl(t).getTime()
    const k = kostnad({ satt: 'bil', km: 100, start, etapper: [{ typ: 'bil', path }] }, { vuxna: 2 }, {}, null)
    return k.rader.find((r) => r.namn === 'Öresundsbron').kr
  }
  assert.equal(bron('2027-01-30T06:00'), 705)
  assert.equal(bron('2027-02-20T06:00'), 720)
})
