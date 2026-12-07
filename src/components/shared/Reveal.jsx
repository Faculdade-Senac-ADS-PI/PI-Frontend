import { useLayoutEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/**
 * Entrada animada só para o que já está na tela quando a página abre.
 * Conteúdo abaixo da dobra aparece direto, sem o mesmo fade repetido a
 * cada seção; quem pede menos movimento também não vê a animação.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  variant = "up",
  as: Tag = "div",
}) {
  const ref = useRef(null)
  const [state, setState] = useState("pending")

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return

    const reduzMovimento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const naTela = node.getBoundingClientRect().top < window.innerHeight
    const proximo = reduzMovimento || !naTela ? "static" : "visible"

    const frame = requestAnimationFrame(() => setState(proximo))
    return () => cancelAnimationFrame(frame)
  }, [])

  if (state === "static") {
    return (
      <Tag ref={ref} className={className}>
        {children}
      </Tag>
    )
  }

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "reveal",
        variant === "left" && "reveal-left",
        variant === "right" && "reveal-right",
        variant === "scale" && "reveal-scale",
        state === "visible" && "is-visible",
        className
      )}
    >
      {children}
    </Tag>
  )
}
