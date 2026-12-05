import { screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "./App"
import { categoryService, contractService, servicoService, statsService, workerService } from "@/api/client"
import { resposta } from "@/test/erros"
import { usuarioApi } from "@/test/fixtures"
import { logarComo, renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

beforeEach(() => {
  // Respostas vazias servem para qualquer página que carregue dados ao abrir.
  vi.mocked(statsService.get).mockResolvedValue(
    resposta({ profissionais: 0, servicos: 0, contratacoes_concluidas: 0, avaliacoes: 0, nota_media: null })
  )
  vi.mocked(workerService.list).mockResolvedValue(resposta([]))
  vi.mocked(categoryService.list).mockResolvedValue(resposta([]))
  vi.mocked(contractService.list).mockResolvedValue(resposta([]))
  vi.mocked(servicoService.meus).mockResolvedValue(resposta([]))
})

function abrir(rota: string) {
  return renderizar(<App />, { rota, comAuth: false })
}

describe("rotas protegidas", () => {
  it("manda quem não está logado para o login", async () => {
    abrir("/dashboard")
    expect(await screen.findByRole("heading", { name: "Entrar" })).toBeInTheDocument()
  })

  it("protege também o perfil", async () => {
    abrir("/perfil")
    expect(await screen.findByRole("heading", { name: "Entrar" })).toBeInTheDocument()
  })

  it("mostra o painel para quem está logado", async () => {
    logarComo(usuarioApi({ first_name: "Maria" }))
    abrir("/dashboard")
    expect(await screen.findByRole("heading", { name: "Olá, Maria" })).toBeInTheDocument()
  })
})

describe("páginas públicas", () => {
  it("abre a busca sem login", async () => {
    abrir("/buscar")
    expect(await screen.findByRole("heading", { name: /Encontre o profissional/ })).toBeInTheDocument()
  })

  it("abre o cadastro e o login", async () => {
    abrir("/cadastro")
    expect(await screen.findByText("Criar conta gratuita")).toBeInTheDocument()
  })

  it("abre os termos de uso (carregados sob demanda)", async () => {
    abrir("/termos")
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument()
  })

  it("mostra a página 404 para rotas que não existem", async () => {
    abrir("/essa-rota-nao-existe")
    expect(await screen.findByText("Página não encontrada")).toBeInTheDocument()
  })
})

describe("menu do cabeçalho", () => {
  // O rodapé tem links fixos (como "Meu painel"), então estas verificações olham só o cabeçalho.
  const cabecalho = () => within(screen.getByRole("banner"))

  it("mostra entrar e cadastrar para visitantes", async () => {
    abrir("/buscar")
    expect(await cabecalho().findByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login")
    expect(cabecalho().getByRole("link", { name: "Cadastre-se" })).toHaveAttribute("href", "/cadastro")
    expect(cabecalho().queryByRole("link", { name: "Meu painel" })).not.toBeInTheDocument()
  })

  it("mostra o painel e o menu da conta para quem está logado", async () => {
    logarComo(usuarioApi())
    abrir("/buscar")
    expect(await cabecalho().findByRole("link", { name: "Meu painel" })).toHaveAttribute("href", "/dashboard")
    expect(cabecalho().getByRole("button", { name: "Abrir menu da conta" })).toBeInTheDocument()
    expect(cabecalho().queryByRole("link", { name: "Entrar" })).not.toBeInTheDocument()
    expect(cabecalho().queryByRole("link", { name: "Cadastre-se" })).not.toBeInTheDocument()
  })
})
