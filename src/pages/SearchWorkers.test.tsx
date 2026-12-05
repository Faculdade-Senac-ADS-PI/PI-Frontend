import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import SearchWorkers from "./SearchWorkers"
import { categoryService, workerService } from "@/api/client"
import type { CategoriaApi } from "@/api/tipos"
import { erroHttp, resposta } from "@/test/erros"
import { profissionalApi } from "@/test/fixtures"
import { renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

const categorias: CategoriaApi[] = [
  { id: 1, slug: "eletrica", nome: "Elétrica", icone: "zap", descricao: "", quantidade_servicos: 2, quantidade_profissionais: 2 },
  { id: 2, slug: "encanamento", nome: "Encanamento", icone: "droplet", descricao: "", quantidade_servicos: 1, quantidade_profissionais: 1 },
]

const carlos = profissionalApi({ id: "p-1", nome: "Carlos Lima", cidade: "Fortaleza, CE", nota_media: 4.5, total_avaliacoes: 3, preco_minimo: "80.00" })
const bia = profissionalApi({
  id: "p-2",
  nome: "Bia Alves",
  profissao: "Encanadora",
  bio: "Vazamentos e desentupimentos.",
  cidade: "Recife, PE",
  categorias: [{ slug: "encanamento", nome: "Encanamento", icone: "droplet" }],
  nota_media: 4.9,
  total_avaliacoes: 10,
  preco_minimo: "50.00",
})
const dora = profissionalApi({ id: "p-3", nome: "Dora Reis", cidade: "Fortaleza, CE", nota_media: null, total_avaliacoes: 0, preco_minimo: "200.00" })

beforeEach(() => {
  vi.mocked(workerService.list).mockResolvedValue(resposta([carlos, bia, dora]))
  vi.mocked(categoryService.list).mockResolvedValue(resposta(categorias))
})

function abrir(rota = "/buscar") {
  return renderizar(
    <Routes>
      <Route path="/buscar" element={<SearchWorkers />} />
      <Route path="/buscar/categoria/:categoryId" element={<SearchWorkers />} />
    </Routes>,
    { rota }
  )
}

/** Ids dos profissionais na ordem em que aparecem na lista. */
function ordemDosCards() {
  return screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href") || "")
    .filter((href) => href.startsWith("/profissional/"))
    .map((href) => href.replace("/profissional/", ""))
}

async function carregar(rota?: string) {
  abrir(rota)
  await screen.findByRole("heading", { name: "Carlos Lima" }).catch(() => undefined)
}

describe("Busca de profissionais", () => {
  it("lista todos os profissionais do catálogo", async () => {
    await carregar()
    expect(await screen.findByText("profissionais encontrados")).toBeInTheDocument()
    expect(ordemDosCards()).toHaveLength(3)
  })

  it("ordena por relevância (mais avaliações primeiro) por padrão", async () => {
    await carregar()
    expect(ordemDosCards()).toEqual(["p-2", "p-1", "p-3"])
  })

  it("filtra pelo texto digitado (nome, profissão, cidade ou bio)", async () => {
    await carregar()
    await userEvent.type(screen.getByPlaceholderText("Serviço, nome ou cidade..."), "recife")

    expect(ordemDosCards()).toEqual(["p-2"])
    expect(screen.getByText("profissional encontrado")).toBeInTheDocument()
  })

  it("filtra pela cidade", async () => {
    await carregar()
    await userEvent.click(await screen.findByRole("button", { name: "Recife, PE" }))
    expect(ordemDosCards()).toEqual(["p-2"])

    await userEvent.click(screen.getByRole("button", { name: "Remover cidade" }))
    expect(ordemDosCards()).toHaveLength(3)
  })

  it("filtra pela avaliação mínima e esconde quem não tem nota", async () => {
    await carregar()
    await userEvent.click(await screen.findByRole("button", { name: "4,8 ou mais" }))
    expect(ordemDosCards()).toEqual(["p-2"])

    await userEvent.click(screen.getByRole("button", { name: "Qualquer nota" }))
    expect(ordemDosCards()).toHaveLength(3)
  })

  it("filtra pela categoria da rota", async () => {
    await carregar("/buscar/categoria/encanamento")
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Encontre um especialista em Encanamento")
    expect(ordemDosCards()).toEqual(["p-2"])
  })

  it("mostra a quantidade de profissionais em cada categoria", async () => {
    await carregar()
    const eletrica = (await screen.findByRole("link", { name: /^Elétrica2$/ })) as HTMLElement
    expect(within(eletrica).getByText("2")).toBeInTheDocument()
    expect(eletrica).toHaveAttribute("href", "/buscar/categoria/eletrica")
  })

  it("ordena pelo menor preço", async () => {
    await carregar()
    await userEvent.click(screen.getByRole("combobox"))
    await userEvent.click(await screen.findByRole("option", { name: "Menor preço" }))
    expect(ordemDosCards()).toEqual(["p-2", "p-1", "p-3"])
  })

  it("ordena pelo maior preço", async () => {
    await carregar()
    await userEvent.click(screen.getByRole("combobox"))
    await userEvent.click(await screen.findByRole("option", { name: "Maior preço" }))
    expect(ordemDosCards()).toEqual(["p-3", "p-1", "p-2"])
  })

  it("mostra o estado vazio e limpa os filtros", async () => {
    await carregar()
    await userEvent.type(screen.getByPlaceholderText("Serviço, nome ou cidade..."), "astronauta")
    expect(await screen.findByText("Nenhum profissional encontrado")).toBeInTheDocument()

    await userEvent.click(screen.getAllByRole("button", { name: "Limpar filtros" })[0])

    expect(screen.queryByText("Nenhum profissional encontrado")).not.toBeInTheDocument()
    expect(ordemDosCards()).toHaveLength(3)
  })

  it("mostra o erro da API e tenta de novo", async () => {
    vi.mocked(workerService.list).mockRejectedValueOnce(erroHttp(500, { mensagem: "Instável." }))
    abrir()
    expect(await screen.findByText("Não foi possível carregar os profissionais")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }))

    expect(await screen.findByRole("heading", { name: "Carlos Lima" })).toBeInTheDocument()
  })
})
