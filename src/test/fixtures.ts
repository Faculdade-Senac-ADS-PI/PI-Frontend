import type { ContratacaoApi, ProfissionalApi, UsuarioApi } from "@/api/tipos"

/** Dados de exemplo no formato que a API devolve. Cada teste muda só o que importa para ele. */

export function usuarioApi(sobrescrever: Partial<UsuarioApi> = {}): UsuarioApi {
  return {
    id: "u-1",
    email: "maria@email.com",
    username: "maria@email.com",
    first_name: "Maria",
    last_name: "Souza",
    tipo_usuario: "profissional",
    telefone: "85999990000",
    bio: "Eletricista com 10 anos de experiência.",
    endereco: "Fortaleza, CE",
    foto_perfil: null,
    profissao: "Eletricista",
    anos_experiencia: 10,
    aceitando_pedidos: true,
    data_nascimento: null,
    date_joined: "2026-01-10T10:00:00-03:00",
    quantidade_servicos: 2,
    ...sobrescrever,
  }
}

export function profissionalApi(sobrescrever: Partial<ProfissionalApi> = {}): ProfissionalApi {
  return {
    id: "p-1",
    nome: "Carlos Lima",
    foto_perfil: null,
    tipo_usuario: "profissional",
    profissao: "Eletricista",
    bio: "Instalações e reparos elétricos.",
    cidade: "Fortaleza, CE",
    anos_experiencia: 12,
    aceitando_pedidos: true,
    categorias: [{ slug: "eletrica", nome: "Elétrica", icone: "zap" }],
    preco_minimo: "80.00",
    nota_media: 4.5,
    total_avaliacoes: 3,
    total_concluidos: 5,
    total_servicos: 2,
    membro_desde: "2026-01-10T10:00:00-03:00",
    ...sobrescrever,
  }
}

export function contratacaoApi(sobrescrever: Partial<ContratacaoApi> = {}): ContratacaoApi {
  return {
    id: "c-1",
    status: "pendente",
    status_display: "Pendente",
    mensagem: "Preciso trocar o chuveiro do banheiro.",
    criado_em: "2026-12-01T10:00:00-03:00",
    atualizado_em: "2026-12-01T10:00:00-03:00",
    concluida_em: null,
    servico: { id: "s-1", titulo: "Instalação de chuveiro", categoria: "Elétrica", preco: 150, preco_formatado: "R$ 150,00" },
    cliente: { id: "u-cli", nome: "Ana", foto_perfil: null },
    profissional: { id: "u-1", nome: "Maria Souza", foto_perfil: null },
    avaliacao: null,
    papel: "profissional",
    acoes: ["aceitar", "recusar"],
    ...sobrescrever,
  }
}
