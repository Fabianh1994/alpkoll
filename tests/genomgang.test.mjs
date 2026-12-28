import { test } from 'node:test'
import assert from 'node:assert/strict'
import { barnGratisSvar } from '../lib/barnfamiljer.js'
import { prisrad } from '../lib/varboPris.js'

const o = (slug, name) => ({ slug, name })

test('gratissvaret nämner varje ort som har en gratisålder', () => {
  const svar = barnGratisSvar(
    [o('klappen', 'Kläppen'), o('idre-fjall', 'Idre Fjäll'), o('salen', 'Sälen'), o('levi', 'Levi')],
    [o('alta-badia', 'Alta Badia'), o('courchevel', 'Courchevel'), o('saas-fee', 'Saas-Fee'), o('val-gardena', 'Val Gardena')],
  )
  assert.match(svar, /under åtta år i Kläppen och Idre Fjäll, under sju år i Sälen och under sex år i Levi/)
  assert.match(svar, /I Alperna är det gratis under fem år i Courchevel\./)
  assert.match(svar, /Med en vuxen som köper liftkort åker barn gratis under åtta år i Alta Badia\./)
  assert.match(svar, /SaastalCard/)
  assert.doesNotMatch(svar, /Val Gardena/)
})

test('tre orter i samma grupp får ett enda och', () => {
  const svar = barnGratisSvar([], [o('courchevel', 'Courchevel'), o('la-plagne', 'La Plagne'), o('alpe-d-huez', "Alpe d'Huez")])
  assert.equal(svar, "I Alperna är det gratis under fem år i Courchevel, La Plagne och Alpe d'Huez.")
})

test('prisraden visar båda priserna, och bara ordinarie efter sista köpdagen', () => {
  const salen = { slug: 'salen', name: 'Sälen', lift_pass_week_eur: 3470, lift_pass_currency: 'SEK' }
  const text = (d) => prisrad(salen, new Date(d))[0].replace(/\u00a0/g, ' ')
  assert.match(text('2027-01-10T12:00:00+01:00'), /3 470 kr för en vuxen, eller 3 126 kr om du köper det senast 26 februari/)
  assert.doesNotMatch(text('2027-02-27T12:00:00+01:00'), /3 126/)
  assert.equal(prisrad(null), null)
})
