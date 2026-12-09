import TaSigDitSida, { taSigDitMetadata } from '../TaSigDitSida'

// Så tar du dig till Sälen: bil, tåg, buss och flyg från Stockholm, Göteborg
// och Malmö. Innehållet står i lib/tasigdit.js. "buss till sälen", "flyg
// till sälen", "tåg till sälen" och "stockholm sälen" söks tillsammans
// ungefär 3 000 gånger i månaden (DataForSEO, december 2026).

export const revalidate = 3600
export const metadata = taSigDitMetadata('salen')

export default function Page() {
  return <TaSigDitSida slug="salen" />
}
