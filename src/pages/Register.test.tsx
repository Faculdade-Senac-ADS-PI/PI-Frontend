import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import Register from "./Register"
import { authService } from "@/api/client"
import { erroHttp, resposta } from "@/test/erros"
import { usuarioApi } from "@/test/fixtures"
import { renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

function telas() {
  return (
    <Routes>
      <Route path="/cadastro" element={<Register />} />
      <Route path="/dashboard" element={<p>TELA DO PAINEL</p>} />
    </Routes>
  )
}

async function preencher({ nome = "Ana Paula Lima", email = "ana@email.com", senha = "Senha-Forte-2026" } = {}) {
  await userEvent.type(screen.getByLabelText("Nome completo"), nome)
  await userEvent.type(screen.getByLabelText("E-mail"), email)
  await userEvent.type(screen.getByLabelText("Senha"), senha)
}

function liberarCadastroELogin() {
  vi.mocked(authService.register).mockResolvedValue(resposta(usuarioApi()))
  vi.mocked(authService.login).mockResolvedValue(resposta({ access: "A", refresh: "R" }))
  vi.mocked(authService.getMe).mockResolvedValue(resposta(usuarioApi()))
}

describe("Cadastro", () => {
  it("oferece os dois jeitos de usar a plataforma", () => {
    renderizar(telas(), { rota: "/cadastro" })
    expect(screen.getByText("Quero contratar")).toBeInTheDocument()
    expect(screen.getByText("Sou profissional")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Quero contratar/ })).toBeChecked()
  })

  it("cadastra um contratante, entra e vai para o painel", async () => {
    liberarCadastroELogin()
    renderizar(telas(), { rota: "/cadastro" })

    await preencher()
    await userEvent.click(screen.getByRole("button", { name: /Criar minha conta/ }))

    expect(await screen.findByText("TELA DO PAINEL")).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        first_name: "Ana",
        last_name: "Paula Lima",
        email: "ana@email.com",
        tipo_usuario: "cliente",
        password: "Senha-Forte-2026",
        password2: "Senha-Forte-2026",
      })
    )
  })

  it("cadastra um profissional quando essa opção é escolhida", async () => {
    liberarCadastroELogin()
    renderizar(telas(), { rota: "/cadastro" })

    await userEvent.click(screen.getByText("Sou profissional"))
    expect(screen.getByRole("radio", { name: /Sou profissional/ })).toBeChecked()
    await preencher()
    await userEvent.click(screen.getByRole("button", { name: /Criar minha conta/ }))

    expect(await screen.findByText("TELA DO PAINEL")).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith(expect.objectContaining({ tipo_usuario: "profissional" }))
  })

  it("mostra o erro da API (por exemplo, e-mail já usado) e não sai da página", async () => {
    vi.mocked(authService.register).mockRejectedValue(
      erroHttp(400, { mensagem: "Erro de validacao", detalhes: { email: ["Este email ja esta em uso."] } })
    )
    renderizar(telas(), { rota: "/cadastro" })

    await preencher()
    await userEvent.click(screen.getByRole("button", { name: /Criar minha conta/ }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Este email ja esta em uso.")
    expect(authService.login).not.toHaveBeenCalled()
    expect(screen.queryByText("TELA DO PAINEL")).not.toBeInTheDocument()
  })

  it("apaga o erro quando a pessoa corrige o campo", async () => {
    vi.mocked(authService.register).mockRejectedValue(erroHttp(400, { mensagem: "Algo errado." }))
    renderizar(telas(), { rota: "/cadastro" })
    await preencher()
    await userEvent.click(screen.getByRole("button", { name: /Criar minha conta/ }))
    expect(await screen.findByRole("alert")).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText("E-mail"), "x")

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("tem links para os termos e a política de privacidade", () => {
    renderizar(telas(), { rota: "/cadastro" })
    expect(screen.getByRole("link", { name: "Termos de uso" })).toHaveAttribute("href", "/termos")
    expect(screen.getByRole("link", { name: "Política de privacidade" })).toHaveAttribute("href", "/privacidade")
  })
})
