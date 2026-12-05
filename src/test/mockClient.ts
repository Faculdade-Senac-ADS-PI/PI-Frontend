import { vi } from "vitest"

/**
 * Troca só as chamadas HTTP do cliente da API por funções de teste (tokens, conversões e mensagens
 * de erro continuam reais). Uso, no topo do arquivo de teste:
 *
 *   vi.mock("@/api/client", async (original) =>
 *     (await import("@/test/mockClient")).mockDoClient(await original())
 *   )
 */
export function mockDoClient(real: typeof import("@/api/client")) {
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
    workerService: { list: vi.fn(), getById: vi.fn() },
    categoryService: { list: vi.fn() },
    statsService: { get: vi.fn() },
    servicoService: { meus: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
    contractService: { list: vi.fn(), create: vi.fn(), acao: vi.fn() },
  }
}
