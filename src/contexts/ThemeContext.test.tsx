import type { ReactNode } from "react"
import { act, render, renderHook, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ThemeProvider, useTheme } from "./ThemeContext"
import { ThemeToggle } from "@/components/shared/ThemeToggle"

const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider>{children}</ThemeProvider>

/** Simula a preferência do sistema operacional (o jsdom não traz matchMedia). */
function sistemaClaro(claro: boolean) {
  window.matchMedia = vi.fn().mockImplementation((consulta: string) => ({
    matches: claro && consulta.includes("light"),
    media: consulta,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

describe("ThemeProvider", () => {
  it("começa pelo tema salvo", () => {
    localStorage.setItem("chamaserv-theme", "light")
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.theme).toBe("light")
    expect(result.current.isDark).toBe(false)
  })

  it("sem tema salvo, usa o claro se o sistema operacional prefere claro", () => {
    sistemaClaro(true)
    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe("light")
  })

  it("sem tema salvo, usa o escuro se o sistema operacional não prefere claro", () => {
    sistemaClaro(false)
    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe("dark")
  })

  it("ignora um valor salvo inválido", () => {
    sistemaClaro(false)
    localStorage.setItem("chamaserv-theme", "roxo")
    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe("dark")
  })

  it("alterna o tema, grava a escolha e aplica as classes na página", () => {
    localStorage.setItem("chamaserv-theme", "dark")
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(document.documentElement).toHaveClass("dark")

    act(() => result.current.toggleTheme())

    expect(result.current.theme).toBe("light")
    expect(localStorage.getItem("chamaserv-theme")).toBe("light")
    expect(document.documentElement).toHaveClass("light")
    expect(document.documentElement).not.toHaveClass("dark")
    expect(document.documentElement.dataset.theme).toBe("light")
    expect(document.documentElement.style.colorScheme).toBe("light")

    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe("dark")
  })

  it("avisa quando usado fora do ThemeProvider", () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => renderHook(() => useTheme())).toThrow("useTheme deve ser usado dentro de ThemeProvider")
    erro.mockRestore()
  })
})

describe("ThemeToggle", () => {
  it("descreve o tema para o qual vai trocar e troca ao clicar", async () => {
    localStorage.setItem("chamaserv-theme", "dark")
    render(<ThemeToggle />, { wrapper })

    await userEvent.click(screen.getByRole("button", { name: "Ativar tema claro" }))

    expect(screen.getByRole("button", { name: "Ativar tema escuro" })).toBeInTheDocument()
    expect(document.documentElement).toHaveClass("light")
  })

  it("na versão compacta também troca o tema", async () => {
    localStorage.setItem("chamaserv-theme", "light")
    render(<ThemeToggle compact />, { wrapper })

    await userEvent.click(screen.getByRole("button", { name: "Ativar tema escuro" }))

    expect(localStorage.getItem("chamaserv-theme")).toBe("dark")
  })
})
