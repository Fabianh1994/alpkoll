import { talet } from './pris'

/**
 * Praktiska frågor på ortsidan: gondolen, parkeringen och liftarnas
 * öppettider.
 *
 * Styrelsemötet 14 december 2026, förslag 3: /resort/hafjell var sajtens
 * mest visade ortsida (3 808 visningar, plats 20, 0 klick, Search Console
 * 15 november–12 december). Ungefär 680 av visningarna gällde gondolen,
 * öppettiderna och parkeringen, och sidan svarade inte på någon av dem.
 *
 * Det här är ortens egna uppgifter, inte våra: tider och avgifter ändras
 * varje säsong. Därför har varje ort ett slutdatum, och efter det faller
 * frågorna bort hellre än att stå kvar med förra årets tider. Talen står
 * som fält och sätts in i meningarna här, så att en ändrad avgift bara
 * behöver rättas på ett ställe.
 *
 * Fälten:
 *   galler     sista dagen uppgifterna gäller (säsongens sista dag)
 *   gondol     var den går, åktid, enkeltur och vad som får följa med
 *   parkering  var, gratisminuter och dagsavgift i ortens valuta
 *   liftar     öppettider per period; en period faller bort när den är slut
 *   kalla      var uppgifterna är lästa och när
 */
export const PRAKTISKT = {
  // Alpinco driver Hafjell. Allt läst 15 december 2026 på alpinco.com:
  // - FAQ (alpinco.com/no/hafjell/faq): "Er det gratis å ta gondolen ned
  //   igjen i bunn av anlegget? Ja", "det er plass til barnevogn i
  //   gondolen", "i gondolen er det tillatt med hund", rullstol ja,
  //   "Gondolen: 9 minutter og 13 sekunder", Kids Favn med två
  //   rullband vid Gondoltoppen, parkeringen "nede i bunn av anlegget".
  // - Skipass (alpinco.com/no/hafjell/skipass): "Enkelttur med Gondol
  //   eller Hafjell 360 Fra 159 NOK".
  // - Parkering (alpinco.com/no/hafjell/parkering), vinter: "Gratis
  //   parkering de første 90 minuttene", "Dagsparkering - mellom
  //   08:00–20:00: kr 80,-", "Kveld - ankomst mellom 16:00–20:00:
  //   kr 40,-", "Serviceavgift kommer i tillegg."
  // - Öppettider (alpinco.com/no/hafjell/apningstider-vinter):
  //   27.11–4.1 och 5.1–29.1 kl. 09:30–15:30, 30.1–11.4 kl. 09:30–16:30,
  //   "Gondolen åpner hver dag kl 09:00", "Julaften 09:00 - 14:00",
  //   kvällsåkning "tirsdag, onsdag og torsdag til kl. 20:00" från 5.1
  //   "til og med 18. Mars".
  hafjell: {
    galler: '2027-04-11',
    gondol: {
      fran: 'Skitorget i dalen',
      till: 'Gondoltoppen, där barnbackarna i Kids Favn och flera restauranger ligger',
      minuter: 9,
      enkeltur: 159,
      folje: 'Barnvagn, rullstol och hund i koppel får följa med.',
      lank: 'https://www.alpinco.com/sv/hafjell/faq',
    },
    parkering: {
      var: 'vid Skitorget, där gondolen går',
      gratisMinuter: 90,
      dag: 80,
      dagTider: '8–20',
      kvall: 40,
      kvallFran: 16,
      lank: 'https://www.alpinco.com/sv/hafjell/parkering',
    },
    liftar: {
      gondolFran: '9.00',
      perioder: [
        { till: '2027-01-29', tider: '9.30–15.30', text: 'till 29 januari' },
        { till: '2027-04-11', tider: '9.30–16.30', text: 'från 30 januari till 11 april' },
      ],
      kvall: { fran: '2027-01-05', till: '2027-03-18', text: 'Från 5 januari till 18 mars', dagar: 'tisdag–torsdag', slut: '20.00' },
      julafton: '14.00',
      lank: 'https://www.alpinco.com/sv/hafjell/oppettider-vinter',
    },
    valuta: 'NOK',
    kalla: 'alpinco.com, FAQ, skipass, parkering och öppettider vinter, läst 2026-12-15',
  },
}

const ORD = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv']
const antal = (n) => ORD[n] ?? talet(n)

const dag = (iso) => new Date(`${iso}T23:59:59+01:00`)

// ── Var går gondolen … ──────────────────────────────────────────────────

function fragaGondol(ort, p) {
  const g = p.gondol
  if (!g) return null
  const svar = [
    `Gondolen går från ${g.fran} upp till ${g.till}. Turen tar ${antal(g.minuter)} minuter.`,
    `Du får åka den utan skidor. En enkeltur upp kostar från ${talet(g.enkeltur)} ${p.valuta} och köps på nätet, och ner åker du gratis.`,
    g.folje,
  ].join(' ')
  return {
    fraga: `Var går gondolen i ${ort.name}, och får man åka utan skidor?`,
    svar,
    lank: { href: g.lank, text: `${ort.name}s egna svar →`, extern: true },
  }
}

// ── När går liftarna … ──────────────────────────────────────────────────

function fragaLiftar(ort, p, idag) {
  const l = p.liftar
  if (!l) return null
  const kvar = l.perioder.filter((x) => dag(x.till) >= idag)
  if (kvar.length === 0) return null

  const delar = [
    `Liftarna går ${kvar.map((x) => `${x.tider} ${x.text}`).join(' och ')}.`,
    `Gondolen startar redan ${l.gondolFran}.`,
  ]
  if (l.kvall && dag(l.kvall.till) >= idag) {
    delar.push(`${l.kvall.text} är det kvällsåkning i några backar ${l.kvall.dagar} till ${l.kvall.slut}.`)
  }
  // Julafton bara i december, fram till och med dagen själv.
  if (l.julafton && idag.getMonth() === 11 && idag.getDate() <= 24) {
    delar.push(`På julafton stänger liftarna ${l.julafton}.`)
  }
  return {
    fraga: `När går liftarna i ${ort.name}?`,
    svar: delar.join(' '),
    lank: { href: l.lank, text: 'Öppettider och öppna liftar →', extern: true },
  }
}

// ── Var parkerar man … ──────────────────────────────────────────────────

function fragaParkering(ort, p) {
  const pk = p.parkering
  if (!pk) return null
  const svar = [
    `Parkeringen ligger ${pk.var}. De första ${pk.gratisMinuter} minuterna är gratis.`,
    `En hel dag (${pk.dagTider}) kostar ${talet(pk.dag)} ${p.valuta} och en kväll från ${pk.kvallFran} kostar ${talet(pk.kvall)} ${p.valuta}, plus serviceavgift.`,
    'Kameran läser av registreringsskylten, och du betalar på apcoa.no eller i automaten.',
  ].join(' ')
  return {
    fraga: `Var parkerar man i ${ort.name}, och vad kostar det?`,
    svar,
    lank: { href: pk.lank, text: 'Parkering →', extern: true },
  }
}

/**
 * De praktiska frågorna för en ort, i den ordning de söks: gondolen,
 * liftarnas öppettider och parkeringen. Tom lista för orter utan
 * uppgifter och efter slutdatumet.
 */
export function praktiskaFragor(ort, idag = new Date()) {
  const p = PRAKTISKT[ort.slug]
  if (!p || dag(p.galler) < idag) return []
  return [fragaGondol(ort, p), fragaLiftar(ort, p, idag), fragaParkering(ort, p)].filter(Boolean)
}
