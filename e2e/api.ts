import type { Page } from "@playwright/test"

/** Dados fixos que a API de mentira devolve. */
export const carlos = {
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
  total_servicos: 1,
  membro_desde: "2026-01-10T10:00:00-03:00",
}

export const bia = {
  ...carlos,
  id: "p-2",
  nome: "Bia Alves",
  profissao: "Encanadora",
  bio: "Vazamentos e desentupimentos.",
  cidade: "Recife, PE",
  categorias: [{ slug: "encanamento", nome: "Encanamento", icone: "droplet" }],
  preco_minimo: "50.00",
}

const detalheCarlos = {
  ...carlos,
  servicos: [
    {
      id: "s-1",
      titulo: "Instalação de chuveiro",
      descricao: "Troca e instalação completa.",
      categoria: { slug: "eletrica", nome: "Elétrica" },
      preco: "150.00",
      preco_formatado: "R$ 150,00",
      tipo_preco: "fixo",
      localizacao: "Fortaleza",
    },
  ],
  avaliacoes: [],
  distribuicao_notas: { "5": 2, "4": 1 },
}

export const cliente = {
  id: "u-cli",
  email: "ana@email.com",
  username: "ana@email.com",
  first_name: "Ana",
  last_name: "Paula",
  tipo_usuario: "cliente",
  telefone: "",
  bio: "",
  endereco: "",
  foto_perfil: null,
  profissao: "",
  anos_experiencia: null,
  aceitando_pedidos: true,
  data_nascimento: null,
  date_joined: "2026-02-01T10:00:00-03:00",
  quantidade_servicos: 0,
}

export interface Pedidos {
  /** Corpos recebidos em POST /contratacoes/, para os testes conferirem. */
  criados: unknown[]
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
}

/** Simula a API do ChamaServ no nível da rede. Rota não simulada responde 501 e quebra o teste. */
export async function simularApi(page: Page): Promise<Pedidos> {
  const pedidos: Pedidos = { criados: [] }

  await page.route("http://api.teste/**", async (route) => {
    const req = route.request()
    const caminho = new URL(req.url()).pathname.replace("/api/v1", "")
    const metodo = req.method()

    if (metodo === "OPTIONS") return route.fulfill({ status: 204, headers: CORS })

    const responder = (corpo: unknown, status = 200) =>
      route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(corpo) })

    if (caminho === "/estatisticas/" && metodo === "GET")
      return responder({ profissionais: 2, servicos: 1, contratacoes_concluidas: 5, avaliacoes: 3, nota_media: 4.5 })
    if (caminho === "/categorias/" && metodo === "GET")
      return responder([
        { id: 1, slug: "eletrica", nome: "Elétrica", icone: "zap", descricao: "", quantidade_servicos: 1, quantidade_profissionais: 1 },
        { id: 2, slug: "encanamento", nome: "Encanamento", icone: "droplet", descricao: "", quantidade_servicos: 0, quantidade_profissionais: 1 },
      ])
    if (caminho === "/profissionais/" && metodo === "GET") return responder([carlos, bia])
    if (caminho === "/profissionais/p-1/" && metodo === "GET") return responder(detalheCarlos)
    if (caminho === "/profissionais/nao-existe/" && metodo === "GET")
      return responder({ mensagem: "Nao encontrado." }, 404)
    if (caminho === "/auth/login/" && metodo === "POST") {
      const dados = req.postDataJSON() as { password: string }
      return dados.password === "Senha-Forte-2026"
        ? responder({ access: "ACESSO", refresh: "REFRESH" })
        : responder({ mensagem: "E-mail ou senha incorretos." }, 401)
    }
    if (caminho === "/auth/profile/" && metodo === "GET") return responder(cliente)
    if (caminho === "/contratacoes/" && metodo === "GET") return responder([])
    if (caminho === "/contratacoes/" && metodo === "POST") {
      pedidos.criados.push(req.postDataJSON())
      return responder({ id: "c-1", status: "pendente" }, 201)
    }

    return responder({ mensagem: `Rota nao simulada: ${metodo} ${caminho}` }, 501)
  })

  return pedidos
}
