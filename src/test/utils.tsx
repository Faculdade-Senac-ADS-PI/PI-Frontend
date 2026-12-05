import type { ReactElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

import { AuthProvider } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"

interface Opcoes {
  /** Rota inicial (ex.: "/dashboard"). */
  rota?: string
}

/** Renderiza com tudo que as telas do site precisam: rotas, React Query, tema e login. */
export function renderizar(ui: ReactElement, { rota = "/" }: Opcoes = {}) {
  // Sem tentativas extras: um erro de API nos testes aparece na hora, sem esperar.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[rota]}>
          <AuthProvider>{ui}</AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
