import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bokningsveckor, kortSpann } from '../lib/bokningsveckor.js'

test('sportlovets veckor och påsk, lördag till lördag', () => {
  const v = bokningsveckor('are', new Date('2026-12-28T12:00:00+01:00'))
  assert.deepEqual(v.map((x) => [x.id, x.start, x.slut]), [
    ['v7', '2027-02-13', '2027-02-20'],
    ['v8', '2027-02-20', '2027-02-27'],
    ['v9', '2027-02-27', '2027-03-06'],
    ['v10', '2027-03-06', '2027-03-13'],
    ['pask', '2027-03-27', '2027-04-03'],
  ])
  assert.deepEqual(v.map(kortSpann), ['13–20 feb', '20–27 feb', '27 feb–6 mars', '6–13 mars', '27 mars–3 apr'])
  for (const x of v) for (const d of [x.start, x.slut]) assert.equal(new Date(`${d}T12:00:00Z`).getUTCDay(), 6)
})

test('en vecka försvinner samma dag den börjar', () => {
  assert.deepEqual(bokningsveckor('are', new Date('2027-02-27T00:30:00+01:00')).map((x) => x.id), ['v10', 'pask'])
  assert.deepEqual(bokningsveckor('are', new Date('2027-04-10T12:00:00+02:00')), [])
})

test('Riksgränsen får ingen länk före öppningen 18 februari', () => {
  assert.deepEqual(bokningsveckor('riksgransen', new Date('2026-12-28T12:00:00+01:00')).map((x) => x.id), ['v8', 'v9', 'v10', 'pask'])
})
