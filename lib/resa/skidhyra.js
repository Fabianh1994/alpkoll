/**
 * Skidhyra för en vuxen i sex dagar: skidor, pjäxor och stavar i den
 * enklaste kategorin, onlinepris. Bolagens "från"-pris gäller billigaste
 * datum, så i högsäsong blir det dyrare; därför skrivs det alltid som
 * "från". Euro omräknat med 11 kr och avrundat till femtiotal.
 *
 * Läst 2026-12-03. Underlaget med alla källor:
 * /mnt/project-files/alpkoll/resekarta/priser-tag-transfer-skidhyra-2026-12.md
 * SkiStars hyrpriser (Sälen, Trysil, Åre, Hemsedal) står bara i deras
 * bokningsverktyg och finns därför inte här än.
 *
 * ── UPPDATERAS VARJE HÖST ──
 */

export const HAMTAD = '2026-12-03'

const SKISET = 'Skiset'
export const SKIDHYRA = {
  'st-anton': { kr: 1950, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-st-anton.html' },
  mayrhofen: { kr: 1350, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-mayrhofen-im-zillertal.html' },
  solden: { kr: 2200, bolag: 'Sport 2000 rent', kalla: 'https://www.sport2000rent.com/en/skirental/destinations/austria/tyrol/soelden' },
  'val-thorens': { kr: 800, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-val-thorens.html' },
  tignes: { kr: 850, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-tignes.html' },
  chamonix: { kr: 1050, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-chamonix.html' },
  zermatt: { kr: 1550, bolag: SKISET, kalla: 'https://www.ski-planet.com/en/skiset/online-ski-equipment-rental-zermatt.html' },
  verbier: { kr: 2700, bolag: 'Sport 2000 rent', kalla: 'https://sport2000rent.com/en/skirental/standorte/schweiz/wallis/verbier' },
}
