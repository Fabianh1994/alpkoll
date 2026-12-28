import { dagOchManad, forkop } from './liftkortspriser'
import { talet } from './pris'

/**
 * Meningen om veckokortet på /var-bo-sidorna, som textdelar till ett
 * stycke, eller null utan pris. Samma data som ortsidan, så att talen inte
 * kan glida isär: tidigare stod förköpet 3 126 kr skrivet för hand utan att
 * det framgick att det var ett förköp. Databasens pris gäller vecka 9.
 */
export function prisrad(ort, idag = new Date()) {
  const kr = Number(ort?.lift_pass_week_eur)
  if (!kr || ort.lift_pass_currency !== 'SEK') return null
  const f = forkop(ort, idag)
  const iForvag = f ? `, eller ${talet(f.vecka)} kr om du köper det senast ${dagOchManad(f.senast)}` : ''
  return [
    `Vecka 9 kostar veckokortet ${talet(kr)} kr för en vuxen${iForvag}. `,
    [`Liftkortspriser i ${ort.name} för andra veckor och för barn`, `/resort/${ort.slug}#liftkort`],
    '.',
  ]
}
