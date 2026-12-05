import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { StarRating } from "./StarRating"

/** As estrelas preenchidas são as que têm a classe de preenchimento dourado. */
const preenchidas = (container: HTMLElement) => container.querySelectorAll("svg.fill-golden-orange").length

describe("StarRating", () => {
  it("mostra a nota com uma casa decimal e a quantidade de avaliações", () => {
    render(<StarRating rating={4.5} reviews={12} />)
    expect(screen.getByText("4.5")).toBeInTheDocument()
    expect(screen.getByText("(12)")).toBeInTheDocument()
  })

  it("preenche as estrelas pela nota arredondada", () => {
    const { container, rerender } = render(<StarRating rating={4.4} />)
    expect(preenchidas(container)).toBe(4)
    rerender(<StarRating rating={4.5} />)
    expect(preenchidas(container)).toBe(5)
    rerender(<StarRating rating={2} />)
    expect(preenchidas(container)).toBe(2)
  })

  it("sempre desenha cinco estrelas", () => {
    const { container } = render(<StarRating rating={1} />)
    expect(container.querySelectorAll("svg")).toHaveLength(5)
  })

  it("trata nota ausente como zero", () => {
    const { container } = render(<StarRating rating={null} />)
    expect(preenchidas(container)).toBe(0)
    expect(screen.getByText("0.0")).toBeInTheDocument()
  })

  it("pode esconder o valor e não mostra a contagem quando ela não é informada", () => {
    render(<StarRating rating={5} showValue={false} />)
    expect(screen.queryByText("5.0")).not.toBeInTheDocument()
    expect(screen.queryByText(/^\(/)).not.toBeInTheDocument()
  })

  it("mostra a contagem mesmo quando ela é zero", () => {
    render(<StarRating rating={0} reviews={0} />)
    expect(screen.getByText("(0)")).toBeInTheDocument()
  })
})
