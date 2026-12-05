import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// O jsdom (navegador de mentira dos testes) não implementa a rolagem da página.
window.scrollTo = vi.fn() as typeof window.scrollTo
Element.prototype.scrollIntoView = vi.fn()

// Componentes do Radix (como o seletor de perfil do cadastro) medem o tamanho dos elementos.
class ResizeObserverFalso {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverFalso as unknown as typeof ResizeObserver

// Cada teste começa com a tela e o armazenamento do navegador zerados.
afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.className = ""
})

// O Select do Radix usa estas funções de ponteiro, que o jsdom também não traz.
Element.prototype.hasPointerCapture = vi.fn(() => false)
Element.prototype.setPointerCapture = vi.fn()
Element.prototype.releasePointerCapture = vi.fn()
