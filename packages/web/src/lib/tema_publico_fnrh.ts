import type { FnrhTemaPublico, HotelTemaPublico } from '@hotelmind/contracts'
import type { CSSProperties } from 'react'

export const COR_CONTRASTE_CLARA = '#ffffff'
export const COR_CONTRASTE_ESCURA = '#0f172a'

/** Valores claros de `packages/ui/src/styles/tokens.css` para cada variável mapeada. */
export const TEMA_PADRAO_SISTEMA: Record<string, string> = {
  '--primary': '#00468c',
  '--ring': '#00468c',
  '--primary-text': '#00468c',
  '--secondary': '#f0f0f0',
  '--background': '#fafafa',
  '--card': '#ffffff',
  '--popover': '#ffffff',
  '--muted': '#f3f3f3',
  '--foreground': '#171717',
  '--card-foreground': '#171717',
  '--popover-foreground': '#171717',
  '--muted-foreground': '#595959',
  '--accent': '#ececec',
}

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

/** Retorna a cor de texto (clara ou escura) com maior contraste WCAG sobre `hex`. */
export function cor_contraste(hex: string): string {
  const fundo = luminancia_relativa(hex)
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

/**
 * Mapeia o tema do hotel nas variáveis CSS do design system. Cada cor inválida
 * cai individualmente no padrão do sistema (defesa: o tema é HEX validado na
 * origem, mas uma cor ruim não deve quebrar a página pública). Status,
 * destructive e border não são alterados.
 */
export function resolver_variaveis_tema_publico(
  tema: FnrhTemaPublico | null
): Record<string, string> {
  if (!tema) return {}

  const cor = (valor: string, token: string): string =>
    cor_hex_valida(valor) ? valor : TEMA_PADRAO_SISTEMA[token]

  const primaria = cor(tema.cor_primaria, '--primary')
  const secundaria = cor(tema.cor_secundaria, '--secondary')
  const fundo = cor(tema.cor_fundo, '--background')
  const superficie = cor(tema.cor_superficie, '--card')
  const texto = cor(tema.cor_texto_principal, '--foreground')
  const texto_secundario = cor(tema.cor_texto_secundario, '--muted-foreground')
  const destaque = cor(tema.cor_destaque, '--accent')

  return {
    '--primary': primaria,
    '--primary-foreground': cor_contraste(primaria),
    '--ring': primaria,
    '--primary-text': primaria,
    '--secondary': secundaria,
    '--secondary-foreground': cor_contraste(secundaria),
    '--background': fundo,
    '--card': superficie,
    '--popover': superficie,
    '--muted': superficie,
    '--foreground': texto,
    '--card-foreground': texto,
    '--popover-foreground': texto,
    '--muted-foreground': texto_secundario,
    '--accent': destaque,
    '--accent-foreground': cor_contraste(destaque),
  }
}

/** Variante tipada de `cor_contraste` para a cor de texto sobre o primário. */
export function cor_texto_sobre(cor_hex: string): '#ffffff' | '#0f172a' {
  return cor_contraste(cor_hex) === COR_CONTRASTE_CLARA
    ? COR_CONTRASTE_CLARA
    : COR_CONTRASTE_ESCURA
}

type EstiloTema = Record<`--${string}`, string>

/**
 * Estilo da página pública de orçamento: cada cor inválida tem suas variáveis
 * omitidas individualmente, caindo no padrão do sistema só para ela (FR-006).
 * Diferente de `resolver_variaveis_tema_publico`, não preenche com padrões.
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
