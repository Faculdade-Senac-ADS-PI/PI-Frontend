import type { ReactElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import { MemoryRouter, type InitialEntry } from "react-router-dom"
import { vi } from "vitest"

import { toUser } from "@/api/adapters"
import { authService, tokens } from "@/api/client"
import type { UsuarioApi } from "@/api/tipos"
import { AuthProvider } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"
import { resposta } from "./erros"

interface Opcoes {
  /** Rota inicial (ex.: "/dashboard"), ou { pathname, state } quando a página lê o state da navegação. */
  rota?: InitialEntry
  /** O App já traz o próprio AuthProvider; para renderizá-lo, use false. */
  comAuth?: boolean
}

/** Renderiza com tudo que as telas do site precisam: rotas, React Query, tema e login. */
export function renderizar(ui: ReactElement, { rota = "/", comAuth = true }: Opcoes = {}) {
  // Sem tentativas extras: um erro de API nos testes aparece na hora, sem esperar.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[rota]}>
          {comAuth ? <AuthProvider>{ui}</AuthProvider> : ui}
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>
  )
}

/**
 * Deixa o site como se a pessoa já estivesse logada (tokens e usuário salvos, perfil devolvido pela API).
 * Só funciona em arquivos que usam o mockDoClient.
 */
export function logarComo(usuario: UsuarioApi) {
  tokens.save({ access: "ACESSO", refresh: "REFRESH" })
  localStorage.setItem("chamaserv.user", JSON.stringify(toUser(usuario)))
  vi.mocked(authService.getMe).mockResolvedValue(resposta(usuario))
}
