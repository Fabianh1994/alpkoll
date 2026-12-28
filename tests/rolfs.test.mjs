import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bokbaraResor, hamtaRolfs, idag, period, rolfsText } from '../lib/rolfs.js'

const DAG = '2026-12-29'
const a = (o) => ({ triptypeurl: 'flyg/skidorsaalbach', date: '2027-03-20', returndate: '2027-03-27', airport: 'GOT', price: 14165, seats_left: 9, bookable: 1, ...o })
const las = (lista, dag = DAG) => bokbaraResor({ departures: lista }, 'saalbach', dag)
const rent = (s) => s.replace(/\u00a0/g, ' ').replace(/\u2060/g, '')

test('flygplatserna samlas per datum, billigast först, och Oslo räknas inte', () => {
  const r = las([a({ airport: 'ARN', price: 14715 }), a({ airport: 'OSL', price: 9000 }), a()])
  assert.deepEqual(r, [{ ut: '2027-03-20', hem: '2027-03-27', priser: [{ stad: 'Göteborg', pris: 14165 }, { stad: 'Arlanda', pris: 14715 }] }])
})

test('väntelista, slutsålt, passerat och orimligt pris faller bort', () => {
  assert.deepEqual(las([
    a({ bookable: 0, seats_left: 3 }), a({ seats_left: 0 }), a({ date: DAG }), a({ date: '2026-12-01', returndate: '2026-12-08' }),
    a({ price: 0 }), a({ price: null }), a({ price: 140 }), a({ airport: 'OSL' }), a({ date: 'snart' }), a({ triptypeurl: 'flyg/rome' }), null,
  ]), [])
  assert.deepEqual(bokbaraResor(null, 'saalbach'), [])
  assert.equal(rolfsText('saalbach', []), null)
  assert.equal(rolfsText('saalbach', null), null)
  assert.equal(rolfsText('saalbach', las([a()]), '2027-03-20'), null)
  assert.equal(rolfsText('are', las([a()])), null)
})

test('texten för en resa och för flera', () => {
  const en = rolfsText('saalbach', las([a(), a({ airport: 'CPH', price: 16265 })]), DAG)
  assert.equal(rent(en.lank), 'Skidresa med reseledare till Saalbach 20–27 mars 2027, från 14 165 kr ›')
  assert.equal(rent(en.rader[0]), 'Från Göteborg 14 165 kr och Köpenhamn 16 265 kr per person när två delar rum.')
  const tva = rolfsText('saalbach', las([a(), a({ date: '2027-03-27', returndate: '2027-04-03', price: 13000 })]), DAG)
  assert.equal(rent(tva.lank), 'Skidresor med reseledare till Saalbach, från 13 000 kr ›')
  assert.equal(rent(tva.rader[1]), '27 mars–3 april 2027: från Göteborg 13 000 kr.')
})

test('resan till Gasteindalen säger att hotellet ligger i Bad Hofgastein', () => {
  const r = bokbaraResor({ departures: [a({ triptypeurl: 'flyg/skidorgastein' })] }, 'bad-gastein', DAG)
  const t = rolfsText('bad-gastein', r, DAG)
  assert.match(t.lank, /till Bad Hofgastein/)
  assert.match(t.rader.at(-1), /Hotellet ligger i Bad Hofgastein/)
})

test('fel hos Rolfs kastar i stället för att ge ett pris', async () => {
  await assert.rejects(hamtaRolfs('saalbach', async () => new Response('', { status: 500 })))
  await assert.rejects(hamtaRolfs('saalbach', async () => Response.json({ fel: 1 })))
  await assert.rejects(hamtaRolfs('saalbach', async () => new Response('<html>')))
})

test('datum räknas i svensk tid', () => {
  assert.equal(idag(new Date('2026-12-28T23:30:00Z')), '2026-12-29')
  assert.equal(rent(period('2027-02-13', '2027-02-20')), '13–20 februari 2027')
  assert.equal(rent(period('2027-12-27', '2028-01-03')), '27 december 2027–3 januari 2028')
})

test('högst tre avgångar räknas upp', () => {
  const manga = [1, 2, 3, 4, 5].map((d) => a({ date: `2027-03-0${d}`, returndate: `2027-03-1${d}` }))
  assert.equal(rolfsText('saalbach', las(manga), DAG).rader.filter((r) => /2027:/.test(r)).length, 3)
})
