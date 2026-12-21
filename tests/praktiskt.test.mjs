import { test } from 'node:test'
import assert from 'node:assert/strict'
import { praktiskaFragor } from '../lib/praktiskt.js'
import { vanligaFragor } from '../lib/vanligaFragor.js'

const hafjell = { slug: 'hafjell', name: 'Hafjell' }
const salen = {
  slug: 'salen', name: 'Sälen', country: 'Sweden', lift_pass_week_eur: 3470, lift_pass_day_eur: 722,
  lift_pass_currency: 'SEK', altitude_base: 572, altitude_top: 887, ski_area: null,
}
const d = (iso) => new Date(`${iso}T12:00:00Z`)

test('Hafjell får gondol, öppettider och parkering under säsongen', () => {
  const f = praktiskaFragor(hafjell, d('2026-12-15'))
  assert.equal(f.length, 3)
  assert.match(f[0].fraga, /gondolen/)
  assert.match(f[1].svar, /julafton/)
  assert.match(f[0].svar, /140 cm/)
  assert.match(f[2].svar, /80 NOK/)
})

test('Hafjells öppettider tappar perioder som passerat', () => {
  const liftar = praktiskaFragor(hafjell, d('2027-02-10'))[1].svar
  assert.doesNotMatch(liftar, /29 januari|julafton/)
  assert.match(liftar, /9\.30–16\.30/)
})

test('Hafjells praktiska frågor försvinner efter säsongen', () => {
  assert.deepEqual(praktiskaFragor(hafjell, d('2027-04-12')), [])
})

test('Familjefrågan i Sälen räknar som familjeräknaren', () => {
  const f = vanligaFragor(salen, [salen], null, d('2026-12-15')).find((x) => /familj/.test(x.fraga))
  assert.ok(f)
  // 2 × 3 470 + 2 × 2 780, och förköp 2 × 3 126 + 2 × 2 505
  assert.match(f.svar, /12 500 kr|12 500 kr/)
  assert.match(f.svar, /11 262 kr|11 262 kr/)
  // Familjepass 4 339 + 2 × 2 780, och förköp 3 909 + 2 × 2 505
  assert.match(f.svar, /9 899 kr|9 899 kr/)
  assert.match(f.svar, /8 919 kr|8 919 kr/)
})

test('Orter utan familjepass får ingen familjefråga', () => {
  const are = { ...salen, slug: 'are', name: 'Åre', lift_pass_week_eur: 4118 }
  assert.equal(vanligaFragor(are, [are], null).some((x) => /familj/.test(x.fraga)), false)
})
