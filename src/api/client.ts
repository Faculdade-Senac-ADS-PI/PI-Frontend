import axios, { isAxiosError, type AxiosError, type InternalAxiosRequestConfig } from "axios"

import type {
  AcaoContratacao,
  AlterarSenhaDados,
  AvaliarDados,
  CategoriaApi,
  ContratacaoApi,
  ErroApi,
  EstatisticasApi,
  Pagina,
  ParametrosBusca,
  PedidoDados,
  PerfilDados,
  ProfissionalApi,
  RegistroDados,
  ServicoApi,
  ServicoDados,
  Tokens,
  UsuarioApi,
} from "./tipos"

/**
 * Cliente HTTP da API do ChamaServ (backend Java em /api/v1).
 *
 * - Envia o access token (JWT) em todas as requisições.
 * - Quando o access token expira (401), renova com o refresh token uma
 *   única vez e repete a requisição. Se não der, encerra a sessão.
 */
export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "")

const TOKEN_KEY = "chamaserv.access"
const REFRESH_KEY = "chamaserv.refresh"

export const tokens = {
  get access(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY)
  },
  save({ access, refresh }: Partial<Tokens>) {
    if (access) localStorage.setItem(TOKEN_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 60000, // em hospedagem gratuita o servidor pode levar um tempo para "acordar"
})

api.interceptors.request.use((config) => {
  const access = tokens.access
  if (access) config.headers.Authorization = `Bearer ${access}`
  return config
})

type ConfigRepetivel = InternalAxiosRequestConfig & { _repetida?: boolean }

let renovando: Promise<string> | null = null
const ouvintesSessaoExpirada = new Set<() => void>()

export function aoExpirarSessao(callback: () => void) {
  ouvintesSessaoExpirada.add(callback)
  return () => {
    ouvintesSessaoExpirada.delete(callback)
  }
}

async function renovarToken(): Promise<string> {
  const refresh = tokens.refresh
  if (!refresh) throw new Error("sem refresh token")
  const { data } = await axios.post<Tokens>(`${API_URL}/auth/token/refresh/`, { refresh })
  tokens.save(data)
  return data.access
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as ConfigRepetivel | undefined
    const naoAutorizado = error.response?.status === 401
    const rotaDeAuth =
      original?.url?.includes("/auth/login") || original?.url?.includes("/auth/token")

    if (naoAutorizado && original && !original._repetida && !rotaDeAuth && tokens.refresh) {
      original._repetida = true
      try {
        renovando = renovando || renovarToken()
        const novo = await renovando
        original.headers.Authorization = `Bearer ${novo}`
        return api(original)
      } catch {
        tokens.clear()
        ouvintesSessaoExpirada.forEach((callback) => callback())
      } finally {
        renovando = null
      }
    }
    return Promise.reject(error)
  }
)

/** Erro de uma chamada à API (o corpo, quando existe, segue o formato padrão de erro). */
export type ErroDeRequisicao = AxiosError<ErroApi>

/** Diz se o erro veio de uma chamada HTTP (e não de um bug no código). */
export function ehErroDeRequisicao(error: unknown): error is ErroDeRequisicao {
  return isAxiosError(error)
}

/**
 * Extrai uma mensagem legível do erro padronizado da API:
 * { erro, status_code, mensagem, detalhes: { campo: ["msg"] } }
 */
export function mensagemDeErro(error: unknown, padrao = "Algo deu errado. Tente novamente."): string {
  if (!isAxiosError<ErroApi>(error) || !error.response) {
    return isAxiosError(error) && error.code === "ECONNABORTED"
      ? "O servidor demorou para responder. Tente de novo em alguns segundos."
      : "Não foi possível conectar ao servidor. Verifique sua conexão."
  }
  const dados: Partial<ErroApi> = error.response.data || {}
  if (error.response.status === 429) {
    return "Muitas tentativas seguidas. Aguarde um pouco e tente novamente."
  }
  const detalhes = dados.detalhes
  if (detalhes && typeof detalhes === "object") {
    const primeiro = Object.values(detalhes).flat()[0]
    if (typeof primeiro === "string") return primeiro
  }
  return dados.mensagem || dados.detail || padrao
}

/** Lista de uma resposta que pode vir paginada ({ results }) ou como array simples. */
export function itens<T>(dados: Pagina<T> | T[]): T[] {
  return Array.isArray(dados) ? dados : dados.results
}

// ---------------------------------------------------------------------------
// Serviços da API
// ---------------------------------------------------------------------------

export const authService = {
  login: (email: string, password: string) => api.post<Tokens>("/auth/login/", { email, password }),
  register: (dados: RegistroDados) => api.post<UsuarioApi>("/auth/register/", dados),
  getMe: () => api.get<UsuarioApi>("/auth/profile/"),
  updateMe: (dados: PerfilDados) => api.patch<UsuarioApi>("/auth/profile/", dados),
  uploadPhoto: (arquivo: File) => {
    const dados = new FormData()
    dados.append("foto_perfil", arquivo)
    return api.patch<UsuarioApi>("/auth/profile/", dados, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  },
  changePassword: (dados: AlterarSenhaDados) =>
    api.post<{ mensagem: string }>("/auth/change-password/", dados),
  deleteMe: () => api.delete<void>("/auth/profile/"),
}

export const workerService = {
  list: (params?: ParametrosBusca) =>
    api.get<Pagina<ProfissionalApi> | ProfissionalApi[]>("/profissionais/", {
      params: { page_size: 100, ...params },
    }),
  getById: (id: string) => api.get<ProfissionalApi>(`/profissionais/${id}/`),
}

export const categoryService = {
  list: () => api.get<CategoriaApi[]>("/categorias/"),
}

export const statsService = {
  get: () => api.get<EstatisticasApi>("/estatisticas/"),
}

export const servicoService = {
  meus: () =>
    api.get<Pagina<ServicoApi> | ServicoApi[]>("/servicos/", { params: { meus: true, page_size: 100 } }),
  create: (dados: ServicoDados) => api.post<unknown>("/servicos/", dados),
  update: (id: string, dados: Partial<ServicoDados>) => api.patch<unknown>(`/servicos/${id}/`, dados),
  remove: (id: string) => api.delete<void>(`/servicos/${id}/`),
}

export const contractService = {
  list: (params?: ParametrosBusca) =>
    api.get<Pagina<ContratacaoApi> | ContratacaoApi[]>("/contratacoes/", {
      params: { page_size: 100, ...params },
    }),
  create: (dados: PedidoDados) => api.post<ContratacaoApi>("/contratacoes/", dados),
  acao: (id: string, acao: AcaoContratacao, dados?: AvaliarDados) =>
    api.post<ContratacaoApi>(`/contratacoes/${id}/${acao}/`, dados || {}),
}
