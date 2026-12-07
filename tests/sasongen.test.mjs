import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sasongenFor } from '../lib/sasongen.js'
import { vanligaFragor } from '../lib/vanligaFragor.js'

test('ort utan datum får ingen ruta', () => {
  assert.equal(sasongenFor('salen', new Date('2026-12-07T12:00:00Z')), null)
})

test('Hafjell före öppning: planerad öppning', () => {
  const s = sasongenFor('hafjell', new Date('2026-11-20T12:00:00Z'))
  assert.equal(s.oppning, 'Planerad öppning 27 november 2026')
  assert.equal(s.sistaDag, 'Planerad sista dag 11 april 2027')
})

test('Hafjell efter öppning: öppnade, svensk tid avgör dagen', () => {
  // 23.30 UTC 26 nov är 00.30 svensk tid 27 nov.
  assert.equal(sasongenFor('hafjell', new Date('2026-11-26T23:30:00Z')).oppning, 'Öppnade 27 november 2026')
  assert.equal(sasongenFor('hafjell', new Date('2026-11-26T22:30:00Z')).oppning, 'Planerad öppning 27 november 2026')
})

test('sista dagen visas, dagen efter försvinner rutan', () => {
  assert.ok(sasongenFor('hafjell', new Date('2027-04-11T20:00:00Z')))
  assert.equal(sasongenFor('hafjell', new Date('2027-04-11T22:30:00Z')), null)
})

test('frågan "När öppnar Hafjell?" följer samma datum', () => {
  const ort = { slug: 'hafjell', name: 'Hafjell', country: 'Norway', altitude_top: 1030, altitude_base: 195, total_pistes_km: 40, nearest_airport: 'Oslo (OSL)' }
  const fragor = vanligaFragor(ort, [ort], null, new Date('2026-12-07T12:00:00Z'))
  const f = fragor.find((x) => x.fraga === 'När öppnar Hafjell?')
  assert.ok(f)
  assert.match(f.svar, /^Hafjell öppnade säsongen 2026\/27 den 27 november 2026\. Säsongen planeras sluta 11 april 2027\.$/)
})
