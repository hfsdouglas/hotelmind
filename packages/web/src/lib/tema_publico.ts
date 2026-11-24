import type { HotelTemaPublico } from '@hotelmind/contracts'
import type { CSSProperties } from 'react'

const COR_CONTRASTE_CLARA = '#ffffff'
const COR_CONTRASTE_ESCURA = '#0f172a'

const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function cor_hex_valida(valor: string | null | undefined): boolean {
  return typeof valor === 'string' && HEX_REGEX.test(valor)
}

function luminancia_relativa(hex: string): number {
  const digitos =
    hex.length === 4 ? [...hex.slice(1)].map(d => d + d).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map(i => {
    const canal = Number.parseInt(digitos.slice(i, i + 2), 16) / 255
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function razao_contraste(a: number, b: number): number {
  const [maior, menor] = a > b ? [a, b] : [b, a]
  return (maior + 0.05) / (menor + 0.05)
}

/** Cor de texto (branca ou escura) com maior contraste WCAG sobre `cor_hex`. */
export function cor_texto_sobre(cor_hex: string): '#ffffff' | '#0f172a' {
  const fundo = luminancia_relativa(cor_hex)
  const sobre_clara = razao_contraste(
    fundo,
    luminancia_relativa(COR_CONTRASTE_CLARA)
  )
  const sobre_escura = razao_contraste(
    fundo,
    luminancia_relativa(COR_CONTRASTE_ESCURA)
  )
  return sobre_clara > sobre_escura ? COR_CONTRASTE_CLARA : COR_CONTRASTE_ESCURA
}

type EstiloTema = Record<`--${string}`, string>

/**
 * Estilo da página pública de orçamento: cada cor inválida tem suas variáveis
 * omitidas individualmente, caindo no padrão do sistema só para ela.
 */
export function resolver_estilo_tema_publico(
  tema: HotelTemaPublico | null
): CSSProperties {
  if (!tema) return {}

  const estilo: EstiloTema = {}
  const aplicar = (cor: string, variaveis: string[]) => {
    if (!cor_hex_valida(cor)) return
    for (const variavel of variaveis) estilo[`--${variavel}`] = cor
  }

  aplicar(tema.cor_primaria, ['primary', 'ring', 'primary-text'])
  if (cor_hex_valida(tema.cor_primaria)) {
    estilo['--primary-foreground'] = cor_texto_sobre(tema.cor_primaria)
  }
  aplicar(tema.cor_fundo, ['background', 'orcamento-fundo'])
  aplicar(tema.cor_superficie, ['card', 'orcamento-superficie'])
  aplicar(tema.cor_texto_principal, [
    'foreground',
    'card-foreground',
    'orcamento-texto',
  ])
  aplicar(tema.cor_texto_secundario, ['muted-foreground'])
  aplicar(tema.cor_secundaria, ['border'])
  aplicar(tema.cor_destaque, ['orcamento-destaque'])

  return estilo
}
