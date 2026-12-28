import { test } from 'node:test'
import assert from 'node:assert/strict'
import { familjeboende, familjekort } from '../lib/barnfamiljer.js'

const ort = (slug, v, val = 'SEK') => ({ slug, name: slug, lift_pass_week_eur: v, lift_pass_currency: val })
const nu = new Date('2026-12-28T12:00:00+01:00')
const siffror = (s) => s && Number(s.replace(/\D/g, ''))

test('familjepriset är två vuxna och två barn, ordinarie och på nätet', () => {
  const k = familjekort(ort('salen', 3470), null, nu)
  assert.equal(siffror(k.ordinarie), 12500)
  assert.equal(siffror(k.natet), 11262)
  assert.equal(k.senast, '26 februari')
  assert.equal(siffror(familjekort(ort('branas', 2710), null, nu).ordinarie), 9580)
  assert.equal(familjekort(ort('branas', 2710), null, nu).natet, null)
})

test('nätpriset försvinner efter sista köpdagen', () => {
  assert.equal(familjekort(ort('salen', 3470), null, new Date('2027-02-27T12:00:00+01:00')).natet, null)
})

test('tolvåringen betalar vuxenpris i Levi, inte i Sälen', () => {
  const kurser = { SEK: 11 }
  const levi = familjekort(ort('levi', 269, 'EUR'), kurser, nu)
  assert.deepEqual(levi.vuxenpris, [12])
  assert.deepEqual(familjekort(ort('salen', 3470), null, nu).vuxenpris, [])
})

test('utan pris blir det inget familjepris', () => {
  assert.equal(familjekort(ort('val-gardena', null, 'EUR'), null, nu), null)
})

test('boendet går till egen guide, ortens sida, Sembo eller Booking', () => {
  assert.equal(familjeboende('salen').path, '/var-bo-i-salen')
  assert.equal(familjeboende('klappen').typ, 'direkt')
  assert.equal(familjeboende('funasfjallen').typ, 'direkt')
  assert.equal(familjeboende('idre-fjall').typ, 'sembo')
  assert.equal(familjeboende('levi').typ, 'booking')
})
