import { defineConfig, devices } from "@playwright/test"

const PORTA = 4173

// Testes de ponta a ponta: um navegador real abre o site de verdade (build de produção).
// A API é simulada na rede (veja e2e/api.ts), então não é preciso subir o back-end.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORTA}`,
    trace: "retain-on-failure",
    locale: "pt-BR",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // O build (modo e2e, com a API de mentira) é feito antes, pelo script "pnpm e2e".
    command: `pnpm exec vite preview --port ${PORTA} --strictPort`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
