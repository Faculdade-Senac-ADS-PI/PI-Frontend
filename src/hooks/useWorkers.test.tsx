import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useCategories, useStats, useWorker, useWorkers } from "./useWorkers"
import { categoryService, statsService, workerService } from "@/api/client"
import { erroHttp, resposta } from "@/test/erros"
import { profissionalApi } from "@/test/fixtures"

vi.mock("@/api/client", async (original) => {
  const real = await original<typeof import("@/api/client")>()
  return {
    ...real,
    workerService: { list: vi.fn(), getById: vi.fn() },
    categoryService: { list: vi.fn() },
    statsService: { get: vi.fn() },
  }
})

function usar<T>(hook: () => T) {
  // Sem tentativas automáticas: assim os erros dos testes aparecem na hora.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(hook, { wrapper })
}

describe("useWorkers", () => {
  it("converte a lista paginada para o formato das telas", async () => {
    vi.mocked(workerService.list).mockResolvedValue(
      resposta({
        count: 1,
        total_pages: 1,
        current_page: 1,
        next: null,
        previous: null,
        results: [profissionalApi({ id: "p-9", nome: "Marta" })],
      })
    )

    const { result } = usar(() => useWorkers())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
    expect(result.current.data?.[0]).toMatchObject({ id: "p-9", name: "Marta", price: 80 })
  })

  it("também aceita uma lista simples (sem paginação)", async () => {
    vi.mocked(workerService.list).mockResolvedValue(resposta([profissionalApi({ id: "p-1" }), profissionalApi({ id: "p-2" })]))

    const { result } = usar(() => useWorkers())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((w) => w.id)).toEqual(["p-1", "p-2"])
  })

  it("repassa os filtros para a API", async () => {
    vi.mocked(workerService.list).mockResolvedValue(resposta([]))

    const { result } = usar(() => useWorkers({ categoria: "pintura", nota_min: 4 }))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(workerService.list).toHaveBeenCalledWith({ categoria: "pintura", nota_min: 4 })
  })

  it("expõe o erro da API", async () => {
    vi.mocked(workerService.list).mockRejectedValue(erroHttp(500))

    const { result } = usar(() => useWorkers())

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe("useWorker", () => {
  it("busca o perfil completo pelo id", async () => {
    vi.mocked(workerService.getById).mockResolvedValue(resposta(profissionalApi({ id: "p-3", nome: "Paulo" })))

    const { result } = usar(() => useWorker("p-3"))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(workerService.getById).toHaveBeenCalledWith("p-3")
    expect(result.current.data?.name).toBe("Paulo")
  })

  it("não consulta a API sem id", () => {
    const { result } = usar(() => useWorker(undefined))
    expect(result.current.fetchStatus).toBe("idle")
    expect(workerService.getById).not.toHaveBeenCalled()
  })

  it("expõe o 404 de um profissional que não existe", async () => {
    vi.mocked(workerService.getById).mockRejectedValue(erroHttp(404))

    const { result } = usar(() => useWorker("nao-existe"))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(workerService.getById).toHaveBeenCalledTimes(1) // 404 não é repetido
  })
})

describe("useCategories", () => {
  it("converte as categorias", async () => {
    vi.mocked(categoryService.list).mockResolvedValue(
      resposta([
        { id: 1, slug: "eletrica", nome: "Elétrica", descricao: "d", icone: "zap", quantidade_servicos: 3, quantidade_profissionais: 2 },
      ])
    )

    const { result } = usar(() => useCategories())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([
      { id: "eletrica", apiId: 1, name: "Elétrica", icon: "zap", description: "d", count: 2 },
    ])
  })
})

describe("useStats", () => {
  it("devolve os números da plataforma", async () => {
    const numeros = { profissionais: 6, servicos: 11, contratacoes_concluidas: 1, avaliacoes: 1, nota_media: 4 }
    vi.mocked(statsService.get).mockResolvedValue(resposta(numeros))

    const { result } = usar(() => useStats())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(numeros)
  })
})
