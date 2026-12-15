import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ortBeskrivning, ortTitel } from '../lib/sokresultat.js'

const DEC = new Date('2026-12-15T12:00:00Z')

test('ort med pris: titeln börjar med Liftkort och säsongen', () => {
  assert.equal(
    ortTitel({ namn: 'Hemsedal', harPris: true, harPistkarta: true, sasong: '26/27', nu: DEC }),
    'Liftkort Hemsedal 2026/27: pris, pistkarta och resan dit',
  )
})

test('pris från en äldre säsong: inget år i titeln, säsongen står vid priset', () => {
  assert.equal(
    ortTitel({ namn: 'Hemsedal', harPris: true, harPistkarta: true, sasong: '25/26', nu: DEC }),
    'Liftkort Hemsedal: pris, pistkarta och resan dit',
  )
  const text = ortBeskrivning({ namn: 'Hemsedal', fallhojd: '830', pistKm: '44', dagspass: '900 kr', sexdagar: '4 350 kr', sasong: '25/26', nu: DEC })
  assert.ok(text.startsWith('Liftkort 2025/26 vuxen: 4 350 kr för 6 dagar, 900 kr för 1 dag.'), text)
})

test('ort utan pris behåller den gamla titeln och lovar inget pris', () => {
  assert.equal(
    ortTitel({ namn: 'Val Gardena', harPris: false, harPistkarta: true, sasong: null, nu: DEC }),
    'Val Gardena: pistkarta, snö och resan dit | Alpkoll',
  )
  const text = ortBeskrivning({ namn: 'Val Gardena', fallhojd: '1 282', pistKm: '181', nu: DEC })
  assert.ok(!/liftkort|kr/i.test(text), text)
})

test('beskrivningen börjar med vuxenpriset för sex dagar och en dag', () => {
  const text = ortBeskrivning({
    namn: 'Sälen', fallhojd: '308', pistKm: '87', dagspass: '715 kr', sexdagar: '3 439 kr', sasong: '26/27', nu: DEC,
    starkast: ['familjer', 'nybörjare'], resan: 'Ungefär 5,9 timmar med bil från Stockholm', jamforMed: ['Åre', 'Trysil'],
  })
  assert.ok(text.startsWith('Liftkort vuxen: 3 439 kr för 6 dagar, 715 kr för 1 dag. Sälen:'), text)
  assert.ok(text.length <= 155, `${text.length}: ${text}`)
  assert.ok(text.includes('Ungefär 5,9 timmar med bil från Stockholm.'), 'resan står kvar')
})

test('för lång text: jämförelsen stryks före Starkast', () => {
  const text = ortBeskrivning({
    namn: 'Zermatt', fallhojd: '2 337', pistKm: '322', dagspass: 'ca 1 500 kr', sexdagar: 'ca 7 000 kr', sasong: '26/27', nu: DEC,
    starkast: ['avancerad', 'offpist'], resan: 'Flyg till Genève', jamforMed: ['Verbier'],
  })
  assert.ok(text.includes('Starkast: avancerad och offpist.') && !text.includes('Jämför'), text)
})
