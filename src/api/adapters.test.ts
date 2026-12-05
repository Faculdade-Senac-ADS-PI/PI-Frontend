import { afterEach, describe, expect, it, vi } from "vitest"

import {
  STATUS_CONTRATACAO,
  formatarNota,
  formatarPreco,
  precoNumero,
  separarNome,
  tempoRelativo,
  toCategory,
  toUser,
  toWorker,
} from "./adapters"
import { profissionalApi, usuarioApi } from "@/test/fixtures"

/** O formato de moeda do navegador usa espaço "sem quebra"; nos testes comparamos com espaço comum. */
const semEspacoEspecial = (texto: string) => texto.replace(/ /g, " ")

describe("precoNumero", () => {
  it("converte texto e número em número", () => {
    expect(precoNumero("80.00")).toBe(80)
    expect(precoNumero(150)).toBe(150)
    expect(precoNumero(0)).toBe(0)
  })

  it("devolve null quando não há preço ou o valor é inválido", () => {
    expect(precoNumero(null)).toBeNull()
    expect(precoNumero(undefined)).toBeNull()
    expect(precoNumero("")).toBeNull()
    expect(precoNumero("abc")).toBeNull()
  })
})

describe("formatarPreco", () => {
  it("formata em reais, sem centavos quando o valor é inteiro", () => {
    expect(semEspacoEspecial(formatarPreco(150))).toBe("R$ 150")
    expect(semEspacoEspecial(formatarPreco("2500.00"))).toBe("R$ 2.500")
  })

  it("mostra os centavos quando existem", () => {
    expect(semEspacoEspecial(formatarPreco(150.5))).toBe("R$ 150,50")
  })

  it('usa "A combinar" quando não há preço', () => {
    expect(formatarPreco(null)).toBe("A combinar")
    expect(formatarPreco("")).toBe("A combinar")
  })
})

describe("formatarNota", () => {
  it("usa vírgula e uma casa decimal", () => {
    expect(formatarNota(4.5)).toBe("4,5")
    expect(formatarNota(4)).toBe("4,0")
    expect(formatarNota("3.5")).toBe("3,5")
  })

  it("mostra um traço quando não há nota", () => {
    expect(formatarNota(null)).toBe("—")
    expect(formatarNota(undefined)).toBe("—")
  })
})

describe("tempoRelativo", () => {
  afterEach(() => vi.useRealTimers())

  function agora() {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-05T12:00:00Z"))
  }

  it("descreve datas passadas em português", () => {
    agora()
    expect(tempoRelativo("2026-12-05T10:00:00Z")).toBe("há 2 horas")
    expect(tempoRelativo("2026-12-04T12:00:00Z")).toBe("ontem")
    expect(tempoRelativo("2026-11-28T12:00:00Z")).toBe("semana passada")
    expect(tempoRelativo("2026-11-21T12:00:00Z")).toBe("há 2 semanas")
    expect(tempoRelativo("2026-12-05T11:30:00Z")).toBe("há 30 minutos")
  })

  it('diz "agora" para menos de um minuto', () => {
    agora()
    expect(tempoRelativo("2026-12-05T11:59:40Z")).toBe("agora")
  })

  it("devolve texto vazio sem data", () => {
    expect(tempoRelativo(null)).toBe("")
    expect(tempoRelativo(undefined)).toBe("")
    expect(tempoRelativo("")).toBe("")
  })
})

describe("separarNome", () => {
  it("separa o primeiro nome do sobrenome", () => {
    expect(separarNome("Maria Souza")).toEqual({ first_name: "Maria", last_name: "Souza" })
    expect(separarNome("  Ana   Paula  de Lima ")).toEqual({ first_name: "Ana", last_name: "Paula de Lima" })
  })

  it("aceita nome simples ou vazio", () => {
    expect(separarNome("Madonna")).toEqual({ first_name: "Madonna", last_name: "" })
    expect(separarNome("")).toEqual({ first_name: "", last_name: "" })
    expect(separarNome(null)).toEqual({ first_name: "", last_name: "" })
  })
})

describe("toCategory", () => {
  it("usa o slug como id e guarda o id numérico da API", () => {
    const categoria = toCategory({
      id: 3,
      slug: "pintura",
      nome: "Pintura",
      descricao: "Pintura residencial",
      icone: "paintbrush",
      quantidade_servicos: 4,
      quantidade_profissionais: 2,
    })
    expect(categoria).toEqual({
      id: "pintura",
      apiId: 3,
      name: "Pintura",
      icon: "paintbrush",
      description: "Pintura residencial",
      count: 2,
    })
  })
})

describe("toWorker", () => {
  it("converte o card do catálogo", () => {
    const worker = toWorker(profissionalApi())
    expect(worker).toMatchObject({
      id: "p-1",
      name: "Carlos Lima",
      title: "Eletricista",
      city: "Fortaleza, CE",
      categories: ["eletrica"],
      rating: 4.5,
      reviewsCount: 3,
      completedCount: 5,
      price: 80,
      yearsExperience: 12,
      acceptingRequests: true,
      servicesCount: 2,
      services: [],
      reviews: [],
      distribution: null,
    })
    expect(worker.categoryDetails).toEqual([{ slug: "eletrica", nome: "Elétrica", icone: "zap" }])
  })

  it("converte serviços, avaliações e a distribuição das notas do perfil completo", () => {
    const worker = toWorker(
      profissionalApi({
        servicos: [
          {
            id: "s-1",
            titulo: "Instalação elétrica",
            descricao: "Tomadas e quadros",
            categoria: { slug: "eletrica", nome: "Elétrica" },
            preco: "80.00",
            preco_formatado: "R$ 80,00",
            tipo_preco: "fixo",
            localizacao: "Fortaleza, CE",
          },
        ],
        avaliacoes: [
          {
            id: 7,
            nota: 5,
            comentario: "Muito bom",
            criado_em: "2026-12-01T10:00:00-03:00",
            cliente: { nome: "Ana", foto_perfil: null },
            servico: "Instalação elétrica",
          },
        ],
        distribuicao_notas: { "5": 1, "4": 0, "3": 0, "2": 0, "1": 0 },
      })
    )
    expect(worker.services).toEqual([
      {
        id: "s-1",
        title: "Instalação elétrica",
        description: "Tomadas e quadros",
        category: { slug: "eletrica", nome: "Elétrica" },
        price: 80,
        priceLabel: "R$ 80,00",
        location: "Fortaleza, CE",
      },
    ])
    expect(worker.reviews[0]).toMatchObject({ id: 7, name: "Ana", rating: 5, text: "Muito bom", service: "Instalação elétrica" })
    expect(worker.distribution).toEqual({ "5": 1, "4": 0, "3": 0, "2": 0, "1": 0 })
  })

  it("trata profissional sem avaliações nem preço", () => {
    const worker = toWorker(profissionalApi({ nota_media: null, preco_minimo: null, total_avaliacoes: 0 }))
    expect(worker.rating).toBeNull()
    expect(worker.price).toBeNull()
    expect(worker.reviewsCount).toBe(0)
  })
})

describe("toUser", () => {
  it("converte o perfil e traduz o tipo de usuário", () => {
    const user = toUser(usuarioApi())
    expect(user).toMatchObject({
      id: "u-1",
      name: "Maria Souza",
      firstName: "Maria",
      lastName: "Souza",
      email: "maria@email.com",
      userType: "worker",
      apiType: "profissional",
      phone: "85999990000",
      city: "Fortaleza, CE",
      profession: "Eletricista",
      yearsExperience: 10,
      acceptingRequests: true,
      photoUrl: null,
      servicesCount: 2,
    })
  })

  it("trata empresa como profissional e cliente como contratante", () => {
    expect(toUser(usuarioApi({ tipo_usuario: "empresa" })).userType).toBe("worker")
    expect(toUser(usuarioApi({ tipo_usuario: "cliente" })).userType).toBe("client")
  })

  it("usa o e-mail como nome quando a pessoa não informou o nome", () => {
    expect(toUser(usuarioApi({ first_name: "", last_name: "" })).name).toBe("maria@email.com")
  })

  it("deixa os anos de experiência vazios quando não há valor", () => {
    expect(toUser(usuarioApi({ anos_experiencia: null })).yearsExperience).toBe("")
  })
})

describe("STATUS_CONTRATACAO", () => {
  it("tem um rótulo para cada status da API", () => {
    expect(Object.keys(STATUS_CONTRATACAO).sort()).toEqual(
      ["aceita", "cancelada", "concluida", "pendente", "recusada"]
    )
    expect(STATUS_CONTRATACAO.concluida).toEqual({ label: "Concluída", variant: "success" })
  })
})
