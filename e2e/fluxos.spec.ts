import { expect, test } from "@playwright/test"

import { simularApi } from "./api"

test.describe("visitante", () => {
  test("busca, filtra e abre o perfil de um profissional", async ({ page }) => {
    await simularApi(page)
    await page.goto("/buscar")
    await expect(page.getByRole("heading", { name: "Carlos Lima" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Bia Alves" })).toBeVisible()

    await page.getByPlaceholder("Serviço, nome ou cidade...").fill("recife")
    await expect(page.getByRole("heading", { name: "Carlos Lima" })).toBeHidden()
    await expect(page.getByRole("heading", { name: "Bia Alves" })).toBeVisible()

    await page.getByRole("button", { name: "Remover busca" }).click()
    await page.getByRole("heading", { name: "Carlos Lima" }).click()

    await expect(page).toHaveURL(/\/profissional\/p-1$/)
    await expect(page.getByRole("heading", { level: 1, name: "Carlos Lima" })).toBeVisible()
    await expect(page.getByText("Instalação de chuveiro").first()).toBeVisible()
    await expect(page.getByRole("link", { name: /Entre para contratar/ })).toBeVisible()
  })

  test("mostra página de não encontrado para um perfil inexistente", async ({ page }) => {
    await simularApi(page)
    await page.goto("/profissional/nao-existe")
    await expect(page.getByRole("heading", { name: "Profissional não encontrado" })).toBeVisible()
  })

  test("é mandado para o login ao abrir uma área protegida", async ({ page }) => {
    await simularApi(page)
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
  })
})

test.describe("cliente", () => {
  test("entra, contrata um serviço e vê a confirmação", async ({ page }) => {
    const pedidos = await simularApi(page)

    await page.goto("/profissional/p-1")
    await page.getByRole("link", { name: /Entre para contratar/ }).click()
    await expect(page).toHaveURL(/\/login$/)

    await page.getByLabel("E-mail").fill("ana@email.com")
    await page.getByLabel("Senha", { exact: true }).fill("Senha-Forte-2026")
    await page.getByRole("button", { name: /Entrar na conta/ }).click()

    // Depois do login volta para o perfil de onde veio.
    await expect(page).toHaveURL(/\/profissional\/p-1$/)
    await page.getByLabel("O que você precisa?").fill("Preciso trocar o chuveiro do banheiro.")
    await page.getByRole("button", { name: "Solicitar orçamento" }).click()

    await expect(page.getByText("Pedido enviado")).toBeVisible()
    expect(pedidos.criados).toEqual([{ servico: "s-1", mensagem: "Preciso trocar o chuveiro do banheiro." }])

    await page.getByRole("link", { name: "Acompanhar no painel" }).click()
    await expect(page.getByRole("heading", { name: "Olá, Ana" })).toBeVisible()
  })

  test("mostra o erro quando a senha está errada", async ({ page }) => {
    await simularApi(page)
    await page.goto("/login")
    await page.getByLabel("E-mail").fill("ana@email.com")
    await page.getByLabel("Senha", { exact: true }).fill("errada")
    await page.getByRole("button", { name: /Entrar na conta/ }).click()

    await expect(page.getByRole("alert")).toContainText("E-mail ou senha incorretos.")
    await expect(page).toHaveURL(/\/login$/)
  })
})
