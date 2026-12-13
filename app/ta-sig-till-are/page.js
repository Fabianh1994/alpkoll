import TaSigDitSida, { taSigDitMetadata } from '../TaSigDitSida'

// Så tar du dig till Åre: tåg, nattåg, bil och flyg från Stockholm, Göteborg
// och Malmö. Innehållet står i lib/tasigdit.js. "tåg till åre", "flyg till
// åre", "stockholm åre tåg", "nattåg åre" och "stockholm åre" söks
// tillsammans ungefär 3 500 gånger i månaden (DataForSEO, december 2026).

export const revalidate = 3600
export const metadata = taSigDitMetadata('are')

export default function Page() {
  return <TaSigDitSida slug="are" />
}
