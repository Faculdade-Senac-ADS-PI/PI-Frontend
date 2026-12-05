import { useQuery } from "@tanstack/react-query"

import { categoryService, ehErroDeRequisicao, itens, statsService, workerService } from "@/api/client"
import { toCategory, toWorker } from "@/api/adapters"
import type { ParametrosBusca } from "@/api/tipos"

const UM_MINUTO = 60 * 1000

/** Lista de profissionais (catálogo público). */
export function useWorkers(params: ParametrosBusca = {}) {
  return useQuery({
    queryKey: ["workers", params],
    queryFn: () => workerService.list(params).then((res) => itens(res.data).map(toWorker)),
    staleTime: UM_MINUTO,
  })
}

/** Perfil público completo de um profissional. */
export function useWorker(id: string | undefined) {
  return useQuery({
    queryKey: ["worker", id],
    queryFn: () => workerService.getById(id as string).then((res) => toWorker(res.data)),
    enabled: Boolean(id),
    retry: (falhas, erro) =>
      !(ehErroDeRequisicao(erro) && erro.response?.status === 404) && falhas < 2,
  })
}

/** Categorias de serviço (com a quantidade de profissionais em cada). */
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => categoryService.list().then((res) => res.data.map(toCategory)),
    staleTime: 5 * UM_MINUTO,
  })
}

/** Números reais da plataforma, exibidos na página inicial. */
export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: () => statsService.get().then((res) => res.data),
    staleTime: 5 * UM_MINUTO,
  })
}
