import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Dashboard from "./Dashboard"
import { categoryService, contractService, servicoService } from "@/api/client"
import type { ServicoApi } from "@/api/tipos"
import { erroHttp, resposta } from "@/test/erros"
import { contratacaoApi, usuarioApi } from "@/test/fixtures"
import { logarComo, renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

const PEDIDO_COM_CONTATO = {
  cliente: { id: "u-cli", nome: "Ana", foto_perfil: null, telefone: "85988887777", email: "ana@email.com" },
}

function servicoApi(sobrescrever: Partial<ServicoApi> = {}): ServicoApi {
  return {
    id: "s-1",
    titulo: "Instalação de chuveiro",
    descricao: "Troca e instalação",
    categoria: "Elétrica",
    preco: "150.00",
    preco_formatado: "R$ 150,00",
    tipo_preco: "fixo",
    localizacao: "Fortaleza, CE",
    ativo: true,
    criado_em: "2026-12-01T10:00:00-03:00",
    autor: { id: "u-1", nome: "Maria Souza", tipo_usuario: "profissional", foto_perfil: null },
    ...sobrescrever,
  }
}

beforeEach(() => {
  vi.mocked(contractService.list).mockResolvedValue(resposta([]))
  vi.mocked(servicoService.meus).mockResolvedValue(resposta([]))
  vi.mocked(categoryService.list).mockResolvedValue(
    resposta([
      { id: 1, slug: "eletrica", nome: "Elétrica", descricao: "d", icone: "zap", quantidade_servicos: 0, quantidade_profissionais: 0 },
      { id: 2, slug: "pintura", nome: "Pintura", descricao: "d", icone: "paintbrush", quantidade_servicos: 0, quantidade_profissionais: 0 },
    ])
  )
  vi.mocked(contractService.acao).mockResolvedValue(resposta(contratacaoApi()))
})

function abrirComoProfissional() {
  logarComo(usuarioApi({ first_name: "Maria", tipo_usuario: "profissional" }))
  return renderizar(<Dashboard />, { rota: "/dashboard" })
}

function abrirComoCliente() {
  logarComo(usuarioApi({ first_name: "Ana", tipo_usuario: "cliente" }))
  return renderizar(<Dashboard />, { rota: "/dashboard" })
}

/** O cartão de estatística tem o título e o valor; devolve o valor mostrado para o título. */
function valorDoCartao(titulo: string) {
  // Alguns títulos (como "Concluídos") também são botões de filtro: o rótulo do cartão é um <p>.
  const rotulo = screen.getAllByText(titulo).find((elemento) => elemento.tagName === "P")
  return rotulo?.closest("div[class*='card']")?.querySelector("p.font-display")?.textContent
}

describe("painel do profissional", () => {
  it("cumprimenta pelo primeiro nome e identifica o tipo de painel", async () => {
    abrirComoProfissional()
    expect(await screen.findByRole("heading", { name: "Olá, Maria" })).toBeInTheDocument()
    expect(screen.getByText("Painel do profissional")).toBeInTheDocument()
  })

  it("mostra os pedidos recebidos e os números de cada situação", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([
        contratacaoApi({ id: "c-1", status: "pendente" }),
        contratacaoApi({ id: "c-2", status: "aceita", acoes: ["concluir", "cancelar"] }),
        contratacaoApi({
          id: "c-3",
          status: "concluida",
          acoes: [],
          avaliacao: { nota: 5, comentario: "Ótimo", criado_em: "2026-12-02T10:00:00-03:00" },
        }),
      ])
    )
    abrirComoProfissional()

    await screen.findByText("Pedidos novos")
    await waitFor(() => expect(valorDoCartao("Pedidos novos")).toBe("1"))
    expect(valorDoCartao("Em andamento")).toBe("1")
    expect(valorDoCartao("Concluídos")).toBe("1")
    expect(valorDoCartao("Avaliação média")).toBe("5,0")
  })

  it("mostra os dados do pedido: cliente, serviço, mensagem e situação", async () => {
    vi.mocked(contractService.list).mockResolvedValue(resposta([contratacaoApi()]))
    abrirComoProfissional()

    expect(await screen.findByText("Instalação de chuveiro")).toBeInTheDocument()
    expect(screen.getByText("Aguardando resposta")).toBeInTheDocument()
    expect(screen.getByText("Preciso trocar o chuveiro do banheiro.")).toBeInTheDocument()
    expect(screen.getByText(/Cliente: Ana/)).toBeInTheDocument()
    // Antes do aceite o contato do cliente não aparece
    expect(screen.queryByText("85988887777")).not.toBeInTheDocument()
  })

  it("mostra telefone e e-mail do cliente depois do aceite", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([contratacaoApi({ status: "aceita", acoes: ["concluir", "cancelar"], ...PEDIDO_COM_CONTATO })])
    )
    abrirComoProfissional()

    expect(await screen.findByRole("link", { name: /85988887777/ })).toHaveAttribute("href", "tel:85988887777")
    expect(screen.getByRole("link", { name: /ana@email.com/ })).toHaveAttribute("href", "mailto:ana@email.com")
  })

  it("aceita um pedido", async () => {
    vi.mocked(contractService.list).mockResolvedValue(resposta([contratacaoApi()]))
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }))

    await waitFor(() => expect(contractService.acao).toHaveBeenCalledWith("c-1", "aceitar", undefined))
  })

  it("só recusa depois de a pessoa confirmar", async () => {
    vi.mocked(contractService.list).mockResolvedValue(resposta([contratacaoApi()]))
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false)
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Recusar" }))
    expect(confirmar).toHaveBeenCalledWith("Tem certeza que deseja recusar este pedido?")
    expect(contractService.acao).not.toHaveBeenCalled()

    confirmar.mockReturnValue(true)
    await userEvent.click(screen.getByRole("button", { name: "Recusar" }))
    await waitFor(() => expect(contractService.acao).toHaveBeenCalledWith("c-1", "recusar", undefined))
  })

  it("conclui um pedido aceito", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([contratacaoApi({ status: "aceita", acoes: ["concluir", "cancelar"] })])
    )
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Marcar como concluído" }))

    await waitFor(() => expect(contractService.acao).toHaveBeenCalledWith("c-1", "concluir", undefined))
  })

  it("mostra o erro da API quando a ação falha", async () => {
    vi.mocked(contractService.list).mockResolvedValue(resposta([contratacaoApi()]))
    vi.mocked(contractService.acao).mockRejectedValue(
      erroHttp(400, { mensagem: "Erro de validacao", detalhes: { status: "Nao e possivel aceitar uma contratacao recusada." } })
    )
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Aceitar" }))

    expect(await screen.findByText("Nao e possivel aceitar uma contratacao recusada.")).toBeInTheDocument()
  })

  it("filtra os pedidos por situação", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([
        contratacaoApi({ id: "c-1", servico: { id: "s-1", titulo: "Serviço em aberto", categoria: "Elétrica", preco: 10, preco_formatado: "" } }),
        contratacaoApi({
          id: "c-2",
          status: "concluida",
          acoes: [],
          servico: { id: "s-2", titulo: "Serviço feito", categoria: "Elétrica", preco: 10, preco_formatado: "" },
        }),
      ])
    )
    abrirComoProfissional()

    expect(await screen.findByText("Serviço em aberto")).toBeInTheDocument()
    expect(screen.queryByText("Serviço feito")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Concluídos" }))
    expect(screen.getByText("Serviço feito")).toBeInTheDocument()
    expect(screen.queryByText("Serviço em aberto")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Todos" }))
    expect(screen.getByText("Serviço em aberto")).toBeInTheDocument()
    expect(screen.getByText("Serviço feito")).toBeInTheDocument()
  })

  it("avisa quando não há pedidos em aberto", async () => {
    abrirComoProfissional()
    expect(await screen.findByText("Nenhum pedido em aberto.")).toBeInTheDocument()
  })
})

describe("painel do contratante", () => {
  it("mostra o painel do contratante, sem a área de serviços", async () => {
    abrirComoCliente()
    expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument()
    expect(screen.getByText("Painel do contratante")).toBeInTheDocument()
    expect(screen.queryByText("Meus serviços")).not.toBeInTheDocument()
  })

  it("mostra a ação de cancelar para o cliente e o profissional como outra parte", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([contratacaoApi({ papel: "cliente", acoes: ["cancelar"] })])
    )
    abrirComoCliente()

    expect(await screen.findByText(/Profissional: Maria Souza/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancelar pedido" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Aceitar" })).not.toBeInTheDocument()
  })

  it("avalia um serviço concluído com nota e comentário", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([contratacaoApi({ papel: "cliente", status: "concluida", acoes: ["avaliar"] })])
    )
    abrirComoCliente()
    await userEvent.click(await screen.findByRole("button", { name: "Todos" }))

    await userEvent.click(await screen.findByRole("button", { name: "Avaliar" }))
    const enviar = screen.getByRole("button", { name: /Enviar avaliação/ })
    expect(enviar).toBeDisabled() // sem escolher a nota não dá para enviar

    await userEvent.click(screen.getByRole("radio", { name: "4 estrelas" }))
    expect(screen.getByRole("radio", { name: "4 estrelas" })).toHaveAttribute("aria-checked", "true")
    await userEvent.type(screen.getByPlaceholderText("Conte como foi (opcional)"), "Serviço rápido e limpo")
    await userEvent.click(enviar)

    await waitFor(() =>
      expect(contractService.acao).toHaveBeenCalledWith("c-1", "avaliar", { nota: 4, comentario: "Serviço rápido e limpo" })
    )
  })

  it("mostra a nota de um serviço já avaliado", async () => {
    vi.mocked(contractService.list).mockResolvedValue(
      resposta([
        contratacaoApi({
          papel: "cliente",
          status: "concluida",
          acoes: [],
          avaliacao: { nota: 5, comentario: "Perfeito", criado_em: "2026-12-02T10:00:00-03:00" },
        }),
      ])
    )
    abrirComoCliente()
    await userEvent.click(await screen.findByRole("button", { name: "Concluídos" }))

    expect(await screen.findByText(/Avaliado com nota 5/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Avaliar" })).not.toBeInTheDocument()
  })
})

describe("meus serviços (profissional)", () => {
  it("avisa quando ainda não há serviços publicados", async () => {
    abrirComoProfissional()
    expect(await screen.findByText(/Você ainda não publicou serviços/)).toBeInTheDocument()
  })

  it("lista os serviços com categoria, cidade e preço, e marca os ocultos", async () => {
    vi.mocked(servicoService.meus).mockResolvedValue(
      resposta([servicoApi(), servicoApi({ id: "s-2", titulo: "Pintura de sala", categoria: "Pintura", ativo: false })])
    )
    abrirComoProfissional()

    expect(await screen.findByText("Instalação de chuveiro")).toBeInTheDocument()
    expect(screen.getByText(/Elétrica · Fortaleza, CE · R\$\s*150/)).toBeInTheDocument()
    expect(screen.getByText("Pintura de sala")).toBeInTheDocument()
    expect(screen.getAllByText("Oculto")).toHaveLength(1)
  })

  it("publica um serviço com preço", async () => {
    vi.mocked(servicoService.create).mockResolvedValue(resposta({}))
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: /Novo serviço/ }))
    await userEvent.type(screen.getByLabelText("Título"), "  Instalação de ventilador  ")
    await userEvent.selectOptions(screen.getByLabelText("Categoria"), "Elétrica")
    await userEvent.clear(screen.getByLabelText("Cidade de atendimento"))
    await userEvent.type(screen.getByLabelText("Cidade de atendimento"), "Caucaia, CE")
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "90")
    await userEvent.type(screen.getByLabelText("Descrição"), "Instalo ventilador de teto.")
    await userEvent.click(screen.getByRole("button", { name: "Salvar serviço" }))

    await waitFor(() =>
      expect(servicoService.create).toHaveBeenCalledWith({
        titulo: "Instalação de ventilador",
        categoria: 1,
        descricao: "Instalo ventilador de teto.",
        tipo_preco: "fixo",
        preco: "90",
        localizacao: "Caucaia, CE",
        ativo: true,
      })
    )
  })

  it('envia o preço vazio quando o serviço é "a combinar"', async () => {
    vi.mocked(servicoService.create).mockResolvedValue(resposta({}))
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: /Novo serviço/ }))
    await userEvent.type(screen.getByLabelText("Título"), "Consultoria")
    await userEvent.selectOptions(screen.getByLabelText("Categoria"), "Pintura")
    await userEvent.selectOptions(screen.getByLabelText("Preço"), "A combinar")
    expect(screen.queryByLabelText("Valor (R$)")).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText("Descrição"), "Hora de consultoria.")
    await userEvent.click(screen.getByRole("button", { name: "Salvar serviço" }))

    await waitFor(() =>
      expect(servicoService.create).toHaveBeenCalledWith(
        expect.objectContaining({ tipo_preco: "a_combinar", preco: null, categoria: 2 })
      )
    )
  })

  it("preenche a cidade do formulário com a cidade do perfil", async () => {
    abrirComoProfissional()
    await userEvent.click(await screen.findByRole("button", { name: /Novo serviço/ }))
    expect(screen.getByLabelText("Cidade de atendimento")).toHaveValue("Fortaleza, CE")
  })

  it("cancelar fecha o formulário sem salvar", async () => {
    abrirComoProfissional()
    await userEvent.click(await screen.findByRole("button", { name: /Novo serviço/ }))
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }))

    expect(screen.queryByLabelText("Título")).not.toBeInTheDocument()
    expect(servicoService.create).not.toHaveBeenCalled()
  })

  it("edita um serviço existente (categoria e preço já preenchidos)", async () => {
    vi.mocked(servicoService.meus).mockResolvedValue(resposta([servicoApi()]))
    vi.mocked(servicoService.update).mockResolvedValue(resposta({}))
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Editar serviço" }))

    expect(screen.getByLabelText("Título")).toHaveValue("Instalação de chuveiro")
    expect(screen.getByLabelText("Categoria")).toHaveValue("1")
    expect(screen.getByLabelText("Valor (R$)")).toHaveValue(150)

    await userEvent.clear(screen.getByLabelText("Valor (R$)"))
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "180")
    await userEvent.click(screen.getByRole("button", { name: "Salvar serviço" }))

    await waitFor(() =>
      expect(servicoService.update).toHaveBeenCalledWith("s-1", expect.objectContaining({ preco: "180", categoria: 1 }))
    )
    expect(servicoService.create).not.toHaveBeenCalled()
  })

  it("remove um serviço só depois de a pessoa confirmar", async () => {
    vi.mocked(servicoService.meus).mockResolvedValue(resposta([servicoApi()]))
    vi.mocked(servicoService.remove).mockResolvedValue(resposta(undefined))
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false)
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Remover serviço" }))
    expect(servicoService.remove).not.toHaveBeenCalled()

    confirmar.mockReturnValue(true)
    await userEvent.click(screen.getByRole("button", { name: "Remover serviço" }))
    await waitFor(() => expect(servicoService.remove).toHaveBeenCalledWith("s-1"))
  })

  it("mostra o erro da API ao falhar a remoção", async () => {
    vi.mocked(servicoService.meus).mockResolvedValue(resposta([servicoApi()]))
    vi.mocked(servicoService.remove).mockRejectedValue(erroHttp(403, { mensagem: "Você não tem permissão para executar essa ação." }))
    vi.spyOn(window, "confirm").mockReturnValue(true)
    abrirComoProfissional()

    await userEvent.click(await screen.findByRole("button", { name: "Remover serviço" }))

    const alerta = await screen.findByText("Você não tem permissão para executar essa ação.")
    expect(within(alerta.closest("div") as HTMLElement).getByText(/permissão/)).toBeInTheDocument()
  })
})
