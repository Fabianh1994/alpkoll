import { test } from 'node:test'
import assert from 'node:assert/strict'
import { narVeckan, ortBeskrivning, ortTitel, resanKort } from '../lib/sokresultat.js'
import { billigasteVeckan } from '../lib/liftkortsveckor.js'

const DEC = new Date('2026-12-15T12:00:00Z')

test('ort med pris: titeln börjar med Liftkort och säsongen', () => {
  assert.equal(
    ortTitel({ namn: 'Hemsedal', harPris: true, harPistkarta: true, sasong: '26/27', nu: DEC }),
    'Liftkort Hemsedal 2026/27: pris, pistkarta och resan dit',
  )
})

test('långt ortnamn: titeln tappar "och resan dit" i stället för att klippas', () => {
  assert.equal(
    ortTitel({ namn: 'Madonna di Campiglio', harPris: true, harPistkarta: true, sasong: '26/27', nu: DEC }),
    'Liftkort Madonna di Campiglio 2026/27: pris och pistkarta',
  )
})

test('ort utan pris behåller den gamla titeln och lovar inget pris', () => {
  assert.equal(
    ortTitel({ namn: 'Val Gardena', harPris: false, harPistkarta: true, sasong: null, nu: DEC }),
    'Val Gardena: pistkarta, snö och resan dit | Alpkoll',
  )
  const text = ortBeskrivning({ namn: 'Val Gardena', fallhojd: '1 282', pistKm: '181', nu: DEC })
  assert.ok(!/liftkort|kr/i.test(text), text)
  assert.ok(text.includes('fallhöjd'), text)
})

test('pris som beror på veckan: billigaste veckan och sportlovet, barnpriset samma vecka som sportlovspriset', () => {
  const text = ortBeskrivning({
    namn: 'Åre', fallhojd: '939', pistKm: '91', dagspass: '835 kr', sexdagar: '4 118 kr', sasong: '26/27', nu: DEC,
    billigast: { kr: '3 519 kr', nar: 'i januari' }, barnSportlov: '3 297 kr', barnAlder: '7–17 år',
    starkast: ['avancerad', 'offpist'], resan: 'Flyg till Östersund', jamforMed: ['Sälen', 'Trysil'],
  })
  assert.ok(text.startsWith('Liftkort 6 dagar, vuxen: 3 519 kr i januari, 4 118 kr på sportlovet vecka 9.'), text)
  assert.ok(text.includes('Barn 7–17 år: 3 297 kr på sportlovet.'), text)
  assert.ok(!/fallhöjd|Starkast/.test(text), text)
  assert.ok(text.length <= 155, `${text.length}: ${text}`)
})

test('samma pris alla veckor: ett pris och dagskortet', () => {
  const text = ortBeskrivning({
    namn: 'Ischgl', fallhojd: '1 512', pistKm: '239', dagspass: 'ca 950 kr', sexdagar: 'ca 4 350 kr', sasong: '26/27', nu: DEC,
    sammaAllaVeckor: true, resan: 'Flyg till Innsbruck',
  })
  assert.ok(text.startsWith('Liftkort vuxen: 6 dagar ca 4 350 kr, 1 dag ca 950 kr, samma pris jan–mars.'), text)
})

test('bara sportlovsveckan känd: veckan står först', () => {
  const text = ortBeskrivning({ namn: 'Idre Fjäll', fallhojd: '302', pistKm: '41', dagspass: '745 kr', sexdagar: '3 142 kr', sasong: '26/27', nu: DEC })
  assert.ok(text.startsWith('Liftkort vuxen på sportlovet vecka 9: 6 dagar 3 142 kr, 1 dag 745 kr.'), text)
})

test('pris från en äldre säsong: säsongen vid priset, inget år i titeln', () => {
  assert.equal(
    ortTitel({ namn: 'Hemsedal', harPris: true, harPistkarta: true, sasong: '25/26', nu: DEC }),
    'Liftkort Hemsedal: pris, pistkarta och resan dit',
  )
  const text = ortBeskrivning({ namn: 'Hemsedal', fallhojd: '830', pistKm: '44', dagspass: '900 kr', sexdagar: '4 350 kr', sasong: '25/26', nu: DEC })
  assert.ok(text.startsWith('Liftkort 2025/26, vuxen: 6 dagar 4 350 kr, 1 dag 900 kr.'), text)
})

test('aldrig mer än 160 tecken', () => {
  const text = ortBeskrivning({
    namn: 'Zell am See-Kaprun', fallhojd: '1 240', pistKm: '140', dagspass: 'ca 950 kr', sexdagar: 'ca 5 000 kr', sasong: '26/27', nu: DEC,
    billigast: { kr: 'ca 4 500 kr', nar: 'i mars' }, resan: 'Flyg till Salzburg eller nattåg från Malmö',
  })
  assert.ok(text.length <= 160 && text.includes('Salzburg'), `${text.length}: ${text}`)
})

test('billigaste veckan räknas bara bland veckor som inte har börjat', () => {
  const ort = { slug: 'salen', lift_pass_week_eur: 3470 }
  assert.deepEqual(billigasteVeckan(ort, DEC), { billigast: 3023, datum: '2027-01-09', lov: null, sammaAllaVeckor: false })
  assert.equal(billigasteVeckan(ort, new Date('2027-01-20T12:00:00Z')).billigast, 3367)
  assert.equal(billigasteVeckan({ slug: 'idre-fjall', lift_pass_week_eur: 3142 }, DEC), null)
  assert.equal(narVeckan('2027-03-27', 'påsk'), 'i påsk')
  assert.equal(narVeckan('2027-01-09'), 'i januari')
})

test('bilresan i hela timmar', () => {
  assert.equal(resanKort({ nordisk: true, bil: [{ stad: 'Stockholm', minuter: 354 }] }), 'Ca 6 timmar med bil från Stockholm')
})

test('bara sportlovsveckan känd: barnpriset utan upprepat "på sportlovet"', () => {
  const text = ortBeskrivning({
    namn: 'Idre Fjäll', fallhojd: '302', pistKm: '41', dagspass: '745 kr', sexdagar: '3 142 kr', sasong: '26/27', nu: DEC,
    barnSportlov: '2 451 kr', barnAlder: '8–15 år',
  })
  assert.ok(text.includes('Barn 8–15 år: 2 451 kr.'), text)
})
