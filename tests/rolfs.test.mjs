import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bokbaraResor, hamtaRolfs, idag, period, rolfsRuta } from '../lib/rolfs.js'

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
  assert.equal(rolfsRuta('saalbach', []), null)
  assert.equal(rolfsRuta('saalbach', null), null)
  assert.equal(rolfsRuta('saalbach', las([a()]), '2027-03-20'), null)
  assert.equal(rolfsRuta('are', las([a()])), null)
})

test('rutan för en resa och för flera', () => {
  const en = rolfsRuta('saalbach', las([a(), a({ airport: 'CPH', price: 16265 })]), DAG)
  assert.equal(en.mal, 'Saalbach')
  assert.deepEqual(en.resor.map((r) => rent(r.period)), ['20–27 mars 2027'])
  assert.deepEqual(en.resor[0].priser.map((p) => `${p.stad} ${rent(p.pris)}`), ['Göteborg 14 165 kr', 'Köpenhamn 16 265 kr'])
  const tva = rolfsRuta('saalbach', las([a({ date: '2027-03-27', returndate: '2027-04-03' }), a()]), DAG)
  assert.deepEqual(tva.resor.map((r) => rent(r.period)), ['20–27 mars 2027', '27 mars–3 april 2027'])
})

test('resan till Gasteindalen heter Bad Hofgastein och säger var hotellet ligger', () => {
  const r = rolfsRuta('bad-gastein', bokbaraResor({ departures: [a({ triptypeurl: 'flyg/skidorgastein' })] }, 'bad-gastein', DAG), DAG)
  assert.equal(r.mal, 'Bad Hofgastein')
  assert.match(r.hotell, /grannorten till Bad Gastein/)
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
  assert.equal(rolfsRuta('saalbach', las(manga), DAG).resor.length, 3)
})
