import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VERIFIERADE, familjepass, forkop, forkopsRabatt } from '../lib/liftkortspriser.js'
import { REFERENS_INDEX, VECKOPRIS, forkopVecka } from '../lib/liftkortsveckor.js'
import { vanligaFragor } from '../lib/vanligaFragor.js'

const ort = (slug, vecka = 99999) => ({ slug, name: slug, lift_pass_week_eur: vecka, lift_pass_day_eur: 700, lift_pass_currency: 'SEK' })

// Sista köpdagen, och ett klockslag strax före och efter midnatt i Sverige.
const SISTA = {
  'idre-fjall': '2027-01-17', klappen: '2027-01-28', funasfjallen: '2027-01-28', levi: '2027-02-13',
  salen: '2027-02-26', vemdalen: '2027-02-26', are: '2027-02-26', trysil: '2027-02-26', hemsedal: '2027-02-26',
}
const sent = (dag) => new Date(`${dag}T23:59:00+01:00`)
const efter = (dag) => new Date(sent(dag).getTime() + 2 * 60000)

test('alla förköp har en sista köpdag i listan här', () => {
  const med = Object.keys(VERIFIERADE).filter((s) => VERIFIERADE[s].forkop).sort()
  assert.deepEqual(med, Object.keys(SISTA).sort())
})

for (const [slug, dag] of Object.entries(SISTA)) {
  test(`${slug}: förköpet syns hela ${dag} och försvinner dagen efter`, () => {
    assert.ok(forkop(ort(slug), sent(dag)))
    assert.equal(forkop(ort(slug), efter(dag)), null)
    // Veckolistan räknar fram samma dag ur antalet dagar före start.
    if (VECKOPRIS[slug]?.forkop) {
      assert.ok(forkopVecka(ort(slug), REFERENS_INDEX, sent(dag)))
      assert.equal(forkopVecka(ort(slug), REFERENS_INDEX, efter(dag)), null)
    }
  })
}

test('veckolistans förköp för vecka 9 är samma tal som ortens förköp', () => {
  for (const slug of Object.keys(SISTA)) {
    const f = VECKOPRIS[slug]?.forkop?.[REFERENS_INDEX]
    if (f != null) assert.equal(f, VERIFIERADE[slug].forkop.vecka, slug)
  }
})

test('frågan om priset nämner inte förköpet efter sista köpdagen', () => {
  const idre = { ...ort('idre-fjall', 3142), name: 'Idre Fjäll', country: 'Sweden', altitude_base: 588, altitude_top: 890, total_pistes_km: 41 }
  const svar = (nu) => vanligaFragor(idre, [idre], null, nu)[0].svar
  assert.match(svar(sent('2027-01-17')), /17 januari/)
  assert.doesNotMatch(svar(efter('2027-01-17')), /17 januari|2.827/)
})

test('Sälens familjefråga står kvar utan nätpris när förköpet är slut', () => {
  const salen = { ...ort('salen', 3470), name: 'Sälen', country: 'Sweden', altitude_base: 572, altitude_top: 887 }
  const svar = (nu) => vanligaFragor(salen, [salen], null, nu).find((x) => /familj/.test(x.fraga)).svar
  assert.equal(familjepass(salen, sent('2027-02-26')).forkop, 3909)
  assert.match(svar(sent('2027-02-26')), /på nätet senast 26 februari/)
  assert.equal(familjepass(salen, efter('2027-02-26')).forkop, null)
  assert.match(svar(efter('2027-02-26')), /9.899 kr\./)
  assert.doesNotMatch(svar(efter('2027-02-26')), /nätet|NaN|null/)
})

test('rabattspannet räknas på alla förköp, eftersom senare veckor går att köpa', () => {
  assert.equal(forkopsRabatt(ort('funasfjallen', 3130)), 15)
})
