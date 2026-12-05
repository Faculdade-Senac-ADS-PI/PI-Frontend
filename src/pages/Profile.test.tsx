import { fireEvent, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import Profile from "./Profile"
import { authService } from "@/api/client"
import { erroHttp, resposta } from "@/test/erros"
import { usuarioApi } from "@/test/fixtures"
import { logarComo, renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

function abrir() {
  return renderizar(
    <Routes>
      <Route path="/perfil" element={<Profile />} />
      <Route path="/" element={<p>TELA INICIAL</p>} />
    </Routes>,
    { rota: "/perfil" }
  )
}

describe("Perfil", () => {
  it("pede login quando não há sessão", () => {
    abrir()
    expect(screen.getByRole("heading", { name: "Você precisa estar logado" })).toBeInTheDocument()
  })

  it("preenche o formulário com os dados da conta", async () => {
    logarComo(usuarioApi({ first_name: "Maria", last_name: "Souza", telefone: "85999990000", endereco: "Fortaleza, CE" }))
    abrir()

    expect(await screen.findByLabelText("Nome completo")).toHaveValue("Maria Souza")
    expect(screen.getByLabelText("E-mail")).toHaveValue("maria@email.com")
    expect(screen.getByLabelText("Cidade")).toHaveValue("Fortaleza, CE")
    expect(screen.getByLabelText("Profissão")).toHaveValue("Eletricista")
  })

  it("salva as alterações separando nome e sobrenome", async () => {
    logarComo(usuarioApi())
    vi.mocked(authService.updateMe).mockResolvedValue(resposta(usuarioApi({ first_name: "Ana", last_name: "Paula Lima" })))
    abrir()

    const nome = await screen.findByLabelText("Nome completo")
    await userEvent.clear(nome)
    await userEvent.type(nome, "Ana Paula Lima")
    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }))

    expect(await screen.findByText("Perfil salvo com sucesso.")).toBeInTheDocument()
    expect(authService.updateMe).toHaveBeenCalledWith(
      expect.objectContaining({ first_name: "Ana", last_name: "Paula Lima", profissao: "Eletricista", anos_experiencia: 10 })
    )
  })

  it("não envia profissão para quem é cliente", async () => {
    logarComo(usuarioApi({ tipo_usuario: "cliente", profissao: "", anos_experiencia: null }))
    vi.mocked(authService.updateMe).mockResolvedValue(resposta(usuarioApi({ tipo_usuario: "cliente" })))
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Salvar alterações" }))

    await screen.findByText("Perfil salvo com sucesso.")
    const enviado = vi.mocked(authService.updateMe).mock.calls[0][0]
    expect(enviado).not.toHaveProperty("profissao")
    expect(screen.queryByLabelText("Profissão")).not.toBeInTheDocument()
  })

  it("mostra o erro da API ao salvar", async () => {
    logarComo(usuarioApi())
    vi.mocked(authService.updateMe).mockRejectedValue(erroHttp(400, { mensagem: "Telefone invalido." }))
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Salvar alterações" }))

    expect(await screen.findByText("Telefone invalido.")).toBeInTheDocument()
    expect(screen.queryByText("Perfil salvo com sucesso.")).not.toBeInTheDocument()
  })

  it("pausa e reativa o recebimento de pedidos", async () => {
    logarComo(usuarioApi({ aceitando_pedidos: true }))
    vi.mocked(authService.updateMe).mockResolvedValue(resposta(usuarioApi({ aceitando_pedidos: false })))
    abrir()

    const chave = await screen.findByRole("switch")
    expect(chave).toBeChecked()
    await userEvent.click(chave)

    expect(screen.getByRole("switch")).not.toBeChecked()
    expect(authService.updateMe).toHaveBeenCalledWith({ aceitando_pedidos: false })
    expect(screen.getByText("Pausado")).toBeInTheDocument()
  })

  it("desfaz a chave quando a API falha", async () => {
    logarComo(usuarioApi({ aceitando_pedidos: true }))
    vi.mocked(authService.updateMe).mockRejectedValue(erroHttp(500))
    abrir()

    await userEvent.click(await screen.findByRole("switch"))

    await waitFor(() => expect(screen.getByRole("switch")).toBeChecked())
  })

  it("recusa foto maior que 5 MB sem chamar a API", async () => {
    logarComo(usuarioApi())
    const { container } = abrir()
    await screen.findByLabelText("Nome completo")
    const grande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.png", { type: "image/png" })

    fireEvent.change(container.querySelector("input[type=file]") as HTMLInputElement, { target: { files: [grande] } })

    expect(await screen.findByText("A foto deve ter no máximo 5 MB.")).toBeInTheDocument()
    expect(authService.uploadPhoto).not.toHaveBeenCalled()
  })

  it("envia a foto escolhida", async () => {
    logarComo(usuarioApi())
    vi.mocked(authService.uploadPhoto).mockResolvedValue(resposta(usuarioApi()))
    const { container } = abrir()
    await screen.findByLabelText("Nome completo")
    const foto = new File(["x"], "eu.png", { type: "image/png" })

    fireEvent.change(container.querySelector("input[type=file]") as HTMLInputElement, { target: { files: [foto] } })

    await waitFor(() => expect(authService.uploadPhoto).toHaveBeenCalledWith(foto))
  })

  it("exclui a conta depois de confirmar e volta para o início", async () => {
    logarComo(usuarioApi())
    vi.mocked(authService.deleteMe).mockResolvedValue(resposta(undefined))
    vi.spyOn(window, "confirm").mockReturnValue(true)
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Excluir minha conta" }))

    expect(await screen.findByText("TELA INICIAL")).toBeInTheDocument()
    expect(authService.deleteMe).toHaveBeenCalled()
    expect(localStorage.getItem("chamaserv.user")).toBeNull()
  })

  it("não exclui a conta se a pessoa desistir", async () => {
    logarComo(usuarioApi())
    vi.spyOn(window, "confirm").mockReturnValue(false)
    abrir()

    await userEvent.click(await screen.findByRole("button", { name: "Excluir minha conta" }))

    expect(authService.deleteMe).not.toHaveBeenCalled()
    expect(screen.queryByText("TELA INICIAL")).not.toBeInTheDocument()
  })
})
