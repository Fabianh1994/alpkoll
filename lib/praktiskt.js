import { talet } from './pris'
import { dagOchManad } from './liftkortspriser'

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
      kop: 'Den köps på nätet, och ner åker du gratis.',
      folje: 'Barnvagn, rullstol och hund i koppel får följa med. Barn under 10 år eller kortare än 140 cm åker med en vuxen.',
      lank: { href: 'https://www.alpinco.com/sv/hafjell/faq', text: 'Hafjells egna svar →' },
    },
    parkering: {
      var: 'vid Skitorget, där gondolen går',
      gratisMinuter: 90,
      dag: 80,
      dagTider: '8–20',
      kvall: 40,
      kvallFran: 16,
      tillagg: 'Serviceavgift tillkommer.',
      // "Søk opp skiltnummer og betal online innen 48 timer på
      // flow.apcoa.no", och appen "er kun tilgjengelig for Norske brukere".
      betala: 'Kameran läser av registreringsskylten. Betala i automaten när du åker, eller på flow.apcoa.no inom 48 timmar.',
      lank: { href: 'https://www.alpinco.com/sv/hafjell/parkering', text: 'Hafjells parkeringssida →' },
    },
    liftar: {
      gondolFran: '9.00',
      perioder: [
        { fran: '2026-11-27', till: '2027-01-29', tider: '9.30–15.30' },
        { fran: '2027-01-30', till: '2027-04-11', tider: '9.30–16.30' },
      ],
      julafton: '14.00',
      kvall: { fran: '2027-01-05', till: '2027-03-18', dagar: 'tisdag–torsdag', slut: '20.00', var: 'i en del av backarna' },
      lank: { href: 'https://www.alpinco.com/sv/hafjell/oppettider-vinter', text: 'Öppettider och öppna liftar →' },
    },
    valuta: 'NOK',
    kalla: 'alpinco.com, FAQ, skipass, parkering och öppettider vinter, läst 2026-12-15',
  },
}

const ORD = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv']
const antal = (n) => ORD[n] ?? talet(n)

/**
 * Dagens datum som 'ÅÅÅÅ-MM-DD' i norsk och svensk tid. Jämförelserna
 * görs på datumsträngar, så att sommartid och serverns UTC inte flyttar
 * gränsen mellan två dagar.
 */
const idagIso = (idag) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(idag)

// ── Var går gondolen … ──────────────────────────────────────────────────

function fragaGondol(ort, p) {
  const g = p.gondol
  if (!g) return null
  const svar = [
    `Gondolen går från ${g.fran} upp till ${g.till}. Turen tar ${antal(g.minuter)} minuter.`,
    `Du får åka den utan skidor. En enkeltur upp kostar från ${talet(g.enkeltur)} ${p.valuta}.`,
    g.kop,
    g.folje,
  ].filter(Boolean).join(' ')
  return { fraga: `Var går gondolen i ${ort.name}, och får man åka utan skidor?`, svar, lank: { ...g.lank, extern: true } }
}

// ── När går liftarna … ──────────────────────────────────────────────────

function fragaLiftar(ort, p, dagen) {
  const l = p.liftar
  if (!l) return null
  const kvar = l.perioder.filter((x) => x.till >= dagen)
  if (kvar.length === 0) return null

  // "till 29 januari" för perioden som pågår, "från 30 januari till
  // 11 april" för den som kommer.
  const period = (x) => (x.fran <= dagen ? `till ${dagOchManad(x.till)}` : `från ${dagOchManad(x.fran)} till ${dagOchManad(x.till)}`)
  const delar = [`Liftarna går ${kvar.map((x) => `${x.tider} ${period(x)}`).join(' och ')}. Gondolen startar redan ${l.gondolFran}.`]

  // Julafton bara i december, fram till och med dagen själv.
  if (l.julafton && dagen.slice(5, 7) === '12' && dagen.slice(8) <= '24') delar.push(`På julafton stänger liftarna ${l.julafton}.`)

  const k = l.kvall
  if (k && k.till >= dagen) {
    const nar = k.fran <= dagen ? `Till ${dagOchManad(k.till)}` : `Från ${dagOchManad(k.fran)} till ${dagOchManad(k.till)}`
    delar.push(`${nar} är det kvällsåkning ${k.var} ${k.dagar} till ${k.slut}.`)
  }
  return { fraga: `När går liftarna i ${ort.name}?`, svar: delar.join(' '), lank: { ...l.lank, extern: true } }
}

// ── Var parkerar man … ──────────────────────────────────────────────────

function fragaParkering(ort, p) {
  const pk = p.parkering
  if (!pk) return null
  const svar = [
    `Parkeringen ligger ${pk.var}. De första ${pk.gratisMinuter} minuterna är gratis, och en hel dag (${pk.dagTider}) kostar ${talet(pk.dag)} ${p.valuta}.`,
    pk.kvall ? `Kommer du efter kl. ${pk.kvallFran} kostar kvällen ${talet(pk.kvall)} ${p.valuta}.` : null,
    pk.tillagg,
    pk.betala,
  ].filter(Boolean).join(' ')
  return { fraga: `Var parkerar man i ${ort.name}, och vad kostar det?`, svar, lank: { ...pk.lank, extern: true } }
}

/**
 * De praktiska frågorna för en ort, i den ordning de söks: gondolen,
 * liftarnas öppettider och parkeringen. Tom lista för orter utan
 * uppgifter och efter slutdatumet.
 */
export function praktiskaFragor(ort, idag = new Date()) {
  const p = PRAKTISKT[ort.slug]
  const dagen = idagIso(idag)
  if (!p || p.galler < dagen) return []
  return [fragaGondol(ort, p), fragaLiftar(ort, p, dagen), fragaParkering(ort, p)].filter(Boolean)
}
