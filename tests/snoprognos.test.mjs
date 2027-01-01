import test from 'node:test'
import assert from 'node:assert/strict'
import { niva, rapport, slutmorgon, snokvot, spann, summera, svar } from '../lib/snoprognos.js'

const ort = (namn, land, cm, regn = 0) => ({ slug: namn.toLowerCase(), namn, land, cm, regn })
const ALP = [ort('Les Deux Alpes', 'France', 72), ort('Chamonix', 'France', 68), ort('Tignes', 'France', 61), ort('Les Arcs', 'France', 59), ort('La Plagne', 'France', 58), ort('Verbier', 'Switzerland', 52)]
const TORRT = ALP.map((o) => ({ ...o, cm: 0 }))
const fjall = (se, no = 0) => [ort('Åre', 'Sweden', se), ort('Sälen', 'Sweden', se / 2), ort('Trysil', 'Norway', no), ort('Levi', 'Finland', 0)]

test('snökvoten: regn ger ingen snö, kyla ger mer', () => {
  assert.equal(snokvot(2), 0)
  assert.equal(snokvot(0), 0.8)
  assert.equal(snokvot(-20), 1.5)
  assert.ok(snokvot(-5) > snokvot(-1))
})

test('spannet är som i skissen och krymper aldrig när prognosen växer', () => {
  assert.deepEqual(spann(72), [30, 85])
  assert.deepEqual(spann(0), [0, 0])
  assert.deepEqual(spann(300), spann(90))
  let forra = [0, 0]
  for (let cm = 0; cm < 120; cm += 0.5) {
    const s = spann(cm)
    assert.ok(s[0] >= forra[0] && s[1] >= forra[1], `vid ${cm}`)
    forra = s
  }
})

test('fredag förmiddag till måndag morgon, och alltid 60–84 timmar', () => {
  assert.equal(slutmorgon(new Date('2027-01-01T10:14:00Z')).toISOString(), '2027-01-04T06:00:00.000Z')
  for (let h = 0; h < 48; h++) {
    const nu = new Date(Date.UTC(2027, 0, 1, h, 20))
    const t = (slutmorgon(nu) - nu) / 3600000
    assert.ok(t >= 60 && t < 84, `${h}: ${t}`)
  }
})

const serie = (start, antal, timmar, mm, temp) => Array.from({ length: antal }, (_, i) => ({
  time: new Date(Date.parse(start) + i * timmar * 3600000).toISOString(),
  data: { instant: { details: { air_temperature: temp } }, [`next_${timmar}_hours`]: { details: { precipitation_amount: mm } } },
}))

test('summan räknar varje timme en gång, även när stegen blir sex timmar', () => {
  const nu = new Date('2027-01-01T06:30:00Z')
  const slut = new Date('2027-01-03T06:00:00Z')
  const s = [...serie('2027-01-01T06:00:00Z', 24, 1, 1, 0), ...serie('2027-01-02T06:00:00Z', 8, 6, 6, 0)]
  const r = summera(s, { bas: 1000, topp: 2000 }, nu, slut)
  assert.ok(Math.abs(r.cm - 48 * 0.8) < 1e-9)
  // 500 m längre ner är det 3,25 grader varmare: regn.
  assert.equal(r.regn, 48)
})

test('en prognos som tar slut för tidigt eller har hål ger null, inte noll', () => {
  const nu = new Date('2027-01-01T06:00:00Z')
  const slut = new Date('2027-01-03T06:00:00Z')
  assert.equal(summera(serie('2027-01-01T06:00:00Z', 24, 1, 1, 0), { bas: 1, topp: 2 }, nu, slut), null)
  assert.equal(summera(serie('2027-01-02T06:00:00Z', 24, 1, 1, 0), { bas: 1, topp: 2 }, nu, slut), null)
})

const text = (alp, nord) => svar(rapport([...alp, ...nord]), 'måndag')

test('svaret: franska Alperna', () => {
  assert.equal(text(ALP, fjall(2)), 'I franska Alperna. Där väntas 25–85 cm till måndag. I Sverige väntas lite eller ingenting.')
})
test('svaret: flera länder i toppen', () => {
  assert.match(text([...ALP.slice(0, 4), ort('Engelberg', 'Switzerland', 90)], fjall(0)), /^I Alperna\. Där väntas 25–90 cm till måndag\./)
})
test('svaret: Andorra är inte Alperna', () => {
  assert.equal(text([...TORRT, ort('Grandvalira', 'Andorra', 60)], fjall(0)), 'I Andorra. Där väntas 30–80 cm till måndag. I Sverige väntas lite eller ingenting.')
  assert.match(text([...ALP.slice(0, 4), ort('Grandvalira', 'Andorra', 60)], fjall(0)), /^I franska Alperna\./)
})
test('svaret: en ensam alport drar inte ner spannet till noll', () => {
  assert.match(text([...TORRT, ort('Engelberg', 'Switzerland', 60)], fjall(0)), /^I schweiziska Alperna\. Där väntas 30–80 cm/)
})
test('svaret: torrt överallt', () => {
  assert.equal(text(TORRT, fjall(0)), 'Nästan ingenstans i Alperna fram till måndag. I Sverige väntas lite eller ingenting.')
})
test('svaret: mycket snö i Sverige när Alperna är torra', () => {
  assert.equal(text(TORRT, fjall(40)), 'I Sverige kan det komma mycket snö i Åre. I Alperna blir det nästan ingenting till måndag.')
})
test('svaret: mest snö i Norge', () => {
  assert.equal(text(ALP.map((o) => ({ ...o, cm: 20 })), fjall(3, 45)), 'I Norge. I Alperna väntas 5–35 cm till måndag. I Sverige väntas lite eller ingenting.')
})

test('Norden får ord, utan tomma grupper', () => {
  assert.equal(niva(0.4), 'ingen')
  assert.equal(niva(5), 'lite')
  const { norden, alperna } = rapport([...ALP, ...fjall(40)])
  assert.deepEqual(norden.map((g) => g.niva), ['mycket', 'en del', 'ingen'])
  assert.equal(alperna[0].namn, 'Les Deux Alpes')
})
