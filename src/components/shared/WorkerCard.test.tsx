import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, expect, it } from "vitest"

import { WorkerCard } from "./WorkerCard"
import { toWorker, type Worker } from "@/api/adapters"
import { profissionalApi } from "@/test/fixtures"

function mostrar(sobrescrever: Partial<Worker> = {}) {
  const worker: Worker = { ...toWorker(profissionalApi()), ...sobrescrever }
  return render(
    <MemoryRouter>
      <WorkerCard worker={worker} />
    </MemoryRouter>
  )
}

describe("WorkerCard", () => {
  it("mostra nome, profissão, cidade, descrição e categorias", () => {
    mostrar()
    expect(screen.getByRole("heading", { name: "Carlos Lima" })).toBeInTheDocument()
    expect(screen.getByText("Eletricista")).toBeInTheDocument()
    expect(screen.getByText("Fortaleza, CE")).toBeInTheDocument()
    expect(screen.getByText("Instalações e reparos elétricos.")).toBeInTheDocument()
    expect(screen.getByText("Elétrica")).toBeInTheDocument()
  })

  it("leva para o perfil do profissional", () => {
    mostrar()
    expect(screen.getByRole("link")).toHaveAttribute("href", "/profissional/p-1")
  })

  it("mostra o preço mínimo e a nota com vírgula", () => {
    mostrar()
    expect(screen.getByText("A partir de")).toBeInTheDocument()
    expect(screen.getByText(/R\$\s*80/)).toBeInTheDocument()
    expect(screen.getByText("4,5")).toBeInTheDocument()
    expect(screen.getByText("(3)")).toBeInTheDocument()
  })

  it('mostra "A combinar" quando não há preço', () => {
    mostrar({ price: null })
    expect(screen.getByText("A combinar")).toBeInTheDocument()
  })

  it('mostra "Novo na plataforma" quando ainda não há avaliações', () => {
    mostrar({ reviewsCount: 0, rating: null })
    expect(screen.getByText("Novo na plataforma")).toBeInTheDocument()
    expect(screen.queryByText("(0)")).not.toBeInTheDocument()
  })

  it("destaca quem já concluiu serviços pela plataforma", () => {
    mostrar({ completedCount: 5 })
    expect(screen.getByTitle("5 serviço(s) concluído(s) pela plataforma")).toBeInTheDocument()
  })

  it("não destaca quem ainda não concluiu nenhum serviço", () => {
    mostrar({ completedCount: 0 })
    expect(screen.queryByTitle(/concluído/)).not.toBeInTheDocument()
  })

  it("mostra os anos de experiência no singular e no plural", () => {
    const { unmount } = mostrar({ yearsExperience: 1 })
    expect(screen.getByText("1 ano de experiência")).toBeInTheDocument()
    unmount()
    mostrar({ yearsExperience: 12 })
    expect(screen.getByText("12 anos de experiência")).toBeInTheDocument()
  })

  it("sem anos de experiência, informa se aceita pedidos", () => {
    const { unmount } = mostrar({ yearsExperience: null, acceptingRequests: true })
    expect(screen.getByText("Aceitando novos pedidos")).toBeInTheDocument()
    unmount()
    mostrar({ yearsExperience: null, acceptingRequests: false })
    expect(screen.getByText("Agenda pausada")).toBeInTheDocument()
  })

  it("usa a inicial do nome quando não há foto", () => {
    mostrar({ photo: null })
    expect(screen.getByText("C")).toBeInTheDocument()
  })
})
