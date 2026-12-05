import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, expect, it } from "vitest"

import { CategoryCard } from "./CategoryCard"
import type { Category } from "@/api/adapters"

const categoria: Category = {
  id: "eletrica",
  apiId: 1,
  name: "Elétrica",
  icon: "zap",
  description: "Instalações e reparos elétricos",
  count: 0,
}

function mostrar(props: { count?: number | null; category?: Category } = {}) {
  return render(
    <MemoryRouter>
      <CategoryCard category={props.category ?? categoria} count={props.count} />
    </MemoryRouter>
  )
}

describe("CategoryCard", () => {
  it("mostra o nome e a descrição e leva para a busca da categoria", () => {
    mostrar()
    expect(screen.getByRole("heading", { name: "Elétrica" })).toBeInTheDocument()
    expect(screen.getByText("Instalações e reparos elétricos")).toBeInTheDocument()
    expect(screen.getByRole("link")).toHaveAttribute("href", "/buscar/categoria/eletrica")
  })

  it("mostra a quantidade de profissionais no singular e no plural", () => {
    const { unmount } = mostrar({ count: 1 })
    expect(screen.getByText("1 profissional")).toBeInTheDocument()
    unmount()
    mostrar({ count: 5 })
    expect(screen.getByText("5 profissionais")).toBeInTheDocument()
  })

  it("mostra zero profissionais (e não esconde)", () => {
    mostrar({ count: 0 })
    expect(screen.getByText("0 profissionais")).toBeInTheDocument()
  })

  it("não mostra a quantidade quando ela não é informada", () => {
    mostrar({ count: null })
    expect(screen.queryByText(/profissiona/)).not.toBeInTheDocument()
  })

  it("aceita um ícone desconhecido sem quebrar", () => {
    mostrar({ category: { ...categoria, icon: "icone-que-nao-existe" } })
    expect(screen.getByRole("heading", { name: "Elétrica" })).toBeInTheDocument()
  })
})
