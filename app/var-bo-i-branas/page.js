import VarBo, { varBoMetadata } from '../VarBo'

// Var ska man bo i Branäs? Innehållet står i lib/varbo.js.

// Veckor som har börjat försvinner ur boendelänkarna utan ny deploy.
export const revalidate = 3600

export const metadata = varBoMetadata('branas')

export default function Page() {
  return <VarBo slug="branas" />
}
