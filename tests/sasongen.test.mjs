import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SASONGEN, sasongenFor } from '../lib/sasongen.js'
import { vanligaFragor } from '../lib/vanligaFragor.js'

test('ort utan datum får ingen rad', () => {
  assert.equal(sasongenFor('zermatt', new Date('2026-12-07T12:00:00Z')), null)
})

const D8 = new Date('2026-12-08T12:00:00Z')

test('8 december: öppna orter visar sista dag, kommande visar öppningsdag', () => {
  const vantat = {
    salen: 'Öppet till 11 april, Lindvallen till 18 april', trysil: 'Öppet till 18 april', hemsedal: 'Öppet till 2 maj',
    are: 'Öppnar 10 december', hemavan: 'Helgöppet, varje dag från 18 december', funasfjallen: 'Delvis öppet, allt från 19 december',
    'idre-fjall': 'Delvis öppet, säsongen börjar 19 december', klappen: 'Öppnar 11 december', branas: 'Öppet varje dag från 18 december',
  }
  for (const [slug, kort] of Object.entries(vantat)) assert.equal(sasongenFor(slug, D8).kort, kort, slug)
})

test('varje rad har två https-länkar och en källa', () => {
  for (const [slug, s] of Object.entries(SASONGEN)) {
    assert.match(s.snorapport, /^https:\/\//, slug)
    assert.match(s.webbkamera, /^https:\/\//, slug)
    assert.ok(s.kalla, slug)
    assert.ok(!s.stanger || s.stanger > s.oppnar, slug)
  }
})

test('ort utan sista dag (provat på Branäs): efter bekräftad öppning bara länkar, frågan utan slutdatum', () => {
  const gammal = { ...SASONGEN.branas }
  Object.assign(SASONGEN.branas, { oppnade: true, stanger: null, svar: undefined, oppnar: '2026-12-11' })
  try {
    const s = sasongenFor('branas', new Date('2027-01-10T12:00:00Z'))
    assert.equal(s.kort, null)
    assert.ok(s.snorapport)
    const ort = { slug: 'branas', name: 'Branäs', country: 'Sweden', altitude_top: 600, altitude_base: 185, total_pistes_km: 20, nearest_airport: 'Oslo (OSL)' }
    const f = vanligaFragor(ort, [ort], null, new Date('2027-01-10T12:00:00Z')).find((x) => x.fraga === 'När öppnar Branäs?')
    assert.equal(f.svar, 'Branäs öppnade 11 december 2026.')
    assert.equal(sasongenFor('branas', new Date('2027-06-01T12:00:00Z')), null)
  } finally {
    Object.assign(SASONGEN.branas, gammal)
  }
})

test('Funäsfjällen får egen text till frågan', () => {
  const ort = { slug: 'funasfjallen', name: 'Funäsfjällen', country: 'Sweden', altitude_top: 1000, altitude_base: 600, total_pistes_km: 100, nearest_airport: 'Östersund (OSD)' }
  const f = vanligaFragor(ort, [ort], null, D8).find((x) => x.fraga === 'När öppnar Funäsfjällen?')
  assert.match(f.svar, /^Funäsfjällen är sex anläggningar/)
})

test('Hafjell före öppning: "Öppnar 27 november"', () => {
  assert.equal(sasongenFor('hafjell', new Date('2026-11-20T12:00:00Z')).kort, 'Öppnar 27 november')
})

test('Hafjell efter öppning: "Öppet till 11 april", svensk tid avgör dagen', () => {
  // 23.30 UTC 26 nov är 00.30 svensk tid 27 nov.
  assert.equal(sasongenFor('hafjell', new Date('2026-11-26T23:30:00Z')).kort, 'Öppet till 11 april')
  assert.equal(sasongenFor('hafjell', new Date('2026-11-26T22:30:00Z')).kort, 'Öppnar 27 november')
})

test('sista dagen visas, dagen efter försvinner raden', () => {
  assert.ok(sasongenFor('hafjell', new Date('2027-04-11T20:00:00Z')))
  assert.equal(sasongenFor('hafjell', new Date('2027-04-11T22:30:00Z')), null)
})

test('frågan "När öppnar Hafjell?" följer samma datum', () => {
  const ort = { slug: 'hafjell', name: 'Hafjell', country: 'Norway', altitude_top: 1030, altitude_base: 195, total_pistes_km: 40, nearest_airport: 'Oslo (OSL)' }
  const fragor = vanligaFragor(ort, [ort], null, new Date('2026-12-07T12:00:00Z'))
  const f = fragor.find((x) => x.fraga === 'När öppnar Hafjell?')
  assert.ok(f)
  assert.match(f.svar, /^Hafjell öppnade 27 november 2026 och har öppet till 11 april 2027\.$/)
})

test('obekräftad öppning efter datumet: inget datum, ingen fråga, länkarna kvar', () => {
  const gammal = SASONGEN.hafjell.oppnade
  SASONGEN.hafjell.oppnade = false
  try {
    const s = sasongenFor('hafjell', new Date('2026-12-07T12:00:00Z'))
    assert.equal(s.kort, null)
    assert.ok(s.snorapport)
    const ort = { slug: 'hafjell', name: 'Hafjell', country: 'Norway', altitude_top: 1030, altitude_base: 195, total_pistes_km: 40, nearest_airport: 'Oslo (OSL)' }
    assert.equal(vanligaFragor(ort, [ort], null, new Date('2026-12-07T12:00:00Z')).some((f) => f.fraga.startsWith('När öppnar')), false)
  } finally {
    SASONGEN.hafjell.oppnade = gammal
  }
})

test('12 december: Åre och Kläppen har öppnat, Idre och Branäs väntar på dagligt öppet', () => {
  const d = new Date('2026-12-12T12:00:00Z')
  assert.equal(sasongenFor('are', d).kort, 'Åre by öppet till 2 maj')
  assert.equal(sasongenFor('klappen', d).kort, 'Öppet till 4 april, fredag–söndag till 25 april')
  assert.equal(sasongenFor('idre-fjall', d).kort, 'Delvis öppet, säsongen börjar 19 december')
  assert.equal(sasongenFor('branas', d).kort, 'Öppet varje dag från 18 december')
})

test('Idre efter öppning: "Säsongen till 4 april", borta efter 4 april', () => {
  const gammal = SASONGEN['idre-fjall'].oppnade
  SASONGEN['idre-fjall'].oppnade = true
  try {
    assert.equal(sasongenFor('idre-fjall', new Date('2027-01-10T12:00:00Z')).kort, 'Säsongen till 4 april')
    assert.equal(sasongenFor('idre-fjall', new Date('2027-04-05T12:00:00Z')), null)
  } finally {
    SASONGEN['idre-fjall'].oppnade = gammal
  }
})
