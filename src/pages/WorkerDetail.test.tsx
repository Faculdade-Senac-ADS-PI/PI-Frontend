import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import WorkerDetail from "./WorkerDetail"
import { contractService, workerService } from "@/api/client"
import type { ProfissionalApi } from "@/api/tipos"
import { contratacaoApi, profissionalApi, usuarioApi } from "@/test/fixtures"
import { erroHttp, resposta } from "@/test/erros"
import { logarComo, renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

function profissionalCompleto(sobrescrever: Partial<ProfissionalApi> = {}) {
  return profissionalApi({
    servicos: [
      {
        id: "s-1",
        titulo: "Instalação de chuveiro",
        descricao: "Troca e instalação completa.",
        categoria: { slug: "eletrica", nome: "Elétrica" },
        preco: "150.00",
        preco_formatado: "R$ 150,00",
        tipo_preco: "fixo",
        localizacao: "Fortaleza",
      },
      {
        id: "s-2",
        titulo: "Troca de tomadas",
        descricao: "Substituição de tomadas antigas.",
        categoria: { slug: "eletrica", nome: "Elétrica" },
        preco: "80.00",
        preco_formatado: "R$ 80,00",
        tipo_preco: "fixo",
        localizacao: "",
      },
    ],
    avaliacoes: [
      {
        id: 1,
        nota: 5,
        comentario: "Serviço impecável, muito educado.",
        criado_em: "2026-11-20T10:00:00-03:00",
        cliente: { nome: "Joana Dias", foto_perfil: null },
        servico: "Instalação de chuveiro",
      },
    ],
    distribuicao_notas: { "5": 2, "4": 1 },
    ...sobrescrever,
  })
}

beforeEach(() => {
  vi.mocked(workerService.getById).mockResolvedValue(resposta(profissionalCompleto()))
})

function abrir() {
  return renderizar(
    <Routes>
      <Route path="/profissional/:id" element={<WorkerDetail />} />
      <Route path="/login" element={<p>TELA DE LOGIN</p>} />
    </Routes>,
    { rota: "/profissional/p-1" }
  )
}

describe("Perfil público do profissional", () => {
  it("mostra os dados, os serviços e as avaliações", async () => {
    abrir()

    expect(await screen.findByRole("heading", { level: 1, name: "Carlos Lima" })).toBeInTheDocument()
    expect(workerService.getById).toHaveBeenCalledWith("p-1")
    expect(screen.getByText("Fortaleza, CE")).toBeInTheDocument()
    expect(screen.getByText("12 anos de experiência")).toBeInTheDocument()
    expect(screen.getByText("5 serviços concluídos")).toBeInTheDocument()
    expect(screen.getByText("Aceitando novos pedidos")).toBeInTheDocument()
    expect(screen.getByText("Instalações e reparos elétricos.")).toBeInTheDocument()
    expect(screen.getByText("Troca de tomadas")).toBeInTheDocument()
    expect(screen.getByText("Joana Dias")).toBeInTheDocument()
    expect(screen.getByText("Serviço impecável, muito educado.")).toBeInTheDocument()
  })

  it("explica quando ainda não há avaliações", async () => {
    vi.mocked(workerService.getById).mockResolvedValue(
      resposta(profissionalCompleto({ nota_media: null, total_avaliacoes: 0, avaliacoes: [], distribuicao_notas: {} }))
    )
    abrir()

    expect(await screen.findByText(/Carlos ainda não recebeu avaliações/)).toBeInTheDocument()
    expect(screen.getAllByText("Ainda sem avaliações").length).toBeGreaterThan(0)
  })

  it("mostra a página de não encontrado quando o perfil não existe", async () => {
    vi.mocked(workerService.getById).mockRejectedValue(erroHttp(404, { mensagem: "Nao encontrado." }))
    abrir()

    expect(await screen.findByRole("heading", { name: "Profissional não encontrado" })).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: /Voltar para a busca/ })[0]).toHaveAttribute("href", "/buscar")
  })

  it("oferece tentar de novo quando a API falha", async () => {
    vi.mocked(workerService.getById).mockRejectedValue(erroHttp(500, { mensagem: "Servidor fora do ar." }))
    abrir()

    expect(await screen.findByRole("button", { name: "Tentar novamente" }, { timeout: 8000 })).toBeInTheDocument()
  })

  it("copia o link ao compartilhar quando o navegador não tem compartilhamento nativo", async () => {
    const gravar = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText: gravar }, configurable: true })
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Compartilhar" }))

    expect(gravar).toHaveBeenCalledWith(window.location.href)
    expect(await screen.findByRole("button", { name: "Link copiado" })).toBeInTheDocument()
  })
})

describe("Pedido de orçamento", () => {
  it("convida o visitante a entrar, guardando a página de origem", async () => {
    abrir()

    const link = await screen.findByRole("link", { name: /Entre para contratar/ })
    expect(link).toHaveAttribute("href", "/login")

    await userEvent.click(link)
    expect(await screen.findByText("TELA DE LOGIN")).toBeInTheDocument()
  })

  it("avisa o dono do perfil que o pedido não se aplica", async () => {
    logarComo(usuarioApi({ id: "p-1" }))
    abrir()

    expect(await screen.findByText(/Este é o seu perfil público/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Solicitar orçamento" })).not.toBeInTheDocument()
  })

  it("não deixa pedir a quem pausou o recebimento de pedidos", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    vi.mocked(workerService.getById).mockResolvedValue(resposta(profissionalCompleto({ aceitando_pedidos: false })))
    abrir()

    expect(await screen.findByText(/Carlos pausou o recebimento de novos pedidos/)).toBeInTheDocument()
    expect(screen.getByText("Agenda pausada")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Solicitar orçamento" })).not.toBeInTheDocument()
  })

  it("só habilita o envio com mensagem de pelo menos 10 caracteres", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    abrir()
    const botao = await screen.findByRole("button", { name: "Solicitar orçamento" })
    expect(botao).toBeDisabled()

    await userEvent.type(screen.getByLabelText("O que você precisa?"), "curto")
    expect(botao).toBeDisabled()

    await userEvent.type(screen.getByLabelText("O que você precisa?"), " mas agora vai")
    expect(botao).toBeEnabled()
  })

  it("envia o pedido do primeiro serviço e mostra a confirmação", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    vi.mocked(contractService.create).mockResolvedValue(resposta(contratacaoApi()))
    abrir()

    await userEvent.type(await screen.findByLabelText("O que você precisa?"), "Preciso trocar o chuveiro do banheiro.")
    await userEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }))

    expect(await screen.findByText("Pedido enviado")).toBeInTheDocument()
    expect(contractService.create).toHaveBeenCalledWith({
      servico: "s-1",
      mensagem: "Preciso trocar o chuveiro do banheiro.",
    })
    expect(screen.getByRole("link", { name: "Acompanhar no painel" })).toHaveAttribute("href", "/dashboard")
  })

  it("pede o serviço escolhido na lista", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    vi.mocked(contractService.create).mockResolvedValue(resposta(contratacaoApi()))
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Pedir este serviço" }))
    expect(screen.getByLabelText("Serviço")).toHaveValue("s-2")

    await userEvent.type(screen.getByLabelText("O que você precisa?"), "Trocar três tomadas da sala.")
    await userEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }))

    await screen.findByText("Pedido enviado")
    expect(contractService.create).toHaveBeenCalledWith({ servico: "s-2", mensagem: "Trocar três tomadas da sala." })
  })

  it("mostra o erro da API e mantém o que foi escrito", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    vi.mocked(contractService.create).mockRejectedValue(
      erroHttp(400, { mensagem: "Voce ja tem um pedido em aberto para este servico." })
    )
    abrir()

    await userEvent.type(await screen.findByLabelText("O que você precisa?"), "Preciso trocar o chuveiro.")
    await userEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }))

    expect(await screen.findByText("Voce ja tem um pedido em aberto para este servico.")).toBeInTheDocument()
    expect(screen.getByLabelText("O que você precisa?")).toHaveValue("Preciso trocar o chuveiro.")
  })

  it("permite fazer um novo pedido depois do envio", async () => {
    logarComo(usuarioApi({ id: "u-cli", tipo_usuario: "cliente" }))
    vi.mocked(contractService.create).mockResolvedValue(resposta(contratacaoApi()))
    abrir()
    await userEvent.type(await screen.findByLabelText("O que você precisa?"), "Preciso trocar o chuveiro.")
    await userEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }))
    await screen.findByText("Pedido enviado")

    await userEvent.click(screen.getByRole("button", { name: "Novo pedido" }))

    expect(screen.getByLabelText("O que você precisa?")).toHaveValue("")
  })
})
