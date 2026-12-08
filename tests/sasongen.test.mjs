import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SASONGEN, sasongenFor } from '../lib/sasongen.js'
import { vanligaFragor } from '../lib/vanligaFragor.js'

test('ort utan datum får ingen rad', () => {
  assert.equal(sasongenFor('salen', new Date('2026-12-07T12:00:00Z')), null)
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
