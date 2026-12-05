/**
 * Tipos das respostas e dos envios da API do ChamaServ (backend Java em /api/v1).
 * Os nomes dos campos são os do JSON (snake_case, em português), exatamente como a API devolve.
 */

// ---------------------------------------------------------------------------
// Comuns
// ---------------------------------------------------------------------------

/** Lista paginada (page e page_size na URL). */
export interface Pagina<T> {
  count: number
  total_pages: number
  current_page: number
  next: string | null
  previous: string | null
  results: T[]
}

/** Formato padrão de erro devolvido pela API. */
export interface ErroApi {
  erro: boolean
  status_code: number
  mensagem?: string
  detail?: string
  detalhes?: Record<string, string | string[]>
}

export interface Tokens {
  access: string
  refresh: string
}

export type TipoUsuarioApi = "cliente" | "profissional" | "empresa"
export type TipoPreco = "fixo" | "a_combinar"
export type StatusContratacao = "pendente" | "aceita" | "recusada" | "cancelada" | "concluida"
export type AcaoContratacao = "aceitar" | "recusar" | "concluir" | "cancelar" | "avaliar"

// ---------------------------------------------------------------------------
// Respostas
// ---------------------------------------------------------------------------

/** Perfil do usuário logado (GET /auth/profile/). */
export interface UsuarioApi {
  id: string
  email: string
  username: string
  first_name: string
  last_name: string
  tipo_usuario: TipoUsuarioApi
  telefone: string
  bio: string
  endereco: string
  foto_perfil: string | null
  profissao: string
  anos_experiencia: number | null
  aceitando_pedidos: boolean
  data_nascimento: string | null
  date_joined: string
  quantidade_servicos: number
}

export interface CategoriaResumoApi {
  slug: string
  nome: string
  icone: string
}

export interface CategoriaApi extends CategoriaResumoApi {
  id: number
  descricao: string
  quantidade_servicos: number
  quantidade_profissionais: number
}

export interface ServicoDoProfissionalApi {
  id: string
  titulo: string
  descricao: string
  categoria: { slug: string; nome: string }
  preco: string | null
  preco_formatado: string
  tipo_preco: TipoPreco
  localizacao: string
}

export interface AvaliacaoPublicaApi {
  id: number
  nota: number
  comentario: string
  criado_em: string
  cliente: { nome: string; foto_perfil: string | null }
  servico: string
}

/** Profissional do catálogo. servicos, avaliacoes e distribuicao_notas só vêm no detalhe. */
export interface ProfissionalApi {
  id: string
  nome: string
  foto_perfil: string | null
  tipo_usuario: TipoUsuarioApi
  profissao: string
  bio: string
  cidade: string
  anos_experiencia: number | null
  aceitando_pedidos: boolean
  categorias: CategoriaResumoApi[]
  preco_minimo: string | null
  nota_media: number | null
  total_avaliacoes: number
  total_concluidos: number
  total_servicos: number
  membro_desde: string
  servicos?: ServicoDoProfissionalApi[]
  avaliacoes?: AvaliacaoPublicaApi[]
  distribuicao_notas?: Record<string, number>
}

export interface EstatisticasApi {
  profissionais: number
  servicos: number
  contratacoes_concluidas: number
  avaliacoes: number
  nota_media: number | null
}

/** Serviço na listagem (GET /servicos/). "categoria" é o NOME da categoria. */
export interface ServicoApi {
  id: string
  titulo: string
  descricao: string
  categoria: string
  preco: string | null
  preco_formatado: string
  tipo_preco: TipoPreco
  localizacao: string
  ativo: boolean
  criado_em: string
  autor: { id: string; nome: string; tipo_usuario: TipoUsuarioApi; foto_perfil: string | null }
}

/** Pessoa de um pedido. telefone e email só existem depois que o profissional aceita. */
export interface PessoaApi {
  id: string
  nome: string
  foto_perfil: string | null
  telefone?: string
  email?: string
}

export interface ContratacaoApi {
  id: string
  status: StatusContratacao
  status_display: string
  mensagem: string
  criado_em: string
  atualizado_em: string
  concluida_em: string | null
  servico: {
    id: string
    titulo: string
    categoria: string
    preco: number | null
    preco_formatado: string
  }
  cliente: PessoaApi
  profissional: PessoaApi
  avaliacao: { nota: number; comentario: string; criado_em: string } | null
  papel: "cliente" | "profissional" | null
  acoes: AcaoContratacao[]
}

// ---------------------------------------------------------------------------
// Envios
// ---------------------------------------------------------------------------

export interface RegistroDados {
  first_name: string
  last_name: string
  email: string
  password: string
  password2: string
  tipo_usuario: "cliente" | "profissional"
  endereco: string
  telefone: string
}

/** Edição parcial do perfil: só os campos enviados mudam. */
export type PerfilDados = Partial<{
  first_name: string
  last_name: string
  telefone: string
  endereco: string
  bio: string
  profissao: string
  anos_experiencia: number | null
  aceitando_pedidos: boolean
}>

export interface AlterarSenhaDados {
  password_atual: string
  nova_password: string
  nova_password2: string
}

export interface ServicoDados {
  titulo: string
  descricao: string
  categoria: number
  tipo_preco: TipoPreco
  preco: string | null
  localizacao: string
  ativo?: boolean
}

export interface PedidoDados {
  servico: string
  mensagem: string
}

export interface AvaliarDados {
  nota: number
  comentario?: string
}

/** Parâmetros de busca aceitos nas listagens. */
export type ParametrosBusca = Record<string, string | number | boolean | undefined>
