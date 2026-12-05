import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

// Cada teste começa com a tela e o armazenamento do navegador zerados.
afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.className = ""
})
