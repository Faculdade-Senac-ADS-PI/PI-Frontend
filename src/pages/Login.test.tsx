import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import Login from "./Login"
import { authService, tokens } from "@/api/client"
import { erroHttp, resposta } from "@/test/erros"
import { usuarioApi } from "@/test/fixtures"
import { renderizar } from "@/test/utils"

vi.mock("@/api/client", async (original) => (await import("@/test/mockClient")).mockDoClient(await original()))

function telas() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<p>TELA DO PAINEL</p>} />
      <Route path="/perfil" element={<p>TELA DO PERFIL</p>} />
    </Routes>
  )
}

async function preencher(email: string, senha: string) {
  await userEvent.type(screen.getByLabelText("E-mail"), email)
  await userEvent.type(screen.getByLabelText("Senha"), senha)
}

describe("Login", () => {
  it("mostra o formulário de entrada", () => {
    renderizar(telas(), { rota: "/login" })
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeInTheDocument()
    expect(screen.getByLabelText("E-mail")).toBeInTheDocument()
    expect(screen.getByLabelText("Senha")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Entrar na conta/ })).toBeInTheDocument()
  })

  it("entra e vai para o painel", async () => {
    vi.mocked(authService.login).mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    vi.mocked(authService.getMe).mockResolvedValue(resposta(usuarioApi()))
    renderizar(telas(), { rota: "/login" })

    await preencher("maria@email.com", "Senha-Forte-2026")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))

    expect(await screen.findByText("TELA DO PAINEL")).toBeInTheDocument()
    expect(authService.login).toHaveBeenCalledWith("maria@email.com", "Senha-Forte-2026")
    expect(tokens.access).toBe("A")
  })

  it("volta para a página de onde a pessoa veio", async () => {
    vi.mocked(authService.login).mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    vi.mocked(authService.getMe).mockResolvedValue(resposta(usuarioApi()))
    renderizar(telas(), { rota: { pathname: "/login", state: { from: "/perfil" } } })

    await preencher("maria@email.com", "Senha-Forte-2026")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))

    expect(await screen.findByText("TELA DO PERFIL")).toBeInTheDocument()
  })

  it("mostra o erro quando o e-mail ou a senha estão errados", async () => {
    vi.mocked(authService.login).mockRejectedValue(erroHttp(401, { mensagem: "E-mail ou senha incorretos." }))
    renderizar(telas(), { rota: "/login" })

    await preencher("maria@email.com", "errada")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))

    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.")
    expect(screen.queryByText("TELA DO PAINEL")).not.toBeInTheDocument()
  })

  it("apaga o erro assim que a pessoa volta a digitar", async () => {
    vi.mocked(authService.login).mockRejectedValue(erroHttp(401))
    renderizar(telas(), { rota: "/login" })
    await preencher("maria@email.com", "errada")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))
    expect(await screen.findByRole("alert")).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText("Senha"), "1")

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("avisa quando o servidor não responde", async () => {
    vi.mocked(authService.login).mockRejectedValue(new Error("rede"))
    renderizar(telas(), { rota: "/login" })

    await preencher("maria@email.com", "Senha-Forte-2026")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível conectar ao servidor")
  })

  it("desabilita o botão enquanto entra", async () => {
    let concluir: (valor: ReturnType<typeof resposta>) => void = () => {}
    vi.mocked(authService.login).mockReturnValue(new Promise((resolve) => (concluir = resolve)) as never)
    vi.mocked(authService.getMe).mockResolvedValue(resposta(usuarioApi()))
    renderizar(telas(), { rota: "/login" })

    await preencher("maria@email.com", "Senha-Forte-2026")
    await userEvent.click(screen.getByRole("button", { name: /Entrar na conta/ }))

    expect(await screen.findByRole("button", { name: /Entrando/ })).toBeDisabled()

    concluir(resposta({ access: "A", refresh: "R" }))
    await waitFor(() => expect(screen.getByText("TELA DO PAINEL")).toBeInTheDocument())
  })
})
