import axios from "axios"

/**
 * Cliente HTTP da API do ChamaServ (backend Django em /api/v1).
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
  get access() {
    return localStorage.getItem(TOKEN_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  save({ access, refresh }) {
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
  timeout: 60000, // o plano gratuito do Render pode levar ~50s para "acordar"
})

api.interceptors.request.use((config) => {
  const access = tokens.access
  if (access) config.headers.Authorization = `Bearer ${access}`
  return config
})

let renovando = null
const ouvintesSessaoExpirada = new Set()

export function aoExpirarSessao(callback) {
  ouvintesSessaoExpirada.add(callback)
  return () => ouvintesSessaoExpirada.delete(callback)
}

async function renovarToken() {
  const refresh = tokens.refresh
  if (!refresh) throw new Error("sem refresh token")
  const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh })
  tokens.save(data)
  return data.access
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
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

/**
 * Extrai uma mensagem legível do erro padronizado da API:
 * { erro, status_code, mensagem, detalhes: { campo: ["msg"] } }
 */
export function mensagemDeErro(error, padrao = "Algo deu errado. Tente novamente.") {
  if (!error?.response) {
    return error?.code === "ECONNABORTED"
      ? "O servidor demorou para responder. Tente de novo em alguns segundos."
      : "Não foi possível conectar ao servidor. Verifique sua conexão."
  }
  const dados = error.response.data || {}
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

// ---------------------------------------------------------------------------
// Serviços da API
// ---------------------------------------------------------------------------

export const authService = {
  login: (email, password) => api.post("/auth/login/", { email, password }),
  register: (dados) => api.post("/auth/register/", dados),
  getMe: () => api.get("/auth/profile/"),
  updateMe: (dados) => api.patch("/auth/profile/", dados),
  uploadPhoto: (arquivo) => {
    const dados = new FormData()
    dados.append("foto_perfil", arquivo)
    return api.patch("/auth/profile/", dados, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  },
  changePassword: (dados) => api.post("/auth/change-password/", dados),
  deleteMe: () => api.delete("/auth/profile/"),
}

export const workerService = {
  list: (params) => api.get("/profissionais/", { params: { page_size: 100, ...params } }),
  getById: (id) => api.get(`/profissionais/${id}/`),
}

export const categoryService = {
  list: () => api.get("/categorias/"),
}

export const statsService = {
  get: () => api.get("/estatisticas/"),
}

export const servicoService = {
  meus: () => api.get("/servicos/", { params: { meus: true, page_size: 100 } }),
  create: (dados) => api.post("/servicos/", dados),
  update: (id, dados) => api.patch(`/servicos/${id}/`, dados),
  remove: (id) => api.delete(`/servicos/${id}/`),
}

export const contractService = {
  list: (params) => api.get("/contratacoes/", { params: { page_size: 100, ...params } }),
  create: (dados) => api.post("/contratacoes/", dados),
  acao: (id, acao, dados) => api.post(`/contratacoes/${id}/${acao}/`, dados || {}),
}
