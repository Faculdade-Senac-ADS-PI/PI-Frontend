import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { aoExpirarSessao, api, itens, mensagemDeErro, tokens } from "./client"

/** Monta um erro de requisição como o axios devolve (com resposta e corpo). */
function erroHttp(status: number, data?: unknown) {
  return new AxiosError(
    "falhou",
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    { status, data, statusText: "", headers: {}, config: {} as InternalAxiosRequestConfig } as AxiosResponse
  )
}

describe("mensagemDeErro", () => {
  it("avisa quando não foi possível conectar", () => {
    expect(mensagemDeErro(new AxiosError("Network Error", "ERR_NETWORK"))).toBe(
      "Não foi possível conectar ao servidor. Verifique sua conexão."
    )
  })

  it("avisa quando o servidor demorou demais", () => {
    expect(mensagemDeErro(new AxiosError("timeout", "ECONNABORTED"))).toBe(
      "O servidor demorou para responder. Tente de novo em alguns segundos."
    )
  })

  it("trata erros que não são de requisição como falha de conexão", () => {
    expect(mensagemDeErro(new Error("bug"))).toBe("Não foi possível conectar ao servidor. Verifique sua conexão.")
    expect(mensagemDeErro(undefined)).toBe("Não foi possível conectar ao servidor. Verifique sua conexão.")
  })

  it("explica o limite de requisições (429)", () => {
    expect(mensagemDeErro(erroHttp(429, { erro: true }))).toBe(
      "Muitas tentativas seguidas. Aguarde um pouco e tente novamente."
    )
  })

  it("mostra o primeiro erro de campo dos detalhes", () => {
    const erro = erroHttp(400, {
      erro: true,
      status_code: 400,
      mensagem: "Erro de validacao",
      detalhes: { email: ["Este email ja esta em uso."], password: ["Senha fraca."] },
    })
    expect(mensagemDeErro(erro)).toBe("Este email ja esta em uso.")
  })

  it("aceita detalhes com texto simples (sem lista)", () => {
    const erro = erroHttp(400, { mensagem: "Erro de validacao", detalhes: { status: "Nao e possivel concluir." } })
    expect(mensagemDeErro(erro)).toBe("Nao e possivel concluir.")
  })

  it("usa a mensagem, depois o detail, depois o texto padrão", () => {
    expect(mensagemDeErro(erroHttp(403, { mensagem: "Sem permissão." }))).toBe("Sem permissão.")
    expect(mensagemDeErro(erroHttp(500, { detail: "Detalhe." }))).toBe("Detalhe.")
    expect(mensagemDeErro(erroHttp(500, {}))).toBe("Algo deu errado. Tente novamente.")
    expect(mensagemDeErro(erroHttp(404), "Padrão do chamador.")).toBe("Padrão do chamador.")
  })
})

describe("itens", () => {
  it("lê a lista de uma resposta paginada ou de um array simples", () => {
    expect(itens({ count: 2, total_pages: 1, current_page: 1, next: null, previous: null, results: ["a", "b"] })).toEqual(["a", "b"])
    expect(itens(["x", "y"])).toEqual(["x", "y"])
  })
})

describe("tokens", () => {
  it("guarda, lê e apaga os tokens", () => {
    expect(tokens.access).toBeNull()
    tokens.save({ access: "A", refresh: "R" })
    expect(tokens.access).toBe("A")
    expect(tokens.refresh).toBe("R")
    tokens.clear()
    expect(tokens.access).toBeNull()
    expect(tokens.refresh).toBeNull()
  })

  it("só atualiza o que veio (renovar sem refresh novo mantém o antigo)", () => {
    tokens.save({ access: "A1", refresh: "R1" })
    tokens.save({ access: "A2" })
    expect(tokens.access).toBe("A2")
    expect(tokens.refresh).toBe("R1")
  })
})

describe("renovação automática do token", () => {
  type Chamada = { url: string; autorizacao: string | null }
  let chamadas: Chamada[]
  let responder: (config: InternalAxiosRequestConfig) => { status: number; data: unknown }

  beforeEach(() => {
    chamadas = []
    // Troca a rede por uma função: cada teste decide o que o "servidor" responde.
    const adaptador = async (config: InternalAxiosRequestConfig) => {
      const autorizacao = config.headers.get("Authorization")
      chamadas.push({ url: String(config.url), autorizacao: autorizacao ? String(autorizacao) : null })
      const { status, data } = responder(config)
      const resposta = { status, data, statusText: "", headers: {}, config } as AxiosResponse
      if (status >= 400) throw new AxiosError("falhou", "ERR_BAD_REQUEST", config, undefined, resposta)
      return resposta
    }
    api.defaults.adapter = adaptador
    axios.defaults.adapter = adaptador
  })

  it("envia o token de acesso em todas as requisições", async () => {
    tokens.save({ access: "ACESSO" })
    responder = () => ({ status: 200, data: { ok: true } })
    await api.get("/qualquer/")
    expect(chamadas[0].autorizacao).toBe("Bearer ACESSO")
  })

  it("não envia Authorization quando não há login", async () => {
    responder = () => ({ status: 200, data: {} })
    await api.get("/publico/")
    expect(chamadas[0].autorizacao).toBeNull()
  })

  it("renova o token no 401 e repete a requisição uma vez", async () => {
    tokens.save({ access: "VELHO", refresh: "R1" })
    responder = (config) => {
      if (String(config.url).includes("/auth/token/refresh/")) return { status: 200, data: { access: "NOVO", refresh: "R2" } }
      return config.headers.get("Authorization") === "Bearer NOVO"
        ? { status: 200, data: { dados: 1 } }
        : { status: 401, data: {} }
    }

    const resposta = await api.get("/protegida/")

    expect(resposta.data).toEqual({ dados: 1 })
    expect(chamadas.map((c) => c.url)).toEqual([
      "/protegida/",
      expect.stringContaining("/auth/token/refresh/"),
      "/protegida/",
    ])
    expect(chamadas[2].autorizacao).toBe("Bearer NOVO")
    // O refresh é girado a cada renovação: os dois tokens novos ficam guardados.
    expect(tokens.access).toBe("NOVO")
    expect(tokens.refresh).toBe("R2")
  })

  it("encerra a sessão quando a renovação falha", async () => {
    tokens.save({ access: "VELHO", refresh: "R1" })
    responder = () => ({ status: 401, data: {} })
    const aoExpirar = vi.fn()
    const parar = aoExpirarSessao(aoExpirar)

    await expect(api.get("/protegida/")).rejects.toBeInstanceOf(AxiosError)

    expect(aoExpirar).toHaveBeenCalledTimes(1)
    expect(tokens.access).toBeNull()
    expect(tokens.refresh).toBeNull()
    parar()
  })

  it("não tenta renovar no login nem nas rotas de token", async () => {
    tokens.save({ access: "A", refresh: "R" })
    responder = () => ({ status: 401, data: {} })

    await expect(api.post("/auth/login/", {})).rejects.toBeInstanceOf(AxiosError)

    expect(chamadas).toHaveLength(1)
    expect(tokens.access).toBe("A") // a sessão não foi apagada
  })

  it("não tenta renovar sem refresh token", async () => {
    tokens.save({ access: "A" })
    responder = () => ({ status: 401, data: {} })

    await expect(api.get("/protegida/")).rejects.toBeInstanceOf(AxiosError)

    expect(chamadas).toHaveLength(1)
  })

  it("várias requisições com o token vencido renovam o token uma única vez", async () => {
    tokens.save({ access: "VELHO", refresh: "R1" })
    responder = (config) => {
      if (String(config.url).includes("/auth/token/refresh/")) return { status: 200, data: { access: "NOVO", refresh: "R2" } }
      return config.headers.get("Authorization") === "Bearer NOVO" ? { status: 200, data: {} } : { status: 401, data: {} }
    }

    await Promise.all([api.get("/a/"), api.get("/b/"), api.get("/c/")])

    const renovacoes = chamadas.filter((c) => c.url.includes("/auth/token/refresh/"))
    expect(renovacoes).toHaveLength(1)
  })

  it("não repete a requisição mais de uma vez", async () => {
    tokens.save({ access: "VELHO", refresh: "R1" })
    responder = (config) =>
      String(config.url).includes("/auth/token/refresh/")
        ? { status: 200, data: { access: "NOVO" } }
        : { status: 401, data: {} } // mesmo com o token novo o servidor continua recusando

    await expect(api.get("/protegida/")).rejects.toBeInstanceOf(AxiosError)

    expect(chamadas.filter((c) => c.url === "/protegida/")).toHaveLength(2)
  })
})
