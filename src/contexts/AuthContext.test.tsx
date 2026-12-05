import type { ReactNode } from "react"
import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { AuthProvider, useAuth } from "./AuthContext"
import { aoExpirarSessao, authService, tokens } from "@/api/client"
import { erroHttp, resposta } from "@/test/erros"
import { usuarioApi } from "@/test/fixtures"

// Só os serviços HTTP são trocados; tokens, conversões e mensagens de erro continuam reais.
vi.mock("@/api/client", async (original) => {
  const real = await original<typeof import("@/api/client")>()
  return {
    ...real,
    aoExpirarSessao: vi.fn(() => () => {}),
    authService: {
      login: vi.fn(),
      register: vi.fn(),
      getMe: vi.fn(),
      updateMe: vi.fn(),
      uploadPhoto: vi.fn(),
      changePassword: vi.fn(),
      deleteMe: vi.fn(),
    },
  }
})

const servicos = vi.mocked(authService)

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>

function usarAuth() {
  return renderHook(() => useAuth(), { wrapper })
}

beforeEach(() => {
  servicos.getMe.mockResolvedValue(resposta(usuarioApi()))
})

describe("sessão ao abrir o site", () => {
  it("começa sem usuário quando não há login salvo", () => {
    const { result } = usarAuth()
    expect(result.current.user).toBeNull()
    expect(servicos.getMe).not.toHaveBeenCalled()
  })

  it("restaura o usuário salvo e atualiza o perfil pela API", async () => {
    tokens.save({ access: "A", refresh: "R" })
    localStorage.setItem("chamaserv.user", JSON.stringify({ id: "u-1", name: "Nome antigo" }))
    servicos.getMe.mockResolvedValue(resposta(usuarioApi({ first_name: "Nome", last_name: "Novo" })))

    const { result } = usarAuth()
    expect(result.current.user?.name).toBe("Nome antigo") // aparece na hora, sem esperar a rede

    await waitFor(() => expect(result.current.user?.name).toBe("Nome Novo"))
  })

  it("ignora o usuário salvo quando não há token", () => {
    localStorage.setItem("chamaserv.user", JSON.stringify({ id: "u-1", name: "Fantasma" }))
    const { result } = usarAuth()
    expect(result.current.user).toBeNull()
  })

  it("encerra a sessão quando a API responde 401 ao restaurar", async () => {
    tokens.save({ access: "A", refresh: "R" })
    localStorage.setItem("chamaserv.user", JSON.stringify({ id: "u-1", name: "Maria" }))
    servicos.getMe.mockRejectedValue(erroHttp(401))

    const { result } = usarAuth()

    await waitFor(() => expect(result.current.user).toBeNull())
    expect(tokens.access).toBeNull()
    expect(localStorage.getItem("chamaserv.user")).toBeNull()
  })

  it("sai da conta quando a sessão expira (refresh inválido)", async () => {
    let aoExpirar: () => void = () => {}
    vi.mocked(aoExpirarSessao).mockImplementation((callback) => {
      aoExpirar = callback
      return () => {}
    })
    tokens.save({ access: "A", refresh: "R" })
    localStorage.setItem("chamaserv.user", JSON.stringify({ id: "u-1", name: "Maria" }))

    const { result } = usarAuth()
    await waitFor(() => expect(result.current.user).not.toBeNull())

    act(() => aoExpirar())

    expect(result.current.user).toBeNull()
    expect(tokens.access).toBeNull()
  })
})

describe("login", () => {
  it("entra, guarda os tokens e carrega o perfil", async () => {
    servicos.login.mockResolvedValue(resposta({ access: "ACESSO", refresh: "REFRESH" }))
    const { result } = usarAuth()

    let retorno
    await act(async () => {
      retorno = await result.current.login("  maria@email.com  ", "Senha-Forte-2026")
    })

    expect(retorno).toEqual({ success: true })
    expect(servicos.login).toHaveBeenCalledWith("maria@email.com", "Senha-Forte-2026") // e-mail sem espaços
    expect(tokens.access).toBe("ACESSO")
    expect(tokens.refresh).toBe("REFRESH")
    expect(result.current.user?.email).toBe("maria@email.com")
    expect(JSON.parse(localStorage.getItem("chamaserv.user") as string).id).toBe("u-1")
    expect(result.current.loading).toBe(false)
  })

  it("mostra uma mensagem fixa quando o login é recusado (401)", async () => {
    servicos.login.mockRejectedValue(erroHttp(401, { mensagem: "qualquer coisa do servidor" }))
    const { result } = usarAuth()

    let retorno
    await act(async () => {
      retorno = await result.current.login("maria@email.com", "errada")
    })

    expect(retorno).toEqual({ success: false, message: "E-mail ou senha incorretos." })
    expect(result.current.user).toBeNull()
    expect(tokens.access).toBeNull()
  })

  it("usa a mensagem da API para os outros erros", async () => {
    servicos.login.mockRejectedValue(erroHttp(429, {}))
    const { result } = usarAuth()

    let retorno: { success: boolean; message?: string } | undefined
    await act(async () => {
      retorno = await result.current.login("maria@email.com", "x")
    })

    expect(retorno?.success).toBe(false)
    expect(retorno?.message).toBe("Muitas tentativas seguidas. Aguarde um pouco e tente novamente.")
  })

  it("limpa os tokens se o perfil não puder ser carregado depois do login", async () => {
    servicos.login.mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    servicos.getMe.mockRejectedValue(erroHttp(500, { mensagem: "Erro no servidor." }))
    const { result } = usarAuth()

    let retorno: { success: boolean; message?: string } | undefined
    await act(async () => {
      retorno = await result.current.login("maria@email.com", "Senha-Forte-2026")
    })

    expect(retorno).toEqual({ success: false, message: "Erro no servidor." })
    expect(tokens.access).toBeNull()
    expect(result.current.user).toBeNull()
  })
})

describe("cadastro", () => {
  const dados = {
    name: "Ana Paula Lima",
    email: " ana@email.com ",
    password: "Senha-Forte-2026",
    userType: "worker" as const,
    city: "Fortaleza, CE",
    phone: "85999990000",
  }

  it("envia os dados no formato da API e já faz o login", async () => {
    servicos.register.mockResolvedValue(resposta(usuarioApi()))
    servicos.login.mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    const { result } = usarAuth()

    let retorno
    await act(async () => {
      retorno = await result.current.register(dados)
    })

    expect(servicos.register).toHaveBeenCalledWith({
      first_name: "Ana",
      last_name: "Paula Lima",
      email: "ana@email.com",
      password: "Senha-Forte-2026",
      password2: "Senha-Forte-2026",
      tipo_usuario: "profissional",
      endereco: "Fortaleza, CE",
      telefone: "85999990000",
    })
    expect(servicos.login).toHaveBeenCalledWith("ana@email.com", "Senha-Forte-2026")
    expect(retorno).toEqual({ success: true })
    expect(result.current.user).not.toBeNull()
  })

  it("cadastra contratante como cliente, com cidade e telefone vazios", async () => {
    servicos.register.mockResolvedValue(resposta(usuarioApi()))
    servicos.login.mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    const { result } = usarAuth()

    await act(async () => {
      await result.current.register({ name: "Bia", email: "bia@email.com", password: "Senha-Forte-2026", userType: "client" })
    })

    expect(servicos.register).toHaveBeenCalledWith(
      expect.objectContaining({ tipo_usuario: "cliente", endereco: "", telefone: "" })
    )
  })

  it("devolve a mensagem da API e não tenta entrar quando o cadastro falha", async () => {
    servicos.register.mockRejectedValue(
      erroHttp(400, { mensagem: "Erro de validacao", detalhes: { email: ["Este email ja esta em uso."] } })
    )
    const { result } = usarAuth()

    let retorno
    await act(async () => {
      retorno = await result.current.register(dados)
    })

    expect(retorno).toEqual({ success: false, message: "Este email ja esta em uso." })
    expect(servicos.login).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
  })
})

describe("conta", () => {
  async function logado() {
    servicos.login.mockResolvedValue(resposta({ access: "A", refresh: "R" }))
    const hook = usarAuth()
    await act(async () => {
      await hook.result.current.login("maria@email.com", "Senha-Forte-2026")
    })
    return hook
  }

  it("sair apaga tokens e usuário", async () => {
    const { result } = await logado()
    act(() => result.current.logout())
    expect(result.current.user).toBeNull()
    expect(tokens.access).toBeNull()
    expect(tokens.refresh).toBeNull()
    expect(localStorage.getItem("chamaserv.user")).toBeNull()
  })

  it("atualizar o perfil troca o usuário pelos dados devolvidos", async () => {
    const { result } = await logado()
    servicos.updateMe.mockResolvedValue(resposta(usuarioApi({ telefone: "85911112222" })))

    let atualizado
    await act(async () => {
      atualizado = await result.current.updateProfile({ telefone: "85911112222" })
    })

    expect(servicos.updateMe).toHaveBeenCalledWith({ telefone: "85911112222" })
    expect(atualizado).toMatchObject({ phone: "85911112222" })
    expect(result.current.user?.phone).toBe("85911112222")
  })

  it("enviar a foto atualiza a URL da foto do usuário", async () => {
    const { result } = await logado()
    servicos.uploadPhoto.mockResolvedValue(resposta(usuarioApi({ foto_perfil: "http://api/media/perfis/a.png" })))
    const arquivo = new File(["x"], "a.png", { type: "image/png" })

    await act(async () => {
      await result.current.uploadPhoto(arquivo)
    })

    expect(servicos.uploadPhoto).toHaveBeenCalledWith(arquivo)
    expect(result.current.user?.photoUrl).toBe("http://api/media/perfis/a.png")
  })

  it("excluir a conta chama a API e sai", async () => {
    const { result } = await logado()
    servicos.deleteMe.mockResolvedValue(resposta(undefined))

    await act(async () => {
      await result.current.deleteAccount()
    })

    expect(servicos.deleteMe).toHaveBeenCalledTimes(1)
    expect(result.current.user).toBeNull()
    expect(tokens.access).toBeNull()
  })
})

describe("useAuth", () => {
  it("avisa quando usado fora do AuthProvider", () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => renderHook(() => useAuth())).toThrow("useAuth deve ser usado dentro de AuthProvider")
    erro.mockRestore()
  })
})
