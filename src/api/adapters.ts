import type {
  CategoriaApi,
  CategoriaResumoApi,
  ProfissionalApi,
  StatusContratacao,
  TipoUsuarioApi,
  UsuarioApi,
} from "./tipos"

/**
 * Converte as respostas da API (em português, snake_case) para o formato usado pelos
 * componentes do site. Assim os componentes não precisam conhecer os nomes dos campos
 * do backend.
 */

// ---------------------------------------------------------------------------
// Tipos usados pelos componentes
// ---------------------------------------------------------------------------

export interface Category {
  /** O slug, usado na URL (ex.: "eletrica"). */
  id: string
  /** O id numérico da API (usado ao publicar um serviço). */
  apiId: number
  name: string
  icon: string
  description: string
  count: number
}

export interface WorkerService {
  id: string
  title: string
  description: string
  category: { slug: string; nome: string }
  price: number | null
  priceLabel: string
  location: string
}

export interface WorkerReview {
  id: number
  name: string
  photo: string | null
  rating: number
  text: string
  service: string
  date: string
}

export interface Worker {
  id: string
  name: string
  photo: string | null
  title: string
  description: string
  city: string
  categories: string[]
  categoryDetails: CategoriaResumoApi[]
  rating: number | null
  reviewsCount: number
  completedCount: number
  price: number | null
  yearsExperience: number | null
  acceptingRequests: boolean
  servicesCount: number
  memberSince: string
  services: WorkerService[]
  reviews: WorkerReview[]
  /** Quantidade de avaliações por nota ("5" a "1"); só existe no perfil completo. */
  distribution: Record<string, number> | null
}

export type TipoUsuarioFront = "client" | "worker"

export interface User {
  id: string
  name: string
  firstName: string
  lastName: string
  email: string
  userType: TipoUsuarioFront
  apiType: TipoUsuarioApi
  phone: string
  city: string
  bio: string
  profession: string
  yearsExperience: number | ""
  acceptingRequests: boolean
  photoUrl: string | null
  servicesCount: number
  memberSince: string
}

// ---------------------------------------------------------------------------
// Formatação
// ---------------------------------------------------------------------------

export function precoNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

export function formatarPreco(valor: unknown): string {
  const numero = precoNumero(valor)
  if (numero === null) return "A combinar"
  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: numero % 1 === 0 ? 0 : 2,
  })
}

export function formatarNota(nota: number | string | null | undefined): string {
  return nota === null || nota === undefined ? "—" : Number(nota).toFixed(1).replace(".", ",")
}

const UNIDADES_DE_TEMPO: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
]

export function tempoRelativo(dataIso?: string | null): string {
  if (!dataIso) return ""
  const segundos = Math.round((Date.now() - new Date(dataIso).getTime()) / 1000)
  const formatador = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" })
  for (const [unidade, tamanho] of UNIDADES_DE_TEMPO) {
    if (Math.abs(segundos) >= tamanho) {
      return formatador.format(-Math.round(segundos / tamanho), unidade)
    }
  }
  return "agora"
}

// ---------------------------------------------------------------------------
// Conversões
// ---------------------------------------------------------------------------

export function toCategory(categoria: CategoriaApi): Category {
  return {
    id: categoria.slug,
    apiId: categoria.id,
    name: categoria.nome,
    icon: categoria.icone,
    description: categoria.descricao,
    count: categoria.quantidade_profissionais ?? 0,
  }
}

export function toWorker(profissional: ProfissionalApi): Worker {
  return {
    id: profissional.id,
    name: profissional.nome,
    photo: profissional.foto_perfil,
    title: profissional.profissao,
    description: profissional.bio,
    city: profissional.cidade,
    categories: (profissional.categorias || []).map((categoria) => categoria.slug),
    categoryDetails: profissional.categorias || [],
    rating: profissional.nota_media,
    reviewsCount: profissional.total_avaliacoes || 0,
    completedCount: profissional.total_concluidos || 0,
    price: precoNumero(profissional.preco_minimo),
    yearsExperience: profissional.anos_experiencia,
    acceptingRequests: profissional.aceitando_pedidos,
    servicesCount: profissional.total_servicos || 0,
    memberSince: profissional.membro_desde,
    services: (profissional.servicos || []).map((servico) => ({
      id: servico.id,
      title: servico.titulo,
      description: servico.descricao,
      category: servico.categoria,
      price: precoNumero(servico.preco),
      priceLabel: servico.preco_formatado,
      location: servico.localizacao,
    })),
    reviews: (profissional.avaliacoes || []).map((avaliacao) => ({
      id: avaliacao.id,
      name: avaliacao.cliente?.nome || "Cliente",
      photo: avaliacao.cliente?.foto_perfil,
      rating: avaliacao.nota,
      text: avaliacao.comentario,
      service: avaliacao.servico,
      date: avaliacao.criado_em,
    })),
    distribution: profissional.distribuicao_notas || null,
  }
}

const TIPO_PARA_FRONT: Record<TipoUsuarioApi, TipoUsuarioFront> = {
  cliente: "client",
  profissional: "worker",
  empresa: "worker",
}

export function toUser(usuario: UsuarioApi): User {
  const nome = [usuario.first_name, usuario.last_name].filter(Boolean).join(" ")
  return {
    id: usuario.id,
    name: nome || usuario.email,
    firstName: usuario.first_name,
    lastName: usuario.last_name,
    email: usuario.email,
    userType: TIPO_PARA_FRONT[usuario.tipo_usuario] || "client",
    apiType: usuario.tipo_usuario,
    phone: usuario.telefone || "",
    city: usuario.endereco || "",
    bio: usuario.bio || "",
    profession: usuario.profissao || "",
    yearsExperience: usuario.anos_experiencia ?? "",
    acceptingRequests: usuario.aceitando_pedidos ?? true,
    photoUrl: usuario.foto_perfil,
    servicesCount: usuario.quantidade_servicos || 0,
    memberSince: usuario.date_joined,
  }
}

/** Separa "Nome Sobrenome Completo" em first_name / last_name. */
export function separarNome(nomeCompleto: string | null | undefined) {
  const partes = (nomeCompleto || "").trim().split(/\s+/).filter(Boolean)
  return {
    first_name: partes[0] || "",
    last_name: partes.slice(1).join(" "),
  }
}

export const STATUS_CONTRATACAO: Record<
  StatusContratacao,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" | "success" }
> = {
  pendente: { label: "Aguardando resposta", variant: "default" },
  aceita: { label: "Aceita", variant: "secondary" },
  recusada: { label: "Recusada", variant: "destructive" },
  cancelada: { label: "Cancelada", variant: "outline" },
  concluida: { label: "Concluída", variant: "success" },
}
