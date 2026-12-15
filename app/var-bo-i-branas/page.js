import VarBo, { varBoMetadata } from '../VarBo'

// Var ska man bo i Branäs? Innehållet står i lib/varbo.js.

export const metadata = varBoMetadata('branas')

export default function Page() {
  return <VarBo slug="branas" />
}
